'use strict';

const fs = require('node:fs');

require('dotenv').config({ quiet: true });

function firstNonEmpty(...values) {
    for (const value of values) {
        if (value != null && String(value).trim() !== '') {
            return String(value);
        }
    }
    return '';
}

function required(name) {
    const value = process.env[name];
    if (!value) throw new Error(`Missing required environment variable: ${name}`);
    return value;
}

function parseList(value) {
    return String(value ?? '').split(',').map((item) => item.trim()).filter(Boolean);
}

/** Directory groups are separated by semicolons, because distinguished names contain commas. */
function parseGroups(value) {
    return String(value ?? '').split(';').map((item) => item.trim()).filter(Boolean);
}

/** NAME_FILE (mounted secret) wins over NAME. */
function readSecret(name) {
    const file = process.env[`${name}_FILE`];
    return file ? fs.readFileSync(file, 'utf8').trim() : (process.env[name] || '').trim();
}

function parseRole(value) {
    const role = String(value ?? '').trim().toLowerCase();
    return ['viewer', 'editor', 'admin'].includes(role) ? role : '';
}

function parseBool(value, defaultValue = false) {
    if (value == null || value === '') return defaultValue;
    return String(value).toLowerCase() === 'true';
}

function parseNumber(value, defaultValue) {
    const parsed = parseInt(value ?? '', 10);
    return Number.isFinite(parsed) ? parsed : defaultValue;
}

const pgHost = process.env.DB_HOST || process.env.POSTGRES_HOST || 'postgres';
const pgPort = parseNumber(process.env.DB_PORT || process.env.POSTGRES_PORT, 5432);
const pgDatabase = process.env.DB_NAME || process.env.POSTGRES_DB || 'service_catalogue';
const pgUser = process.env.DB_USER || process.env.POSTGRES_USER || 'postgres';
const pgPassword = process.env.DB_PASSWORD || process.env.POSTGRES_PASSWORD || 'postgres';

const config = {
    app: {
        env: process.env.NODE_ENV || 'development',
        port: parseNumber(process.env.PORT, 4000),
        name: 'Service Catalogue API',
        // Reverse proxies in front of the application; null = not set. See utils/client-address.js.
        trustedProxyHops: parseNumber(process.env.TRUSTED_PROXY_HOPS, null),
    },

    db: {
        client: 'pg',
        connectionString: process.env.DATABASE_URL || null,
        host: pgHost,
        port: pgPort,
        database: pgDatabase,
        user: pgUser,
        password: pgPassword,
        server: pgHost,
        ssl: parseBool(process.env.DB_SSL, false)
            ? { rejectUnauthorized: !parseBool(process.env.DB_SSL_INSECURE_SKIP_VERIFY, false) }
            : false,
        pool: {
            max: parseNumber(process.env.DB_POOL_MAX, 10),
            min: parseNumber(process.env.DB_POOL_MIN, 2),
            idleTimeoutMillis: parseNumber(process.env.DB_IDLE_TIMEOUT_MS, 30000),
            connectionTimeoutMillis: parseNumber(process.env.DB_CONNECT_TIMEOUT_MS, 2000),
        },
    },

    dbPlatform: {
        database: pgDatabase,
        schema: 'platform',
    },

    dbData: {
        database: pgDatabase,
        schema: 'data',
    },

    install: {
        // SECURITY: when set, all pre-READY write endpoints require this token in X-Install-Token header.
        setupToken: (process.env.INSTALL_SETUP_TOKEN || '').trim(),
    },

    jwt: {
        secret: required('JWT_SECRET'),
        expiryMinutes: parseNumber(process.env.JWT_EXPIRY_MINUTES, 60),
        refreshDays: parseNumber(process.env.REFRESH_TOKEN_EXPIRY_DAYS, 7),
        issuer: 'service-catalogue',
        audience: 'service-catalogue-ui',
    },

    auth: {
        // 'all' or 'admin' (local passwords only for administrators, as a fallback for SSO outages).
        localLogin: process.env.AUTH_LOCAL_LOGIN === 'admin' ? 'admin' : 'all',
        // 'auto' follows X-Forwarded-Proto; 'true' forces Secure cookies.
        cookieSecure: process.env.AUTH_COOKIE_SECURE || 'auto',
        sso: {
            enabled: process.env.AUTH_SSO_ENABLED === 'true',
            header: process.env.AUTH_SSO_HEADER || 'x-remote-user',
            displayNameHeader: process.env.AUTH_SSO_DISPLAY_NAME_HEADER || 'x-remote-name',
            emailHeader: process.env.AUTH_SSO_EMAIL_HEADER || 'x-remote-email',
            givenNameHeader: process.env.AUTH_SSO_GIVEN_NAME_HEADER || 'x-remote-given-name',
            surnameHeader: process.env.AUTH_SSO_SURNAME_HEADER || 'x-remote-surname',
            departmentHeader: process.env.AUTH_SSO_DEPARTMENT_HEADER || 'x-remote-department',
            // Domains accepted from the directory (`DOMAIN` of DOMAIN\user or of user@domain).
            // Empty = any domain; set it when the directory trusts other domains.
            allowedDomains: parseList(process.env.AUTH_SSO_ALLOWED_DOMAINS).map((item) => item.toLowerCase()),
            // SECURITY: shared secret the proxy must send. Without it header SSO is rejected.
            sharedSecret: firstNonEmpty(
                process.env.AUTH_SSO_SHARED_SECRET,
                process.env.AUTH_SSO_TRUSTED_PROXY_SHARED_SECRET
            ),
            sharedSecretHeader: firstNonEmpty(
                process.env.AUTH_SSO_SHARED_SECRET_HEADER,
                process.env.AUTH_SSO_TRUSTED_PROXY_HEADER,
                'x-sso-secret'
            ),
            // Backward-compatible aliases used by auth route validation/tests.
            trustedProxySharedSecret: firstNonEmpty(
                process.env.AUTH_SSO_SHARED_SECRET,
                process.env.AUTH_SSO_TRUSTED_PROXY_SHARED_SECRET
            ),
            trustedProxyHeader: firstNonEmpty(
                process.env.AUTH_SSO_SHARED_SECRET_HEADER,
                process.env.AUTH_SSO_TRUSTED_PROXY_HEADER,
                'x-sso-secret'
            ),
        },
        oidc: {
            enabled: parseBool(process.env.AUTH_OIDC_ENABLED, false),
            label: process.env.AUTH_OIDC_LABEL || '',
            issuerUrl: (process.env.AUTH_OIDC_ISSUER_URL || '').trim(),
            clientId: (process.env.AUTH_OIDC_CLIENT_ID || '').trim(),
            clientSecret: readSecret('AUTH_OIDC_CLIENT_SECRET'),
            redirectUri: (process.env.AUTH_OIDC_REDIRECT_URI || '').trim(),
            postLogoutRedirectUri: (process.env.AUTH_OIDC_POST_LOGOUT_REDIRECT_URI || '').trim(),
            providerLogout: parseBool(process.env.AUTH_OIDC_PROVIDER_LOGOUT, true),
            scopes: process.env.AUTH_OIDC_SCOPES || 'openid profile email',
            // AD FS sends upn/unique_name, Keycloak and Entra ID preferred_username.
            usernameClaims: parseList(process.env.AUTH_OIDC_USERNAME_CLAIM || 'preferred_username,upn,unique_name'),
            groupsClaim: process.env.AUTH_OIDC_GROUPS_CLAIM || 'groups',
            roleGroups: {
                admin: parseGroups(process.env.AUTH_OIDC_ADMIN_GROUPS),
                editor: parseGroups(process.env.AUTH_OIDC_EDITOR_GROUPS),
                viewer: parseGroups(process.env.AUTH_OIDC_VIEWER_GROUPS),
            },
            autoProvision: parseBool(process.env.AUTH_OIDC_AUTO_PROVISION, false),
            defaultRole: parseRole(process.env.AUTH_OIDC_DEFAULT_ROLE),
            timeoutSeconds: parseNumber(process.env.AUTH_OIDC_TIMEOUT_SECONDS, 10),
            // Local testing only; refused in production.
            allowInsecureHttp: parseBool(process.env.AUTH_OIDC_ALLOW_INSECURE_HTTP, false),
        },
    },

    mcp: {
        enabled: parseBool(process.env.MCP_ENABLED, false),
        // Tokens of AD/OIDC accounts need a recent sign-in, because an account disabled
        // only in the directory is not known here. 0 = no check.
        ssoMaxIdleDays: parseNumber(process.env.MCP_SSO_MAX_IDLE_DAYS, 30),
    },

    cors: {
        origins: (process.env.CORS_ORIGINS || 'http://localhost:8080,http://127.0.0.1:8080,http://localhost:5173,http://localhost:3000')
            .split(/[,;]/)
            .map((item) => item.trim())
            .filter(Boolean),
    },

    cache: {
        dashboardTtl: parseNumber(process.env.CACHE_DASHBOARD_TTL, 300),
        c3TaxonomyTtl: parseNumber(process.env.CACHE_C3_TTL, 86400),
        c3DashboardTtl: parseNumber(process.env.CACHE_C3_DASHBOARD_TTL, 600),
        c3CapabilityMapTtl: parseNumber(process.env.CACHE_C3_CAPABILITY_MAP_TTL, 600),
        listTypeTtl: parseNumber(process.env.CACHE_LIST_TYPE_TTL, 3600),
    },

    retention: {
        enabled: process.env.ENABLE_RETENTION_SCHEDULER !== 'false',
        runnerName: process.env.RETENTION_RUNNER_NAME || 'inline-app',
        runnerKind: process.env.RETENTION_RUNNER_KIND || 'app-inline',
        purgeIntervalSeconds: parseNumber(process.env.RETENTION_PURGE_INTERVAL_SECONDS, 86400),
        heartbeatTtlSeconds: parseNumber(process.env.RETENTION_HEARTBEAT_TTL_SECONDS, 180),
    },

    init: {
        seedCapabilityMap: parseBool(process.env.INIT_WITH_C3_CAPABILITY_MAP_SEED, false),
    },

    sp: {
        siteUrl: process.env.SP_SITE_URL || '',
        catalogList: process.env.SP_CATALOG_LIST || 'ServiceCatalog',
        flavourList: process.env.SP_FLAVOUR_LIST || 'ServiceFlavours',
        relationList: process.env.SP_RELATION_LIST || 'ServiceRelations',
    },

    rateLimit: {
        auth: {
            windowMs: 15 * 60 * 1000,
            max: parseNumber(process.env.AUTH_RATE_LIMIT_IP_MAX, 20),
            // Failed attempts per TCP peer: a client, or everybody behind one reverse proxy.
            peerMax: parseNumber(process.env.AUTH_RATE_LIMIT_PEER_MAX, 200),
            // Failed attempts per account; does not depend on client-supplied addresses.
            accountMax: parseNumber(process.env.AUTH_RATE_LIMIT_ACCOUNT_MAX, 10),
        },
        api: {
            windowMs: 60 * 1000,
            max: parseNumber(process.env.RATE_LIMIT_API_MAX, 6000),
        },
    },

    logging: {
        level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
    },
};

module.exports = config;
