'use strict';

/** Reads one request cookie. A malformed value is treated as missing. */
function readCookie(req, name) {
    for (const part of String(req?.headers?.cookie || '').split(';')) {
        const [rawKey, ...rest] = part.split('=');
        if (String(rawKey || '').trim() !== name) continue;
        try {
            return decodeURIComponent(rest.join('=').trim());
        } catch {
            return null;
        }
    }
    return null;
}

module.exports = { readCookie };
