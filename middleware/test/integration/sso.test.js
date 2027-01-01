'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, install, adminSession } = require('./harness');
const { startMockIdp } = require('./mock-idp');

const CLIENT = { clientId: 's3c-manager', clientSecret: 'idp-client-value' };
const PROXY_SECRET = 'proxy-boundary-value';
let idp;
let app;
let admin;

/** Settings saved in the database win over the environment. */
async function resetHeaderSsoSettings() {
    await app.query("DELETE FROM platform.app_config WHERE config_key LIKE 'auth.sso.%'");
}

before(async () => {
    idp = await startMockIdp(CLIENT);
    app = await startApp((baseUrl) => ({
        AUTH_RATE_LIMIT_IP_MAX: '1000',
        AUTH_LOCAL_LOGIN: 'admin',
        AUTH_SSO_ENABLED: 'true',
        AUTH_SSO_SHARED_SECRET: PROXY_SECRET,
        AUTH_OIDC_ENABLED: 'true',
        AUTH_OIDC_ISSUER_URL: idp.issuer,
        AUTH_OIDC_CLIENT_ID: CLIENT.clientId,
        AUTH_OIDC_CLIENT_SECRET: CLIENT.clientSecret,
        AUTH_OIDC_REDIRECT_URI: `${baseUrl}/api/v1/auth/oidc/callback`,
        AUTH_OIDC_ALLOW_INSECURE_HTTP: 'true',
        AUTH_OIDC_ADMIN_GROUPS: 'CN=S3C-Admins,OU=Groups,DC=home,DC=test',
        AUTH_OIDC_EDITOR_GROUPS: 'S3C-Editors; S3C-Authors',
        AUTH_OIDC_VIEWER_GROUPS: 'S3C-Readers',
        AUTH_OIDC_AUTO_PROVISION: 'true',
    }));
    await resetHeaderSsoSettings();
    await install(app);
    admin = await adminSession(app);
});
after(async () => {
    await app?.stop();
    await idp?.close();
});

/** Runs the browser redirects; returns the final location inside the application. */
async function signIn(claims, { next = '/services', session = app.session(), alter = (url) => url } = {}) {
    idp.claims = claims;
    const start = await session.raw('GET', `/api/v1/auth/oidc/login?next=${encodeURIComponent(next)}`);
    const authorize = start.headers.get('location');
    assert.ok(authorize.startsWith(idp.issuer), authorize);
    const consent = await fetch(authorize, { redirect: 'manual' });
    const callback = await session.raw('GET', alter(consent.headers.get('location')));
    return { location: callback.headers.get('location'), session };
}

test('a new user is created with the role of the highest group', async () => {
    const { location, session } = await signIn({
        sub: 'u-1', preferred_username: 'jana@home.test', name: 'Jana Test', email: 'Jana@Home.test', groups: ['S3C-Readers', 's3c-authors'],
    });
    assert.equal(location, '/services');
    const me = (await session.call('GET', '/auth/me')).body;
    assert.equal(me.username, 'jana@home.test');
    assert.equal(me.role, 'editor');
    assert.equal(me.auth_provider, 'ad');
});

test('the role follows the groups and distinguished names are supported', async () => {
    const { session } = await signIn({ sub: 'u-1', preferred_username: 'jana@home.test', groups: 'CN=S3C-Admins,OU=Groups,DC=home,DC=test' });
    assert.equal((await session.call('GET', '/auth/me')).body.role, 'admin');
    const lowered = await signIn({ sub: 'u-1', preferred_username: 'jana@home.test', groups: ['S3C-Readers'] });
    assert.equal((await lowered.session.call('GET', '/auth/me')).body.role, 'viewer');
});

test('a user without a mapped group is refused', async () => {
    const { location } = await signIn({ sub: 'u-2', preferred_username: 'petr@home.test', groups: ['Other'] });
    assert.equal(location, '/login?sso_error=no_role');
});

test('a prepared account is linked once and cannot be taken over by another subject', async () => {
    await admin.call('POST', '/admin/users', { username: 'eva', role: 'viewer', auth_provider: 'ad' });
    const first = await signIn({ sub: 'u-3', preferred_username: 'eva@home.test', groups: ['S3C-Readers'] });
    assert.equal((await first.session.call('GET', '/auth/me')).body.username, 'eva');
    const second = await signIn({ sub: 'u-4', preferred_username: 'eva@home.test', groups: ['S3C-Readers'] });
    assert.equal(second.location, '/login?sso_error=account_conflict');
    const foreign = await signIn({ sub: 'u-5', preferred_username: 'eva@partner.test', groups: ['S3C-Readers'] });
    const me = await foreign.session.call('GET', '/auth/me');
    assert.equal(me.body.username, 'eva@partner.test', 'a foreign domain gets its own account');
});

test('a local account is never opened through OIDC', async () => {
    const { location } = await signIn({ sub: 'u-6', preferred_username: 'root.admin', groups: ['S3C-Readers'] });
    assert.equal(location, '/login?sso_error=account_conflict');
});

test('a disabled account is refused', async () => {
    const [user] = await app.query("SELECT id FROM platform.users WHERE username = 'jana@home.test'");
    await admin.call('PUT', `/admin/users/${user.id}`, { is_active: false });
    const { location } = await signIn({ sub: 'u-1', preferred_username: 'jana@home.test', groups: ['S3C-Readers'] });
    assert.equal(location, '/login?sso_error=account_disabled');
});

test('forged responses are refused', async () => {
    const claims = { sub: 'u-7', preferred_username: 'x@home.test', groups: ['S3C-Readers'] };
    const state = await signIn(claims, { alter: (url) => url.replace(/state=[^&]+/, 'state=forged') });
    assert.equal(state.location, '/login?sso_error=rejected');
    idp.tamper = (payload) => ({ ...payload, nonce: 'forged' });
    assert.equal((await signIn(claims)).location, '/login?sso_error=rejected');
    idp.tamper = (payload) => payload;
    const noCookie = await app.session().raw('GET', '/api/v1/auth/oidc/callback?code=x&state=y');
    assert.equal(noCookie.headers.get('location'), '/login?sso_error=expired');
});

test('the target after sign-in stays inside the application', async () => {
    for (const next of ['https://evil.test', '//evil.test', '/\\evil.test', '/%2f/evil.test']) {
        const { location } = await signIn({ sub: 'u-3', preferred_username: 'eva@home.test', groups: ['S3C-Readers'] }, { next });
        assert.equal(location, '/', next);
    }
});

test('sign-out offers the provider sign-out for OIDC sessions only', async () => {
    const { session } = await signIn({ sub: 'u-3', preferred_username: 'eva@home.test', groups: ['S3C-Readers'] });
    const out = await session.call('POST', '/auth/logout');
    assert.ok(out.body.provider_logout_url.startsWith(`${idp.issuer}/logout`));
    assert.equal((await (await adminSession(app)).call('POST', '/auth/logout')).body.provider_logout_url, null);
});

test('with AUTH_LOCAL_LOGIN=admin only administrators use a local password', async () => {
    await admin.call('POST', '/admin/users', { username: 'local.editor', role: 'editor', password: 'Password-123' });
    assert.equal((await app.session().login('local.editor', 'Password-123')).status, 403);
});

test('the settings page starts from the environment', async () => {
    const { items } = (await admin.call('GET', '/admin/web-settings')).body;
    assert.equal(items.find((item) => item.key === 'auth.sso.enabled').value, 'true');
});

test('header SSO needs the proxy secret and binds the account to the full principal', async () => {
    await admin.call('POST', '/admin/users', { username: 'karel', role: 'viewer', auth_provider: 'ad' });
    const attempt = (principal, secret = PROXY_SECRET) => app.session().call('GET', '/auth/sso', undefined, {
        'x-remote-user': principal, ...(secret ? { 'x-sso-secret': secret } : {}),
    });
    assert.equal((await attempt('HOME\\karel', null)).status, 403);
    assert.equal((await attempt('HOME\\karel', 'wrong')).status, 403);
    assert.equal((await attempt('HOME\\karel')).status, 200);
    assert.equal((await attempt('PARTNER\\karel')).status, 403, 'same name in another domain');
    assert.equal((await attempt('HOME\\karel')).status, 200);
});

test('the SSO status page data contains no secrets', async () => {
    const status = await admin.call('GET', '/admin/sso-status');
    assert.equal(status.body.oidc.client_secret_configured, true);
    assert.doesNotMatch(JSON.stringify(status.body), new RegExp(`${CLIENT.clientSecret}|${PROXY_SECRET}`));
});
