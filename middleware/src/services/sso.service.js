'use strict';
/**
 * Directory identities: maps a principal from trusted headers or OIDC claims
 * to an application account and keeps its role in line with IdP groups.
 */

const config = require('../config');
const logger = require('../utils/logger');
const audit = require('../db/audit.repo');
const { getPlatformPool } = require('../db/pool');

const ROLE_ORDER = ['viewer', 'editor', 'admin'];

const SSO_USER_SELECT = `
    SELECT
        id,
        username,
        display_name,
        email,
        role,
        is_active,
        auth_provider,
        external_principal,
        oidc_issuer,
        oidc_subject,
        must_change_password,
        preferred_lang,
        preferred_theme,
        given_name,
        surname,
        phone,
        department,
        avatar_color,
        last_login_at,
        last_sso_login_at
    FROM platform.users
`;

class SsoError extends Error {
    constructor(code) {
        super(code);
        this.name = 'SsoError';
        this.code = code;
    }
}

/** Splits `DOMAIN\user` and `user@domain`; the domain is null for a bare name. */
function parsePrincipal(principal) {
    const raw = String(principal ?? '').trim().toLowerCase();
    if (raw.includes('\\')) {
        const index = raw.lastIndexOf('\\');
        return { raw, domain: raw.slice(0, index) || null, name: raw.slice(index + 1) };
    }
    if (raw.includes('@')) {
        const index = raw.lastIndexOf('@');
        return { raw, domain: raw.slice(index + 1) || null, name: raw.slice(0, index) };
    }
    return { raw, domain: null, name: raw };
}

function isDomainAllowed(principal) {
    const allowed = config.auth.sso.allowedDomains ?? [];
    return allowed.length === 0 || allowed.includes(parsePrincipal(principal).domain);
}

/**
 * An account bound to a full principal matches only that principal, so
 * `admin@partner.example` cannot open the account of `admin@home.example`.
 * Unbound accounts match by user name and are bound at the first sign-in.
 */
function accountMatches(user, principal) {
    const wanted = parsePrincipal(principal);
    const bound = user.external_principal ? parsePrincipal(user.external_principal) : null;
    if (bound?.raw) {
        return bound.domain ? bound.raw === wanted.raw : bound.name === wanted.name;
    }
    const username = String(user.username ?? '').toLowerCase();
    return username === wanted.raw || username === wanted.name;
}

async function findUserByPrincipal(principal) {
    const { raw, name } = parsePrincipal(principal);
    if (!name || !isDomainAllowed(principal)) return null;
    const result = await getPlatformPool().query(`
        ${SSO_USER_SELECT}
        WHERE auth_provider = 'ad'
          AND (
                LOWER(COALESCE(external_principal, '')) IN ($1, $2)
             OR LOWER(username) IN ($1, $2)
          )
        ORDER BY
            CASE WHEN LOWER(COALESCE(external_principal, '')) = $1 THEN 0 ELSE 1 END,
            id ASC
    `, [raw, name]);
    return result.rows.find((user) => accountMatches(user, principal)) ?? null;
}

async function findUserByOidcIdentity(issuer, subject) {
    const result = await getPlatformPool().query(
        `${SSO_USER_SELECT} WHERE oidc_issuer = $1 AND oidc_subject = $2`,
        [issuer, subject],
    );
    return result.rows[0] ?? null;
}

/** Highest role granted by the groups, the default role, or null (no access). */
function resolveRole(groups, oidc = config.auth.oidc) {
    const member = new Set((groups ?? []).map((group) => String(group).trim().toLowerCase()));
    for (const role of [...ROLE_ORDER].reverse()) {
        if ((oidc.roleGroups[role] ?? []).some((group) => member.has(group.toLowerCase()))) return role;
    }
    return oidc.defaultRole || null;
}

function hasGroupMapping(oidc = config.auth.oidc) {
    return ROLE_ORDER.some((role) => (oidc.roleGroups[role] ?? []).length > 0);
}

async function isLastActiveAdmin(userId) {
    const result = await getPlatformPool().query(`
        SELECT
            COUNT(*) FILTER (WHERE id = $1)::integer AS is_admin,
            COUNT(*) FILTER (WHERE id <> $1)::integer AS others
        FROM platform.users
        WHERE role = 'admin' AND is_active = TRUE
    `, [userId]);
    const row = result.rows[0] ?? {};
    return Number(row.is_admin) > 0 && Number(row.others) === 0;
}

async function syncRole(user, role) {
    if (!role || role === user.role) return user;
    if (user.role === 'admin' && await isLastActiveAdmin(user.id)) {
        logger.warn(`SSO: role of ${user.username} kept — last active administrator`);
        return user;
    }
    await getPlatformPool().query(
        'UPDATE platform.users SET role = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [user.id, role],
    );
    await audit.log({
        tableName: 'Users',
        recordId: user.id,
        recordLabel: user.username,
        action: 'UPDATE',
        oldValues: { role: user.role },
        newValues: { role },
        changedFields: ['role'],
        performedBy: 'sso',
    });
    return { ...user, role };
}

async function provisionUser(identity, role) {
    const result = await getPlatformPool().query(`
        INSERT INTO platform.users
            (username, display_name, email, role, is_active, auth_provider, external_principal, oidc_issuer, oidc_subject)
        VALUES ($1, $2, $3, $4, TRUE, 'ad', $1, $5, $6)
        ON CONFLICT DO NOTHING
        RETURNING id
    `, [
        parsePrincipal(identity.principal).raw,
        identity.display_name || identity.principal,
        identity.email,
        role,
        identity.issuer,
        identity.subject,
    ]);
    // The name belongs to another account; an administrator has to resolve it.
    if (!result.rows[0]) throw new SsoError('account_conflict');
    const user = await findUserByOidcIdentity(identity.issuer, identity.subject);
    await audit.log({
        tableName: 'Users',
        recordId: user.id,
        recordLabel: user.username,
        action: 'INSERT',
        newValues: { username: user.username, role, auth_provider: 'ad', source: 'oidc' },
        performedBy: 'sso',
    });
    return user;
}

/** Finds, links or creates the account of a verified OIDC identity. */
async function resolveOidcUser(identity) {
    const oidc = config.auth.oidc;
    const mapped = hasGroupMapping(oidc);
    const role = resolveRole(identity.groups, oidc);
    if (!isDomainAllowed(identity.principal)) throw new SsoError('domain_not_allowed');
    if (mapped && !role) throw new SsoError('no_role');

    let user = await findUserByOidcIdentity(identity.issuer, identity.subject);
    if (!user) {
        const candidate = await findUserByPrincipal(identity.principal);
        if (candidate?.oidc_subject) throw new SsoError('account_conflict');
        if (candidate) {
            await getPlatformPool().query(
                'UPDATE platform.users SET oidc_issuer = $2, oidc_subject = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
                [candidate.id, identity.issuer, identity.subject],
            );
            user = candidate;
        } else if (oidc.autoProvision && role) {
            user = await provisionUser(identity, role);
        }
    }
    if (!user || user.auth_provider !== 'ad') throw new SsoError('no_account');
    if (!user.is_active) throw new SsoError('account_disabled');
    return mapped ? syncRole(user, role) : user;
}

module.exports = {
    SsoError,
    parsePrincipal,
    isDomainAllowed,
    accountMatches,
    findUserByPrincipal,
    resolveRole,
    hasGroupMapping,
    isLastActiveAdmin,
    resolveOidcUser,
};
