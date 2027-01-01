'use strict';
/**
 * JWT Authentication middleware
 * Verifies the bearer token from the Authorization header and attaches req.user.
 */

const { getPlatformPool } = require('../db/pool');
const { normalizeLocale } = require('../../../shared/i18n/locales');
const { tReq } = require('../utils/i18n');
const { readCookie } = require('../utils/cookies');
const { verifyAccessToken, isSessionInvalidated } = require('../services/session.service');

const { applyAccess, buildAccess } = require('../services/access.service');

const ACCESS_COOKIE_NAME = 'sc_access_token';

// A user who must change the password can only reach these endpoints.
const PASSWORD_CHANGE_PATHS = new Set([
    '/api/v1/auth/me',
    '/api/v1/auth/logout',
    '/api/v1/auth/refresh',
    '/api/v1/auth/change-password',
]);

const USER_SELECT = `
    SELECT
        id,
        username,
        display_name,
        email,
        role,
        is_active,
        auth_provider,
        must_change_password,
        sessions_invalid_before,
        preferred_lang,
        preferred_theme,
        (
            SELECT json_agg(json_build_object('scope', p.scope, 'permission', p.permission, 'resource', p.resource))
            FROM platform.app_user_group ug
            JOIN platform.app_group g ON g.id = ug.group_id AND g.is_active = TRUE
            JOIN platform.app_group_permission p ON p.group_id = g.id
            WHERE lower(ug.user_sub) = lower(users.username)
        ) AS group_permissions
    FROM platform.users
    WHERE id = $1
`;

function isPasswordChangePath(req) {
    return PASSWORD_CHANGE_PATHS.has(String(req.originalUrl || req.path || '').split('?')[0]);
}

function normalizeAuthenticatedUser(user) {
    if (!user) return user;
    const account = { ...user };
    delete account.group_permissions;
    return { ...account, preferred_lang: normalizeLocale(user.preferred_lang) };
}

/**
 * Required authentication: returns 401 when the token is missing or invalid.
 */
async function requireAuth(req, res, next) {
    try {
        const token = extractToken(req);
        if (!token) return res.status(401).json({ error: tReq(req, 'auth.errors.missing_token') });

        let payload;
        try {
            payload = verifyAccessToken(token);
        } catch (err) {
            if (err.name === 'TokenExpiredError') return res.status(401).json({ error: tReq(req, 'auth.errors.expired_token') });
            return res.status(401).json({ error: tReq(req, 'auth.errors.invalid_token') });
        }

        // Load current user data from the DB because roles may have changed.
        const result = await getPlatformPool().query(USER_SELECT, [payload.sub]);
        const user = result.rows[0];

        if (!user)           return res.status(401).json({ error: tReq(req, 'auth.errors.user_not_found') });
        if (isSessionInvalidated(payload, user)) {
            return res.status(401).json({ error: tReq(req, 'auth.errors.invalid_token') });
        }
        req.user = normalizeAuthenticatedUser(user);
        if (payload.via) req.via = payload.via;
        if (!user.is_active) return res.status(403).json({ error: tReq(req, 'auth.errors.account_deactivated') });

        if (user.must_change_password && user.auth_provider !== 'ad' && !isPasswordChangePath(req)) {
            return res.status(403).json({ error: tReq(req, 'auth.errors.password_change_required') });
        }

        // Routers nest requireAuth; the response filter is installed once.
        if (!req.access && !applyAccess(req, res, buildAccess(user.role, user.group_permissions))) return;

        next();
    } catch (err) {
        next(err);
    }
}

/**
 * Optional authentication: continues without a token (req.user = null).
 */
async function optionalAuth(req, res, next) {
    try {
        const token = extractToken(req);
        if (!token) { req.user = null; return next(); }

        const payload = verifyAccessToken(token);
        const result = await getPlatformPool().query(USER_SELECT, [payload.sub]);
        const user = result.rows[0];
        const usable = user?.is_active && !isSessionInvalidated(payload, user);
        req.user = usable ? normalizeAuthenticatedUser(user) : null;
        next();
    } catch {
        req.user = null;
        next();
    }
}

function extractToken(req) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) return authHeader.slice(7);
    return readCookie(req, ACCESS_COOKIE_NAME);
}

module.exports = { requireAuth, optionalAuth };
