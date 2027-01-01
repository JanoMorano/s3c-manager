'use strict';
/**
 * Sessions: access/refresh token issue, verification and revocation.
 *
 * Both tokens share one signing key, so each carries its purpose in `typ` and
 * is accepted only for that purpose. Refresh tokens also have a unique `jti`;
 * without it two sign-ins within one second produced identical tokens.
 */

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { getPlatformPool } = require('../db/pool');

const ACCESS_TYPE = 'access';
const REFRESH_TYPE = 'refresh';

const verifyOptions = () => ({
    algorithms: ['HS256'],
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
});

const signOptions = (expiresIn) => ({
    algorithm: 'HS256',
    expiresIn,
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
});

function wrongType() {
    return Object.assign(new Error('Unexpected token type'), { name: 'JsonWebTokenError' });
}

function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

/** `via` marks requests made on behalf of the user, e.g. `mcp/12`; see getRequestOrigin. */
function generateAccessToken(user, { via } = {}) {
    return jwt.sign({
        typ: ACCESS_TYPE,
        sub: user.id,
        username: user.username,
        role: user.role,
        display_name: user.display_name ?? null,
        ...(via ? { via } : {}),
    }, config.jwt.secret, signOptions(`${config.jwt.expiryMinutes}m`));
}

function generateTokens(user) {
    const access = generateAccessToken(user);
    const refresh = jwt.sign(
        { typ: REFRESH_TYPE, sub: user.id, jti: crypto.randomUUID() },
        config.jwt.secret,
        signOptions(`${config.jwt.refreshDays}d`),
    );
    return { access, refresh };
}

function verifyAccessToken(token) {
    const payload = jwt.verify(token, config.jwt.secret, verifyOptions());
    if (payload.typ !== ACCESS_TYPE) throw wrongType();
    return payload;
}

function verifyRefreshToken(token) {
    const payload = jwt.verify(token, config.jwt.secret, verifyOptions());
    // Tokens issued before v1.4 have no `typ`; the stored hash still identifies them.
    if (payload.typ !== undefined && payload.typ !== REFRESH_TYPE) throw wrongType();
    return payload;
}

/** True when the token was issued before the user's sessions were invalidated. */
function isSessionInvalidated(payload, user) {
    if (!user?.sessions_invalid_before) return false;
    const cutoff = Math.floor(new Date(user.sessions_invalid_before).getTime() / 1000);
    return Number(payload?.iat ?? 0) < cutoff;
}

async function storeRefreshToken(userId, refreshToken) {
    const expiresAt = new Date(Date.now() + config.jwt.refreshDays * 24 * 60 * 60 * 1000);
    await getPlatformPool().query(
        'INSERT INTO platform.refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [userId, hashToken(refreshToken), expiresAt],
    );
}

async function findRefreshToken(refreshToken) {
    const result = await getPlatformPool().query(
        'SELECT id, user_id, expires_at, revoked_at FROM platform.refresh_tokens WHERE token_hash = $1',
        [hashToken(refreshToken)],
    );
    return result.rows[0] ?? null;
}

async function revokeRefreshToken(refreshToken) {
    await getPlatformPool().query(
        'UPDATE platform.refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = $1',
        [hashToken(refreshToken)],
    );
}

/** Ends every session of the user: refresh tokens and already issued access tokens. */
async function revokeAllSessions(userId) {
    await getPlatformPool().query(
        'UPDATE platform.refresh_tokens SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL',
        [userId],
    );
    await getPlatformPool().query(
        'UPDATE platform.users SET sessions_invalid_before = CURRENT_TIMESTAMP WHERE id = $1',
        [userId],
    );
}

module.exports = {
    generateAccessToken,
    generateTokens,
    verifyAccessToken,
    verifyRefreshToken,
    isSessionInvalidated,
    storeRefreshToken,
    findRefreshToken,
    revokeRefreshToken,
    revokeAllSessions,
};
