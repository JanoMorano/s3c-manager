'use strict';
/** Minimal OpenID Connect provider for tests: discovery, JWKS, authorize and token with PKCE. */

const http = require('node:http');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

async function startMockIdp({ clientId, clientSecret }) {
    const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'test', alg: 'RS256', use: 'sig' };
    const codes = new Map();
    // Claims of the next sign-in; tests change them. `tamper` edits the id_token payload.
    const idp = { claims: {}, tamper: (payload) => payload };
    let issuer;

    const server = http.createServer(async (req, res) => {
        const url = new URL(req.url, issuer);
        const json = (status, body) => {
            res.writeHead(status, { 'content-type': 'application/json' });
            res.end(JSON.stringify(body));
        };
        if (url.pathname === '/.well-known/openid-configuration') {
            return json(200, {
                issuer,
                authorization_endpoint: `${issuer}/authorize`,
                token_endpoint: `${issuer}/token`,
                jwks_uri: `${issuer}/jwks`,
                end_session_endpoint: `${issuer}/logout`,
                response_types_supported: ['code'],
                id_token_signing_alg_values_supported: ['RS256'],
                subject_types_supported: ['public'],
                code_challenge_methods_supported: ['S256'],
            });
        }
        if (url.pathname === '/jwks') return json(200, { keys: [jwk] });
        if (url.pathname === '/authorize') {
            const code = crypto.randomUUID();
            codes.set(code, Object.fromEntries(url.searchParams));
            const target = new URL(url.searchParams.get('redirect_uri'));
            target.searchParams.set('code', code);
            target.searchParams.set('state', url.searchParams.get('state'));
            res.writeHead(302, { location: target.href });
            return res.end();
        }
        if (url.pathname === '/token') {
            let body = '';
            for await (const chunk of req) body += chunk;
            const form = new URLSearchParams(body);
            const grant = codes.get(form.get('code'));
            codes.delete(form.get('code'));
            const challenge = crypto.createHash('sha256').update(form.get('code_verifier') ?? '').digest('base64url');
            if (!grant || challenge !== grant.code_challenge
                || form.get('client_id') !== clientId || form.get('client_secret') !== clientSecret) {
                return json(400, { error: 'invalid_grant' });
            }
            const payload = idp.tamper({ nonce: grant.nonce, ...idp.claims });
            return json(200, {
                access_token: 'opaque',
                token_type: 'Bearer',
                expires_in: 300,
                id_token: jwt.sign(payload, privateKey, {
                    algorithm: 'RS256', keyid: 'test', issuer, audience: clientId, expiresIn: 300,
                }),
            });
        }
        return json(404, {});
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    issuer = `http://127.0.0.1:${server.address().port}`;
    return Object.assign(idp, { issuer, close: () => new Promise((resolve) => server.close(resolve)) });
}

module.exports = { startMockIdp };
