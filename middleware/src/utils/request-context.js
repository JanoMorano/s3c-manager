'use strict';

const crypto = require('crypto');
const { AsyncLocalStorage } = require('async_hooks');

const storage = new AsyncLocalStorage();

const REQUEST_ID_HEADER = 'x-request-id';
const SAFE_REQUEST_ID = /^[A-Za-z0-9._:-]{8,128}$/;
const SENSITIVE_QUERY_KEYS = new Set([
    'access_token',
    'authorization',
    'code',
    'id_token',
    'password',
    'refresh_token',
    'secret',
    'token',
]);

function normalizeIncomingRequestId(value) {
    const candidate = Array.isArray(value) ? value[0] : value;
    const normalized = String(candidate || '').trim();
    return SAFE_REQUEST_ID.test(normalized) ? normalized : null;
}

function createRequestId() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    return crypto.randomBytes(16).toString('hex');
}

function attachRequestContext(req, res, next) {
    const requestId = normalizeIncomingRequestId(req.headers[REQUEST_ID_HEADER]) || createRequestId();
    req.id = requestId;
    res.setHeader('X-Request-Id', requestId);
    storage.run({ req }, next);
}

/**
 * Origin of the current request for the audit log. `mcp/<token id>` comes from
 * the signed session of the MCP endpoint; a client cannot claim it by header.
 */
function getRequestOrigin() {
    const req = storage.getStore()?.req;
    if (!req) return {};
    const agent = String(req.get?.('user-agent') ?? '').slice(0, 400);
    return {
        clientIp: req.ip || null,
        userAgent: req.via || (/^mcp\//i.test(agent) ? `client ${agent}` : agent) || null,
    };
}

function sanitizeUrlForLog(originalUrl = '') {
    const raw = String(originalUrl || '/');
    const [path, query = ''] = raw.split('?');
    if (!query) return path || '/';

    const params = new URLSearchParams(query);
    for (const key of Array.from(params.keys())) {
        if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
            params.set(key, '[redacted]');
        }
    }

    const safeQuery = params.toString();
    return safeQuery ? `${path || '/'}?${safeQuery}` : (path || '/');
}

module.exports = {
    attachRequestContext,
    getRequestOrigin,
    sanitizeUrlForLog,
};
