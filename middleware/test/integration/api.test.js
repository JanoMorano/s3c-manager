'use strict';

const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, install, adminSession, ADMIN } = require('./harness');
const { serviceScore } = require('../../src/services/scoring');

let app;
let admin;

before(async () => {
    app = await startApp({ AUTH_RATE_LIMIT_IP_MAX: '1000' });
    const anonymous = await app.session().call('POST', '/install/repair', { confirm: true });
    assert.equal(anonymous.status, 401, 'repair needs the setup token before the installation');
    await install(app);
    admin = await adminSession(app);
});
after(() => app?.stop());

async function createUser(username, role = 'editor', password = 'Password-123') {
    const result = await admin.call('POST', '/admin/users', { username, role, password });
    assert.equal(result.status, 201, JSON.stringify(result.body));
    return { ...result.body, password };
}

async function createDraft(serviceId, extra = {}) {
    const result = await admin.call('POST', '/services', { service_id: serviceId, title: `Service ${serviceId}`, service_type: 'CF', ...extra });
    assert.equal(result.status, 201, JSON.stringify(result.body));
    return result.body;
}

describe('sessions', () => {
    test('a refresh token is not accepted as an access token', async () => {
        await createUser('it.tokens');
        const user = app.session();
        await user.login('it.tokens', 'Password-123');
        const bearer = (name) => ({ authorization: `Bearer ${user.cookies.get(name)}` });
        const fresh = app.session();
        assert.equal((await fresh.call('GET', '/auth/me', undefined, bearer('sc_access_token'))).status, 200);
        assert.equal((await fresh.call('GET', '/auth/me', undefined, bearer('sc_refresh_token'))).status, 401);
    });

    test('two sign-ins in the same second are separate sessions', async () => {
        const [a, b] = [app.session(), app.session()];
        await Promise.all([a.login(ADMIN.username, ADMIN.password), b.login(ADMIN.username, ADMIN.password)]);
        assert.notEqual(a.cookies.get('sc_refresh_token'), b.cookies.get('sc_refresh_token'));
        await a.call('POST', '/auth/logout');
        assert.equal((await b.call('POST', '/auth/refresh', {})).status, 200);
    });

    test('a password change ends other sessions and keeps the current one', async () => {
        await createUser('it.password');
        const [current, other] = [app.session(), app.session()];
        await current.login('it.password', 'Password-123');
        await other.login('it.password', 'Password-123');
        await new Promise((resolve) => setTimeout(resolve, 1100));
        const change = await current.call('POST', '/auth/change-password', { current_password: 'Password-123', new_password: 'Password-456' });
        assert.equal(change.status, 200);
        assert.equal((await current.call('GET', '/auth/me')).status, 200);
        assert.equal((await other.call('GET', '/auth/me')).status, 401);
        assert.equal((await other.call('POST', '/auth/refresh', {})).status, 401);
    });

    test('the sign-in limit cannot be avoided with X-Forwarded-For', async () => {
        await createUser('it.limit');
        const statuses = [];
        for (let i = 0; i < 12; i += 1) {
            const result = await app.session().login('it.limit', 'wrong', { 'x-forwarded-for': `203.0.113.${i}` });
            statuses.push(result.status);
        }
        assert.deepEqual(statuses.slice(0, 10), Array(10).fill(401));
        assert.deepEqual(statuses.slice(10), [429, 429]);
    });

    test('a user cannot sign governance records as somebody else', async () => {
        await createUser('it.signer');
        const user = app.session();
        await user.login('it.signer', 'Password-123');
        assert.equal((await user.call('PATCH', '/auth/me', { email: 'root@example.test' })).status, 409);
        assert.equal((await user.call('PATCH', '/auth/me', { email: 'board@example.test', display_name: 'Root Admin' })).status, 200);
        const review = await user.call('POST', '/governance/reviews', { service_id: 'DEMO-DAP-003', review_type: 'it_signature' });
        assert.equal(review.body.item.requested_by, 'it.signer');
        const decision = await user.call('POST', '/governance/decisions', {
            service_id: 'DEMO-DAP-003', decision_type: 'other', decision: 'rejected', rationale: 'signature test',
        });
        assert.equal(decision.body.item.decided_by, 'it.signer');
        const log = (await admin.call('GET', '/admin/logs?limit=20')).body.items;
        assert.ok(log.some((entry) => entry.table_name === 'GovernanceDecision' && entry.performed_by === 'it.signer'));
        assert.ok(log.some((entry) => entry.table_name === 'Users' && entry.performed_by === 'it.signer'));
    });

    test('a forced password change applies to one user only', async () => {
        await admin.call('POST', '/admin/users', { username: 'it.first', role: 'editor', password: 'Password-123', must_change_password: true });
        const user = app.session();
        const login = await user.login('it.first', 'Password-123');
        assert.equal(login.body.user.must_change_password, true);
        assert.equal((await user.call('GET', '/services')).status, 403);
        await user.call('POST', '/auth/change-password', { current_password: 'Password-123', new_password: 'Password-456' });
        assert.equal((await user.call('GET', '/services')).status, 200);
        assert.equal((await admin.call('GET', '/services')).status, 200);
    });

    test('the profile can be saved with and without an e-mail', async () => {
        assert.equal((await admin.call('PATCH', '/auth/me', { display_name: 'Root' })).status, 200);
        assert.equal((await admin.call('PATCH', '/auth/me', { email: 'new@example.test' })).status, 200);
        const me = await admin.call('GET', '/auth/me');
        assert.equal(me.body.display_name, 'Root');
        assert.equal(me.body.email, 'new@example.test');
    });

    test('a malformed cookie is an unauthenticated request', async () => {
        const result = await app.session().call('GET', '/auth/me', undefined, { cookie: 'sc_access_token=%E0%A4%A' });
        assert.equal(result.status, 401);
    });
});

describe('users', () => {
    test('the last active administrator cannot be demoted or disabled', async () => {
        const me = (await admin.call('GET', '/auth/me')).body;
        assert.equal((await admin.call('PUT', `/admin/users/${me.id}`, { role: 'viewer' })).status, 409);
        assert.equal((await admin.call('PUT', `/admin/users/${me.id}`, { is_active: false })).status, 409);
    });

    test('the password policy applies to accounts created by an administrator', async () => {
        const result = await admin.call('POST', '/admin/users', { username: 'it.weak', role: 'viewer', password: 'aaaaaaaa' });
        assert.equal(result.status, 400);
    });
});

describe('services', () => {
    test('a new service is a draft and cannot skip the publish gate', async () => {
        const created = await createDraft('IT-DRAFT');
        assert.equal(created.lifecycle_stage_code, 'draft');
        const active = await admin.call('POST', '/services', { service_id: 'IT-ACTIVE', title: 'Active', service_type: 'CF', service_status: 'active' });
        assert.equal(active.status, 409);
        assert.ok(active.body.readiness.blockers.length > 0);
        assert.equal((await admin.call('GET', '/services/IT-ACTIVE')).status, 404, 'nothing is left behind');
    });

    test('a failed create leaves no partial record', async () => {
        const result = await admin.call('POST', '/services', { service_id: 'IT-PARTIAL', title: 'Partial', service_type: 'CF', available_on: ['NO-SUCH-DOMAIN'] });
        assert.equal(result.status, 422);
        assert.equal((await admin.call('GET', '/services/IT-PARTIAL')).status, 404);
    });

    test('an edit based on an outdated record is refused', async () => {
        const created = await createDraft('IT-LOCK');
        const first = await admin.call('PUT', '/services/IT-LOCK', { title: 'First', expected_updated_at: created.updated_at });
        assert.equal(first.status, 200);
        const second = await admin.call('PUT', '/services/IT-LOCK', { title: 'Second', expected_updated_at: created.updated_at });
        assert.equal(second.status, 412);
        assert.equal((await admin.call('GET', '/services/IT-LOCK')).body.title, 'First');
    });

    test('history contains only the service itself, once per change', async () => {
        await createDraft('IT-H1');
        await createDraft('IT-H10');
        await admin.call('PUT', '/services/IT-H10', { title: 'Renamed' });
        const history = (await admin.call('GET', '/services/IT-H1/history')).body;
        assert.deepEqual(history.map((item) => item.action), ['INSERT']);
    });

    test('only dependent services block a deletion; relations are closed with it', async () => {
        await createDraft('IT-APP');
        await createDraft('IT-DB');
        const relation = { from_service_id: 'IT-APP', to_service_id: 'IT-DB', relation_type: 'depends_on' };
        assert.equal((await admin.call('POST', '/relations', relation)).status, 201);
        assert.equal((await admin.call('POST', '/relations', relation)).status, 409, 'duplicate relation');

        const blocked = await admin.call('DELETE', '/services/IT-DB');
        assert.equal(blocked.status, 409);
        assert.deepEqual(blocked.body.dependents.map((item) => item.service_id), ['IT-APP']);

        assert.equal((await admin.call('DELETE', '/services/IT-APP')).status, 200);
        assert.equal((await admin.call('GET', '/services/IT-DB')).body.relation_count, 0);
        const again = await admin.call('POST', '/services', { service_id: 'IT-APP', title: 'Again', service_type: 'CF' });
        assert.equal(again.status, 409);
        assert.match(again.body.error, /smazané/);
    });

    test('completeness score is stored and matches the application', async () => {
        await createDraft('IT-SCORE', { summary: 'Short', detailed_description: 'Long enough text', unit_of_measure: 'user' });
        await admin.call('PUT', '/services/IT-SCORE', { sla_availability: 99.9, sla_delivery: 5 });
        const rows = await app.query('SELECT service_id, completeness_score::int AS score FROM data.service_catalog WHERE is_deleted = FALSE AND is_stub = FALSE');
        assert.ok(rows.length >= 8);
        for (const { service_id: id, score } of rows) {
            const detail = (await admin.call('GET', `/services/${id}`)).body;
            assert.equal(score, serviceScore(detail, detail.flavours), id);
        }
        assert.equal(rows.find((row) => row.service_id === 'IT-SCORE').score, 55);
        const ready = await admin.call('GET', '/services?readiness=ready');
        assert.ok(ready.body.total > 0, 'the readiness filter finds complete services');
    });

    test('SLA values are validated', async () => {
        await createDraft('IT-SLA');
        for (const value of ['abc', 150, -1]) {
            assert.equal((await admin.call('POST', '/services/IT-SLA/sla', { availability_pct: value })).status, 422, String(value));
        }
        assert.equal((await admin.call('POST', '/services/IT-SLA/sla', { availability_pct: '99,5' })).status, 201);
    });

    test('invalid input is answered with 4xx', async () => {
        const cases = [
            ['GET', '/services?page=abc&limit=-5', undefined, 200],
            ['GET', '/admin/logs?page=abc', undefined, 200],
            ['PUT', '/relations/abc', { relation_note: 'x' }, 400],
            ['POST', '/readiness/services/IT-DRAFT/exceptions', { rule_key: 'nope', reason: 'x' }, 422],
            ['POST', '/readiness/services/IT-DRAFT/exceptions', { rule_key: 'service_has_owner', reason: 'x', expires_at: '2020-01-01' }, 422],
            ['POST', '/governance/reviews', { service_id: 'IT-DRAFT', review_type: 'publish', due_at: 'garbage' }, 400],
        ];
        for (const [method, url, body, expected] of cases) {
            assert.equal((await admin.call(method, url, body)).status, expected, `${method} ${url}`);
        }
    });
});

describe('readiness', () => {
    test('the summary of one service describes that service', async () => {
        const result = await admin.call('GET', '/readiness/summary?service_id=IT-DRAFT&limit=1');
        assert.deepEqual(result.body.items.map((item) => item.service_id), ['IT-DRAFT']);
        assert.equal(result.body.counts.total, 1);
    });

    test('counts cover all services, not the current page', async () => {
        const all = (await admin.call('GET', '/readiness/summary?limit=500')).body;
        const page = (await admin.call('GET', '/readiness/summary?limit=2')).body;
        assert.deepEqual(page.counts, all.counts);
        assert.equal(page.items.length, 2);
        assert.ok(all.counts.total > 2);
    });
});

describe('import, export and audit', () => {
    test('CSV import and export succeed and are audited', async () => {
        const csv = 'service_id,title,service_type\nIT-CSV,Imported,CF\n';
        const imported = await admin.raw('POST', '/api/v1/import/services/csv', { body: csv, text: true, headers: { 'content-type': 'text/csv' } });
        assert.ok(imported.ok, await imported.text());
        const exported = await admin.raw('GET', '/api/v1/services/export/csv');
        assert.equal(exported.status, 200);
        assert.match(await exported.text(), /IT-CSV/);
        const actions = (await app.query('SELECT DISTINCT action FROM platform.audit_log')).map((row) => row.action);
        for (const action of ['AUTH_SUCCESS', 'AUTH_FAILURE', 'IMPORT', 'EXPORT_CSV']) assert.ok(actions.includes(action), action);
    });

    test('SSO setting changes are audited', async () => {
        const items = (await admin.call('GET', '/admin/web-settings')).body.items;
        const payload = Object.fromEntries(items.map((item) => [item.key, item.value]));
        assert.equal((await admin.call('PUT', '/admin/web-settings', { ...payload, 'auth.sso.header': 'x-user' })).status, 200);
        const [entry] = await app.query("SELECT changed_fields FROM platform.audit_log WHERE action = 'CONFIG_CHANGE'");
        assert.equal(entry.changed_fields, '["auth.sso.header"]');
        await admin.call('PUT', '/admin/web-settings', payload);
    });

    test('import health hides file and user names without a session', async () => {
        const anonymous = (await app.session().raw('GET', '/health/import').then((r) => r.json())).last_import_batch;
        assert.equal(anonymous.row_count, 1);
        assert.equal(anonymous.filename, undefined);
        assert.equal(anonymous.imported_by, undefined);
    });
});

test('no request in this suite ended with an internal error', () => {
    assert.doesNotMatch(app.log(), /→ 500/);
});
