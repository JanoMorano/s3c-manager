'use strict';
/**
 * OpenID Connect sign-in: authorization code flow with PKCE, state and nonce.
 * Works with AD FS 2016+, Entra ID, Keycloak and other compliant providers.
 */

const crypto = require('crypto');
const config = require('../config');

const TRANSACTION_TTL_SECONDS = 600;

let clientPromise = null;

// openid-client is an ES module.
const loadLibrary = () => import('openid-client');

/** Discovered provider configuration; a failed discovery is retried on the next call. */
async function getClient() {
    if (!clientPromise) {
        clientPromise = (async () => {
            const oidc = config.auth.oidc;
            const client = await loadLibrary();
            const authentication = oidc.clientSecret
                ? client.ClientSecretPost(oidc.clientSecret)
                : client.None();
            const options = { timeout: oidc.timeoutSeconds };
            if (oidc.allowInsecureHttp) options.execute = [client.allowInsecureRequests];
            return client.discovery(new URL(oidc.issuerUrl), oidc.clientId, undefined, authentication, options);
        })();
        clientPromise.catch(() => { clientPromise = null; });
    }
    return clientPromise;
}

// ── Sign-in transaction ─────────────────────────────────────────────────────
// state, nonce and the PKCE verifier travel in an encrypted HttpOnly cookie, so
// the flow needs no server-side store and works with several instances.

function transactionKey() {
    return Buffer.from(crypto.hkdfSync('sha256', config.jwt.secret, '', 's3c-oidc-transaction', 32));
}

function sealTransaction(transaction) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', transactionKey(), iv);
    const body = JSON.stringify({ ...transaction, exp: Date.now() + TRANSACTION_TTL_SECONDS * 1000 });
    const encrypted = Buffer.concat([cipher.update(body, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
}

function openTransaction(sealed) {
    try {
        const data = Buffer.from(String(sealed ?? ''), 'base64url');
        const decipher = crypto.createDecipheriv('aes-256-gcm', transactionKey(), data.subarray(0, 12), { authTagLength: 16 });
        decipher.setAuthTag(data.subarray(12, 28));
        const body = Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
        const transaction = JSON.parse(body);
        return transaction.exp > Date.now() ? transaction : null;
    } catch {
        return null;
    }
}

/** Only paths inside the application are accepted as the target after sign-in. */
function sanitizeNext(value) {
    const next = String(value ?? '');
    // eslint-disable-next-line no-control-regex
    if (!/^\/(?![/\\])/.test(next) || /[\\\u0000-\u001f]/.test(next) || /^\/%(2f|5c)/i.test(next)) return '/';
    return next.slice(0, 1000);
}

async function beginLogin(next) {
    const oidc = config.auth.oidc;
    const provider = await getClient();
    const client = await loadLibrary();
    const transaction = {
        state: client.randomState(),
        nonce: client.randomNonce(),
        verifier: client.randomPKCECodeVerifier(),
        next: sanitizeNext(next),
    };
    const url = client.buildAuthorizationUrl(provider, {
        redirect_uri: oidc.redirectUri,
        scope: oidc.scopes,
        state: transaction.state,
        nonce: transaction.nonce,
        code_challenge: await client.calculatePKCECodeChallenge(transaction.verifier),
        code_challenge_method: 'S256',
    });
    return { url: url.href, transaction: sealTransaction(transaction) };
}

function firstClaim(claims, names) {
    for (const name of names) {
        const value = claims[name];
        if (typeof value === 'string' && value.trim()) return value.trim();
    }
    return null;
}

function toIdentity(claims, oidc = config.auth.oidc) {
    const groups = claims[oidc.groupsClaim];
    return {
        issuer: claims.iss,
        subject: claims.sub,
        principal: firstClaim(claims, oidc.usernameClaims),
        display_name: firstClaim(claims, ['name', 'display_name']),
        email: firstClaim(claims, ['email'])?.toLowerCase() ?? null,
        given_name: firstClaim(claims, ['given_name']),
        surname: firstClaim(claims, ['family_name']),
        department: firstClaim(claims, ['department']),
        groups: Array.isArray(groups) ? groups : typeof groups === 'string' ? [groups] : [],
    };
}

/** Exchanges the code and returns the verified identity. `query` is the raw callback query string. */
async function completeLogin(query, transaction) {
    const provider = await getClient();
    const client = await loadLibrary();
    // The registered redirect URI is used instead of the Host header of the request.
    const currentUrl = new URL(config.auth.oidc.redirectUri);
    currentUrl.search = query;
    const tokens = await client.authorizationCodeGrant(provider, currentUrl, {
        pkceCodeVerifier: transaction.verifier,
        expectedState: transaction.state,
        expectedNonce: transaction.nonce,
        idTokenExpected: true,
    });
    return toIdentity(tokens.claims());
}

/** Provider sign-out URL, or null when the provider does not publish one. */
async function getLogoutUrl() {
    const oidc = config.auth.oidc;
    if (!oidc.enabled || !oidc.providerLogout) return null;
    try {
        const provider = await getClient();
        if (!provider.serverMetadata().end_session_endpoint) return null;
        const client = await loadLibrary();
        return client.buildEndSessionUrl(provider, {
            ...(oidc.postLogoutRedirectUri ? { post_logout_redirect_uri: oidc.postLogoutRedirectUri } : {}),
        }).href;
    } catch {
        return null;
    }
}

module.exports = {
    TRANSACTION_TTL_SECONDS,
    beginLogin,
    completeLogin,
    openTransaction,
    sealTransaction,
    sanitizeNext,
    toIdentity,
    getLogoutUrl,
};
