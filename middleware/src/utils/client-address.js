'use strict';
/**
 * Address of the client behind Next.js and optional reverse proxies.
 *
 * Next.js forwards every request over loopback. frontend/peer-address.mjs appends
 * the address of its TCP peer to X-Forwarded-For, so the last entry is always real:
 *
 *   X-Forwarded-For: <claimed by the client or set by proxies …>, <TCP peer of Next.js>
 */

const LOOPBACK = /^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/;

/**
 * Value of Express `trust proxy`. `hops` = reverse proxies in front of the
 * application: 0 ignores the header sent by the client. Without a setting one
 * proxy is assumed when the header is present, as in earlier versions.
 */
function trustProxySetting(hops) {
    if (hops === null || hops === undefined) return (address, index) => index < 2;
    return (address, index) => index <= hops;
}

/** TCP peer of the application: a reverse proxy or the client itself. */
function peerAddress(req) {
    const socketAddress = req.socket?.remoteAddress ?? '';
    if (!LOOPBACK.test(socketAddress)) return socketAddress;
    const entries = String(req.headers?.['x-forwarded-for'] ?? '').split(',').map((entry) => entry.trim()).filter(Boolean);
    return entries.at(-1) ?? socketAddress;
}

module.exports = { trustProxySetting, peerAddress };
