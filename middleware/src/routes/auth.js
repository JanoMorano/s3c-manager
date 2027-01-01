'use strict';
const express = require('express');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');
const { getPlatformPool } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const config = require('../config');
const logger = require('../utils/logger');
const { getConfigValues } = require('../utils/platform-config');
const audit = require('../db/audit.repo');
const sessions = require('../services/session.service');
const oidc = require('../services/oidc.service');
const { revokeAll: revokeAllTokens } = require('../services/access-token.service');
const { peerAddress } = require('../utils/client-address');
const sso = require('../services/sso.service');
const { accessOf, describeAccess } = require('../services/access.service');
const { readCookie } = require('../utils/cookies');
const { checkPassword } = require('../utils/password-policy');
const { normalizeLocale } = require('../../../shared/i18n/locales');
const { tReq } = require('../utils/i18n');

/** Records a failed authentication attempt into audit_log (fire-and-forget). */
function logAuthFailure(req, { username, userId = 0, reason }) {
    audit.log({
        tableName: 'users',
        recordId: userId,
        recordLabel: username || null,
        action: 'AUTH_FAILURE',
        newValues: { reason, request_id: req.id || null },
        performedBy: username || 'unknown',
        clientIp: req.ip || null,
        userAgent: req.get('user-agent') || null,
    }).catch(err => logger.warn({ err }, 'audit_log: AUTH_FAILURE write failed'));
}

/** Records a successful authentication event without storing tokens or secrets. */
function logAuthSuccess(req, user, authProvider) {
    audit.log({
        tableName: 'users',
        recordId: user.id,
        recordLabel: user.username || null,
        action: 'AUTH_SUCCESS',
        newValues: {
            auth_provider: authProvider,
            role: user.role,
            request_id: req.id || null,
        },
        performedBy: user.username || 'unknown',
        clientIp: req.ip || null,
        userAgent: req.get('user-agent') || null,
    }).catch(err => logger.warn({ err }, 'audit_log: AUTH_SUCCESS write failed'));
}

const router = express.Router();
const ACCESS_COOKIE_NAME = 'sc_access_token';
const REFRESH_COOKIE_NAME = 'sc_refresh_token';
const LOCALE_COOKIE_NAME = 'sc_locale';
const OIDC_COOKIE_NAME = 'sc_oidc_tx';
const OIDC_COOKIE_PATH = '/api/v1/auth/oidc';
// Marks sessions opened through OIDC, so that sign-out can also end the provider session.
const SESSION_KIND_COOKIE_NAME = 'sc_session_kind';
// Compared when the account does not exist, so that response times do not reveal it.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 12);

const loginLimiter = rateLimit({
    windowMs: config.rateLimit.auth.windowMs,
    max: config.rateLimit.auth.max,
    // Users can share one address (Docker network, NAT), so normal sign-ins do not count.
    skipSuccessfulRequests: true,
    message: (req) => ({ error: tReq(req, 'auth.rate_limit.login') }),
    standardHeaders: true,
    legacyHeaders: false,
});

/**
 * Second limit keyed by account. The per-address limit alone can be avoided by
 * sending a different X-Forwarded-For when the app is reachable without a proxy.
 */
const accountLimiter = rateLimit({
    windowMs: config.rateLimit.auth.windowMs,
    max: config.rateLimit.auth.accountMax ?? 10,
    keyGenerator: (req) => `account:${String(req.body?.username ?? '').toLowerCase().trim().slice(0, 200)}`,
    skipSuccessfulRequests: true,
    message: (req) => ({ error: tReq(req, 'auth.rate_limit.login') }),
    standardHeaders: false,
    legacyHeaders: false,
});

/**
 * Third limit keyed by the address of the TCP peer, which a client cannot choose.
 * It is higher, because everybody behind a reverse proxy shares it.
 */
const peerLimiter = rateLimit({
    windowMs: config.rateLimit.auth.windowMs,
    max: config.rateLimit.auth.peerMax ?? 200,
    keyGenerator: (req) => `peer:${peerAddress(req)}`,
    skipSuccessfulRequests: true,
    message: (req) => ({ error: tReq(req, 'auth.rate_limit.login') }),
    standardHeaders: false,
    legacyHeaders: false,
});

/** True when the user has to set a new password before using the application. */
function mustChangePassword(user) {
    return user?.must_change_password === true && (user?.auth_provider ?? 'local') === 'local';
}

function isHttpsRequest(req) {
    const forwardedProto = String(req.get('x-forwarded-proto') || '')
        .split(',')[0]
        .trim()
        .toLowerCase();
    return Boolean(req.secure) || forwardedProto === 'https';
}

function isSecureCookie(req) {
    if (config.auth.cookieSecure === 'true') return true;
    if (config.auth.cookieSecure === 'false') return false;
    return isHttpsRequest(req);
}

function getAuthCookieOptions(req, maxAgeMs) {
    return {
        httpOnly: true,
        secure: isSecureCookie(req),
        sameSite: 'lax',
        path: '/',
        maxAge: maxAgeMs,
    };
}

function getAuthCookieClearOptions(req) {
    return {
        httpOnly: true,
        secure: isSecureCookie(req),
        sameSite: 'lax',
        path: '/',
    };
}

function setAuthCookies(req, res, { accessToken, refreshToken }) {
    res.cookie(ACCESS_COOKIE_NAME, accessToken, getAuthCookieOptions(req, config.jwt.expiryMinutes * 60 * 1000));
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getAuthCookieOptions(req, config.jwt.refreshDays * 24 * 60 * 60 * 1000));
}

function getLocaleCookieOptions(req) {
    return {
        secure: isSecureCookie(req),
        sameSite: 'lax',
        path: '/',
        maxAge: 365 * 24 * 60 * 60 * 1000,
    };
}

function setLocaleCookie(req, res, locale) {
    res.cookie(LOCALE_COOKIE_NAME, normalizeLocale(locale), getLocaleCookieOptions(req));
}

function clearAuthCookies(req, res) {
    const clearOptions = getAuthCookieClearOptions(req);
    res.clearCookie(ACCESS_COOKIE_NAME, clearOptions);
    res.clearCookie(REFRESH_COOKIE_NAME, clearOptions);
    res.clearCookie(SESSION_KIND_COOKIE_NAME, clearOptions);
}

const SSO_CONFIG_KEYS = {
    enabled: 'auth.sso.enabled',
    header: 'auth.sso.header',
    displayNameHeader: 'auth.sso.display_name_header',
    emailHeader: 'auth.sso.email_header',
    givenNameHeader: 'auth.sso.given_name_header',
    surnameHeader: 'auth.sso.surname_header',
    departmentHeader: 'auth.sso.department_header',
};

async function getSsoRuntimeConfig() {
    const rows = await getConfigValues(Object.values(SSO_CONFIG_KEYS));
    const readValue = (key, fallback) => String(rows[key]?.config_value ?? fallback ?? '').trim() || fallback;
    const enabledValue = String(rows[SSO_CONFIG_KEYS.enabled]?.config_value ?? String(config.auth.sso.enabled)).trim().toLowerCase();

    return {
        enabled: ['true', '1', 'yes', 'on'].includes(enabledValue),
        header: readValue(SSO_CONFIG_KEYS.header, config.auth.sso.header),
        displayNameHeader: readValue(SSO_CONFIG_KEYS.displayNameHeader, config.auth.sso.displayNameHeader),
        emailHeader: readValue(SSO_CONFIG_KEYS.emailHeader, config.auth.sso.emailHeader),
        givenNameHeader: readValue(SSO_CONFIG_KEYS.givenNameHeader, config.auth.sso.givenNameHeader),
        surnameHeader: readValue(SSO_CONFIG_KEYS.surnameHeader, config.auth.sso.surnameHeader),
        departmentHeader: readValue(SSO_CONFIG_KEYS.departmentHeader, config.auth.sso.departmentHeader),
    };
}

/**
 * GET /api/v1/auth/modes
 * Public, read-only authentication mode discovery for the login page.
 * It intentionally does not process identity headers; SSO is attempted only
 * after an administrator enables it in Admin → Web / ADFS settings.
 */
router.get('/modes', async (req, res, next) => {
    try {
        const runtimeConfig = await getSsoRuntimeConfig();
        res.json({
            local: true,
            local_admin_only: config.auth.localLogin === 'admin',
            sso: runtimeConfig.enabled,
            oidc: config.auth.oidc?.enabled === true,
            oidc_label: config.auth.oidc?.label || null,
        });
    } catch (err) {
        next(err);
    }
});

function buildUserResponse(user) {
    return {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        role: user.role,
        auth_provider: user.auth_provider ?? 'local',
        must_change_password: mustChangePassword(user),
        preferred_lang: normalizeLocale(user.preferred_lang),
        preferred_theme: user.preferred_theme || 'dark',
    };
}

async function loadUserById(userId) {
    const result = await getPlatformPool().query(`
        SELECT
            id,
            username,
            display_name,
            email,
            role,
            is_active,
            auth_provider,
            external_principal,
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
        WHERE id = $1
    `, [userId]);
    return result.rows[0] ?? null;
}

async function updateLoginState(userId, req, { isSso = false, ssoProfile = null } = {}) {
    await getPlatformPool().query(`
        UPDATE platform.users
        SET
            last_login_at = CURRENT_TIMESTAMP,
            last_login_ip = $2,
            last_sso_login_at = CASE WHEN $3 THEN CURRENT_TIMESTAMP ELSE last_sso_login_at END,
            display_name = COALESCE($4, display_name),
            email = COALESCE($5, email),
            given_name = COALESCE($6, given_name),
            surname = COALESCE($7, surname),
            department = COALESCE($8, department),
            external_principal = CASE
                WHEN $3 THEN COALESCE(NULLIF(external_principal, ''), $9, external_principal)
                ELSE external_principal
            END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
    `, [
        userId,
        req.ip || null,
        isSso,
        ssoProfile?.display_name ?? null,
        ssoProfile?.email ?? null,
        ssoProfile?.given_name ?? null,
        ssoProfile?.surname ?? null,
        ssoProfile?.department ?? null,
        ssoProfile?.principal ?? null,
    ]);
}

/** Creates a session: stores the refresh token and sets the cookies. */
async function openSession(user, req, res, { isSso = false, ssoProfile = null } = {}) {
    const displayName = ssoProfile?.display_name || user.display_name || null;
    const tokens = sessions.generateTokens({ ...user, display_name: displayName });
    await sessions.storeRefreshToken(user.id, tokens.refresh);
    await updateLoginState(user.id, req, { isSso, ssoProfile });
    setAuthCookies(req, res, { accessToken: tokens.access, refreshToken: tokens.refresh });
    const currentUser = (await loadUserById(user.id)) || user;
    setLocaleCookie(req, res, currentUser.preferred_lang);
    return { tokens, user: currentUser };
}

async function issueLoginResponse(user, req, res, options) {
    const session = await openSession(user, req, res, options);
    return {
        access_token: session.tokens.access,
        expires_in: config.jwt.expiryMinutes * 60,
        user: buildUserResponse(session.user),
    };
}

function buildSsoProfile(req, runtimeConfig) {
    const principal = req.get(runtimeConfig.header);
    if (!principal) return null;

    const displayName = req.get(runtimeConfig.displayNameHeader);
    const email = req.get(runtimeConfig.emailHeader);
    const givenName = req.get(runtimeConfig.givenNameHeader);
    const surname = req.get(runtimeConfig.surnameHeader);
    const department = req.get(runtimeConfig.departmentHeader);

    return {
        principal: String(principal).trim(),
        display_name: displayName ? String(displayName).trim() : null,
        email: email ? String(email).trim().toLowerCase() : null,
        given_name: givenName ? String(givenName).trim() : null,
        surname: surname ? String(surname).trim() : null,
        department: department ? String(department).trim() : null,
    };
}

function getTrustedProxyBoundaryConfig() {
    return {
        header: String(config.auth.sso.trustedProxyHeader ?? '').trim(),
        sharedSecret: String(config.auth.sso.trustedProxySharedSecret || '').trim(),
    };
}

function validateTrustedProxyBoundary(req) {
    const { header, sharedSecret } = getTrustedProxyBoundaryConfig();
    if (!header) {
        return {
            status: 403,
            error: tReq(req, 'auth.sso.errors.boundary_header_missing'),
        };
    }

    if (!sharedSecret) {
        return {
            status: 403,
            error: tReq(req, 'auth.sso.errors.boundary_secret_missing'),
        };
    }

    const presentedSecret = String(req.get(header) || '').trim();
    if (!presentedSecret) {
        return {
            status: 403,
            error: tReq(req, 'auth.sso.errors.boundary_secret_required'),
        };
    }

    const expected = Buffer.from(sharedSecret);
    const presented = Buffer.from(presentedSecret);
    const matches = expected.length === presented.length && crypto.timingSafeEqual(expected, presented);
    if (!matches) {
        return {
            status: 403,
            error: tReq(req, 'auth.sso.errors.boundary_secret_invalid'),
        };
    }

    return null;
}

/**
 * POST /api/v1/auth/login
 * Local username/password login.
 */
router.post('/login', peerLimiter, loginLimiter, accountLimiter, async (req, res, next) => {
    try {
        const username = String(req.body.username ?? '').toLowerCase().trim();
        const password = String(req.body.password ?? '');

        if (!username || !password) {
            return res.status(400).json({ error: tReq(req, 'auth.login.errors.missing_credentials') });
        }

        const result = await getPlatformPool().query(`
            SELECT
                id,
                username,
                display_name,
                role,
                is_active,
                auth_provider,
                password_hash,
                must_change_password,
                preferred_lang,
                preferred_theme
            FROM platform.users
            WHERE LOWER(username) = $1
        `, [username]);

        const user = result.rows[0];
        if (!user) {
            await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
            logAuthFailure(req, { username, reason: 'user_not_found' });
            return res.status(401).json({ error: tReq(req, 'auth.login.errors.invalid_credentials') });
        }
        if (user.auth_provider === 'ad') {
            logAuthFailure(req, { username, userId: user.id, reason: 'ad_account_local_attempt' });
            return res.status(401).json({ error: tReq(req, 'auth.login.errors.ad_account') });
        }
        if (!user.password_hash) {
            logAuthFailure(req, { username, userId: user.id, reason: 'no_password_hash' });
            return res.status(401).json({ error: tReq(req, 'auth.login.errors.local_password_missing') });
        }

        const valid = await bcrypt.compare(password, user.password_hash);
        if (!valid) {
            logAuthFailure(req, { username, userId: user.id, reason: 'invalid_password' });
            return res.status(401).json({ error: tReq(req, 'auth.login.errors.invalid_credentials') });
        }
        // Account state is disclosed only to someone who knows the password.
        if (!user.is_active) {
            logAuthFailure(req, { username, userId: user.id, reason: 'account_disabled' });
            return res.status(403).json({ error: tReq(req, 'auth.errors.account_deactivated') });
        }
        if (config.auth.localLogin === 'admin' && user.role !== 'admin') {
            logAuthFailure(req, { username, userId: user.id, reason: 'local_login_disabled' });
            return res.status(403).json({ error: tReq(req, 'auth.login.errors.local_disabled') });
        }

        const response = await issueLoginResponse(user, req, res);
        logAuthSuccess(req, user, 'local');
        logger.info(`Login: ${user.username} (${user.role}) from ${req.ip}`);
        res.json(response);
    } catch (err) {
        next(err);
    }
});

/**
 * GET /api/v1/auth/sso
 * Silent login through trusted headers from reverse proxy / IIS / ADFS.
 */
router.get('/sso', async (req, res, next) => {
    try {
        const runtimeConfig = await getSsoRuntimeConfig();
        if (!runtimeConfig.enabled) return res.status(204).end();

        const boundaryError = validateTrustedProxyBoundary(req);
        if (boundaryError) {
            return res.status(boundaryError.status).json({ error: boundaryError.error });
        }

        const ssoProfile = buildSsoProfile(req, runtimeConfig);
        if (!ssoProfile?.principal) {
            return res.status(401).json({ error: tReq(req, 'auth.sso.errors.missing_identity') });
        }

        const user = await sso.findUserByPrincipal(ssoProfile.principal);
        if (!user) {
            logAuthFailure(req, { username: ssoProfile.principal, reason: 'sso_user_not_found' });
            return res.status(403).json({ error: tReq(req, 'auth.sso.errors.no_active_account') });
        }
        if (!user.is_active) {
            logAuthFailure(req, { username: user.username, userId: user.id, reason: 'sso_account_disabled' });
            return res.status(403).json({ error: tReq(req, 'auth.sso.errors.account_deactivated') });
        }

        const response = await issueLoginResponse(user, req, res, { isSso: true, ssoProfile });
        logAuthSuccess(req, user, 'sso');
        logger.info(`SSO login: ${user.username} (${user.role}) from ${req.ip}`);
        res.json(response);
    } catch (err) {
        next(err);
    }
});

function oidcCookieOptions(req) {
    return { httpOnly: true, secure: isSecureCookie(req), sameSite: 'lax', path: OIDC_COOKIE_PATH };
}

/**
 * GET /api/v1/auth/oidc/login?next=/path
 * Redirects the browser to the identity provider.
 */
router.get('/oidc/login', async (req, res) => {
    if (!config.auth.oidc.enabled) return res.redirect('/login');
    try {
        const { url, transaction } = await oidc.beginLogin(req.query.next);
        res.cookie(OIDC_COOKIE_NAME, transaction, {
            ...oidcCookieOptions(req),
            maxAge: oidc.TRANSACTION_TTL_SECONDS * 1000,
        });
        return res.redirect(url);
    } catch (err) {
        logger.error(`OIDC: provider unavailable — ${err.message}`);
        return res.redirect('/login?sso_error=provider_unavailable');
    }
});

/**
 * GET /api/v1/auth/oidc/callback
 * Verifies the response of the identity provider and opens the session.
 */
router.get('/oidc/callback', async (req, res) => {
    if (!config.auth.oidc.enabled) return res.redirect('/login');
    const transaction = oidc.openTransaction(readCookie(req, OIDC_COOKIE_NAME));
    res.clearCookie(OIDC_COOKIE_NAME, oidcCookieOptions(req));
    if (!transaction) return res.redirect('/login?sso_error=expired');

    let identity;
    try {
        const query = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
        identity = await oidc.completeLogin(query, transaction);
    } catch (err) {
        logger.warn(`OIDC: sign-in rejected — ${err.code || err.name}: ${err.message}`);
        logAuthFailure(req, { reason: 'oidc_rejected' });
        return res.redirect('/login?sso_error=rejected');
    }

    try {
        if (!identity.principal) throw new sso.SsoError('missing_identity');
        const user = await sso.resolveOidcUser(identity);
        await openSession(user, req, res, { isSso: true, ssoProfile: identity });
        res.cookie(SESSION_KIND_COOKIE_NAME, 'oidc', getAuthCookieOptions(req, config.jwt.refreshDays * 24 * 60 * 60 * 1000));
        logAuthSuccess(req, user, 'oidc');
        logger.info(`OIDC login: ${user.username} (${user.role}) from ${req.ip}`);
        return res.redirect(transaction.next);
    } catch (err) {
        const code = err instanceof sso.SsoError ? err.code : 'failed';
        if (code === 'failed') logger.error(`OIDC: ${err.message}`);
        logAuthFailure(req, { username: identity.principal, reason: `oidc_${code}` });
        return res.redirect(`/login?sso_error=${code}`);
    }
});

/**
 * POST /api/v1/auth/refresh
 */
router.post('/refresh', async (req, res, next) => {
    try {
        const { refresh_token } = req.body || {};
        const cookieRefreshToken = readCookie(req, REFRESH_COOKIE_NAME);
        const refreshToken = String(refresh_token || cookieRefreshToken || '').trim();
        if (!refreshToken) return res.status(400).json({ error: tReq(req, 'auth.refresh.errors.missing_token') });

        let payload;
        try {
            payload = sessions.verifyRefreshToken(refreshToken);
        } catch {
            return res.status(401).json({ error: tReq(req, 'auth.refresh.errors.invalid_token') });
        }

        const tokenRow = await sessions.findRefreshToken(refreshToken);

        if (!tokenRow || tokenRow.revoked_at || String(tokenRow.user_id) !== String(payload.sub) || new Date(tokenRow.expires_at) < new Date()) {
            return res.status(401).json({ error: tReq(req, 'auth.refresh.errors.revoked_token') });
        }

        const user = await loadUserById(payload.sub);
        if (!user || !user.is_active) return res.status(401).json({ error: tReq(req, 'auth.refresh.errors.user_not_found') });

        const newTokens = sessions.generateTokens(user);
        await sessions.revokeRefreshToken(refreshToken);
        await sessions.storeRefreshToken(user.id, newTokens.refresh);
        setAuthCookies(req, res, { accessToken: newTokens.access, refreshToken: newTokens.refresh });

        res.json({
            access_token: newTokens.access,
            expires_in: config.jwt.expiryMinutes * 60,
        });
    } catch (err) {
        next(err);
    }
});

/**
 * POST /api/v1/auth/logout
 * Idempotent logout: clears auth cookies even when the access token is already expired.
 */
router.post('/logout', async (req, res, next) => {
    try {
        const { refresh_token } = req.body || {};
        const cookieRefreshToken = readCookie(req, REFRESH_COOKIE_NAME);
        const refreshToken = String(refresh_token || cookieRefreshToken || '').trim();
        if (refreshToken) {
            await sessions.revokeRefreshToken(refreshToken);
        }
        const isOidcSession = readCookie(req, SESSION_KIND_COOKIE_NAME) === 'oidc';
        clearAuthCookies(req, res);
        res.json({
            message: tReq(req, 'auth.logout.success'),
            provider_logout_url: isOidcSession ? await oidc.getLogoutUrl() : null,
        });
    } catch (err) {
        next(err);
    }
});

/**
 * GET /api/v1/auth/me
 */
router.get('/me', requireAuth, async (req, res, next) => {
    try {
        let user;
        try {
            user = await loadUserById(req.user.id);
        } catch {
            const result = await getPlatformPool().query(`
                SELECT
                    id,
                    username,
                    display_name,
                    email,
                    role,
                    preferred_lang,
                    preferred_theme
                FROM platform.users
                WHERE id = $1
            `, [req.user.id]);
            user = result.rows[0];
        }

        if (!user) return res.status(404).json({ error: tReq(req, 'auth.refresh.errors.user_not_found') });

        res.json({
            id: user.id,
            username: user.username,
            display_name: user.display_name ?? null,
            email: user.email ?? null,
            role: user.role,
            auth_provider: user.auth_provider ?? 'local',
            must_change_password: mustChangePassword(user),
            access: describeAccess(accessOf(req)),
            external_principal: user.external_principal ?? null,
            preferred_lang: normalizeLocale(user.preferred_lang),
            preferred_theme: user.preferred_theme ?? 'dark',
            given_name: user.given_name ?? null,
            surname: user.surname ?? null,
            phone: user.phone ?? null,
            department: user.department ?? null,
            avatar_color: user.avatar_color ?? null,
            last_login_at: user.last_login_at ?? null,
            last_sso_login_at: user.last_sso_login_at ?? null,
        });
    } catch (err) {
        next(err);
    }
});

/**
 * PATCH /api/v1/auth/me
 */
router.patch('/me', requireAuth, async (req, res, next) => {
    try {
        const { display_name, given_name, surname, phone, department, avatar_color } = req.body;
        const email = typeof req.body.email === 'string' ? req.body.email.trim() : req.body.email;

        // Services and reviews are assigned by e-mail, so an address belongs to one account.
        if (email && email.toLowerCase() !== String(req.user.email ?? '').toLowerCase()) {
            const taken = await getPlatformPool().query(
                'SELECT 1 FROM platform.users WHERE LOWER(email) = LOWER($1) AND id <> $2 LIMIT 1',
                [email, req.user.id],
            );
            if (taken.rows.length > 0) return res.status(409).json({ error: tReq(req, 'auth.profile.email_taken') });
        }

        await getPlatformPool().query(`
            UPDATE platform.users
            SET
                display_name = $2,
                email = COALESCE($3::varchar, email),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
        `, [req.user.id, display_name ?? req.user.display_name, email !== undefined ? email : null]);

        if (given_name !== undefined || surname !== undefined || phone !== undefined || department !== undefined || avatar_color !== undefined) {
            try {
                await getPlatformPool().query(`
                    UPDATE platform.users
                    SET
                        given_name = COALESCE($2, given_name),
                        surname = COALESCE($3, surname),
                        phone = COALESCE($4, phone),
                        department = COALESCE($5, department),
                        avatar_color = COALESCE($6, avatar_color),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = $1
                `, [req.user.id, given_name ?? null, surname ?? null, phone ?? null, department ?? null, avatar_color ?? null]);
            } catch {
                // migration 12 not present
            }
        }

        const before = { display_name: req.user.display_name ?? null, email: req.user.email ?? null };
        const after = { display_name: display_name ?? before.display_name, email: email ?? before.email };
        const changedFields = Object.keys(after).filter((key) => after[key] !== before[key]);
        if (changedFields.length > 0) {
            await audit.log({
                tableName: 'Users', recordId: Number(req.user.id), recordLabel: req.user.username, action: 'UPDATE',
                oldValues: before, newValues: after, changedFields, performedBy: req.user.username,
            });
        }

        res.json({ message: tReq(req, 'auth.profile.saved') });
    } catch (err) {
        next(err);
    }
});

/**
 * POST /api/v1/auth/change-password
 */
router.post('/change-password', requireAuth, async (req, res, next) => {
    try {
        const { current_password, new_password } = req.body;
        if (!current_password || !new_password) {
            return res.status(400).json({ error: tReq(req, 'auth.password.errors.missing_fields') });
        }
        const violation = checkPassword(new_password);
        if (violation) return res.status(400).json({ error: tReq(req, `auth.password.errors.${violation}`) });

        const result = await getPlatformPool().query(
            'SELECT password_hash, auth_provider, role FROM platform.users WHERE id = $1',
            [req.user.id]
        );
        const user = result.rows[0];
        if (!user || user.auth_provider === 'ad' || !user.password_hash) {
            return res.status(400).json({ error: tReq(req, 'auth.password.errors.ad_account') });
        }

        const valid = await bcrypt.compare(current_password, user.password_hash);
        if (!valid) return res.status(401).json({ error: tReq(req, 'auth.password.errors.invalid_current') });

        const newHash = await bcrypt.hash(new_password, 12);
        await getPlatformPool().query(
            'UPDATE platform.users SET password_hash = $2, must_change_password = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
            [req.user.id, newHash]
        );

        // End every session and token, and keep only this browser signed in.
        await sessions.revokeAllSessions(req.user.id);
        await revokeAllTokens(req.user.id);
        const tokens = sessions.generateTokens(req.user);
        await sessions.storeRefreshToken(req.user.id, tokens.refresh);
        setAuthCookies(req, res, { accessToken: tokens.access, refreshToken: tokens.refresh });

        await audit.log({
            tableName: 'Users', recordId: Number(req.user.id), recordLabel: req.user.username, action: 'UPDATE',
            changedFields: ['password'], performedBy: req.user.username,
        });
        logger.info(`Password change: ${req.user.username}`);
        res.json({ message: tReq(req, 'auth.password.success') });
    } catch (err) {
        next(err);
    }
});

/**
 * PUT /api/v1/auth/preferences
 */
router.put('/preferences', requireAuth, async (req, res, next) => {
    try {
        const { preferred_lang, preferred_theme } = req.body;
        const normalizedPreferredLang = normalizeLocale(preferred_lang ?? req.user.preferred_lang);
        const normalizedPreferredTheme = preferred_theme || req.user.preferred_theme;
        await getPlatformPool().query(
            'UPDATE platform.users SET preferred_lang = $2, preferred_theme = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
            [req.user.id, normalizedPreferredLang, normalizedPreferredTheme]
        );
        setLocaleCookie(req, res, normalizedPreferredLang);
        res.json({ message: tReq(req, 'auth.preferences.saved'), preferred_lang: normalizedPreferredLang });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
