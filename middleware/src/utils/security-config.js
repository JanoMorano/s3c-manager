'use strict';

const PLACEHOLDER_PATTERNS = [
    /change[-_ ]?(me|this)/i,
    /please[-_ ]?change/i,
    /replace[-_ ]?me/i,
    /example/i,
];

const WEAK_SECRET_PATTERNS = [
    ...PLACEHOLDER_PATTERNS,
    /default/i,
    /password/i,
    /postgres/i,
    /secret/i,
];

/** Empty, or a value copied from the sample configuration. */
function isPlaceholderSecret(value) {
    const secret = String(value || '').trim();
    return !secret || PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(secret));
}

function isWeakJwtSecret(value, { minLength = 32 } = {}) {
    const secret = String(value || '').trim();
    if (secret.length < minLength) return true;
    return WEAK_SECRET_PATTERNS.some((pattern) => pattern.test(secret));
}

/** Problems of an enabled OIDC configuration; empty when it is usable. */
function findOidcConfigErrors(oidc, { production = true } = {}) {
    if (!oidc?.enabled) return [];
    const errors = [];
    if (!oidc.clientId) errors.push('AUTH_OIDC_CLIENT_ID is missing');
    for (const [name, value] of [['AUTH_OIDC_ISSUER_URL', oidc.issuerUrl], ['AUTH_OIDC_REDIRECT_URI', oidc.redirectUri]]) {
        if (!URL.canParse(value)) errors.push(`${name} is not a valid URL`);
    }
    if (URL.canParse(oidc.redirectUri) && !new URL(oidc.redirectUri).pathname.endsWith('/api/v1/auth/oidc/callback')) {
        errors.push('AUTH_OIDC_REDIRECT_URI must end with /api/v1/auth/oidc/callback');
    }
    if (production && oidc.allowInsecureHttp) errors.push('AUTH_OIDC_ALLOW_INSECURE_HTTP is not allowed in production');
    return errors;
}

function assertProductionSecrets(config) {
    const production = String(config?.app?.env || '').trim().toLowerCase() === 'production';
    const oidcErrors = findOidcConfigErrors(config?.auth?.oidc, { production });
    if (oidcErrors.length) throw new Error(`Invalid OIDC configuration: ${oidcErrors.join('; ')}.`);
    if (!production) return;

    if (isWeakJwtSecret(config?.jwt?.secret)) {
        throw new Error(
            'Refusing to start in production: JWT_SECRET is weak or placeholder-like. ' +
            'Set a unique random value with at least 32 characters before starting the app.'
        );
    }
}

module.exports = {
    assertProductionSecrets,
    findOidcConfigErrors,
    isPlaceholderSecret,
    isWeakJwtSecret,
};
