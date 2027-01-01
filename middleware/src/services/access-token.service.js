'use strict';
/** Personal access tokens for the MCP endpoint. Only the SHA-256 hash is stored. */

const crypto = require('crypto');
const { getPlatformPool } = require('../db/pool');

const PREFIX = 's3c_mcp_';
const MAX_ACTIVE = 20;
const MAX_DAYS = 365;

const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

const COLUMNS = 'id, name, token_hint, can_write, created_at, expires_at, last_used_at';

async function list(userId) {
    const result = await getPlatformPool().query(`
        SELECT ${COLUMNS}
        FROM platform.access_token
        WHERE user_id = $1 AND revoked_at IS NULL
        ORDER BY created_at DESC
    `, [userId]);
    return result.rows;
}

/** Returns the stored row and the token itself, which cannot be read again. */
async function create(userId, { name, canWrite, days }) {
    const token = `${PREFIX}${crypto.randomBytes(32).toString('base64url')}`;
    const result = await getPlatformPool().query(`
        INSERT INTO platform.access_token (user_id, name, token_hash, token_hint, can_write, expires_at)
        SELECT $1, $2, $3, $4, $5, CURRENT_TIMESTAMP + make_interval(days => $6)
        WHERE (
            SELECT COUNT(*) FROM platform.access_token
            WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > CURRENT_TIMESTAMP
        ) < ${MAX_ACTIVE}
        RETURNING ${COLUMNS}
    `, [userId, name, hash(token), `…${token.slice(-4)}`, canWrite, days]);
    return result.rows[0] ? { item: result.rows[0], token } : null;
}

async function revoke(userId, id) {
    const result = await getPlatformPool().query(`
        UPDATE platform.access_token
        SET revoked_at = CURRENT_TIMESTAMP
        WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL
        RETURNING id, name
    `, [id, userId]);
    return result.rows[0] ?? null;
}

async function revokeAll(userId) {
    await getPlatformPool().query(
        'UPDATE platform.access_token SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND revoked_at IS NULL',
        [userId],
    );
}

/** Token row with its active user, or null. */
async function authenticate(token) {
    if (!String(token ?? '').startsWith(PREFIX)) return null;
    const result = await getPlatformPool().query(`
        UPDATE platform.access_token t
        SET last_used_at = CURRENT_TIMESTAMP
        FROM platform.users u
        WHERE t.token_hash = $1
          AND t.revoked_at IS NULL
          AND t.expires_at > CURRENT_TIMESTAMP
          AND u.id = t.user_id
          AND u.is_active = TRUE
          AND u.must_change_password = FALSE
        RETURNING t.id AS token_id, t.can_write, u.id, u.username, u.role, u.display_name
    `, [hash(token)]);
    return result.rows[0] ?? null;
}

module.exports = { PREFIX, MAX_DAYS, list, create, revoke, revokeAll, authenticate };
