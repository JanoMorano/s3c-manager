'use strict';

const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { startApp, install, adminSession, SETUP_TOKEN } = require('./harness');

let app;
let admin;
let editor;
let viewer;
const CAP = { int: 'demo-cp-0001-0000-000000000003', iam: 'demo-cp-0002-0000-000000000021', auto: 'demo-cp-0003-0000-000000000019', open: 'demo-cp-0004-0000-000000000020' };

before(async () => {
    app = await startApp({ AUTH_RATE_LIMIT_IP_MAX: '1000' });
    await install(app);
    admin = await adminSession(app);
    const member = async (username, role) => {
        const created = await admin.call('POST', '/admin/users', { username, role, password: 'Password-123' });
        assert.equal(created.status, 201, JSON.stringify(created.body));
        const session = app.session();
        await session.login(username, 'Password-123');
        return session;
    };
    editor = await member('map.editor', 'editor');
    viewer = await member('map.viewer', 'viewer');
});
after(() => app?.stop());

const read = async (session = editor) => (await session.call('GET', '/capabilities/service-map')).body;
const rolesOf = async (serviceId) => Object.fromEntries((await read()).mappings.filter((item) => item.service_id === serviceId).map((item) => [item.c3_uuid, item.mapping_role]));
const save = (changes, session = editor) => session.call('PUT', '/taxonomy/mapping', { changes });

describe('service map', () => {
    test('returns capabilities, services, links and mandatory dependencies', async () => {
        const map = await read(viewer);
        assert.ok(map.capabilities.some((item) => item.uuid === CAP.open && item.is_complete === false));
        assert.equal((await rolesOf('DEMO-IAM-002'))[CAP.iam], 'primary');
        assert.ok(map.dependencies.some((item) => item.from_service_id === 'DEMO-PIS-001' && item.to_service_id === 'DEMO-IAM-002'));
        assert.ok(!map.dependencies.some((item) => item.from_service_id === 'DEMO-LRG-005'), 'a replacement is not a dependency');
    });

    test('an editor moves links, a viewer may not', async () => {
        const change = { service_id: 'DEMO-DOC-006', c3_uuid: CAP.open, from: null, to: 'primary' };
        assert.equal((await save([change], viewer)).status, 403);
        const result = await save([{ service_id: 'DEMO-DOC-006', c3_uuid: CAP.int, from: 'primary', to: null }, change, { ...change, c3_uuid: CAP.iam, to: 'supporting' }]);
        assert.equal(result.status, 200, JSON.stringify(result.body));
        assert.deepEqual(await rolesOf('DEMO-DOC-006'), { [CAP.open]: 'primary', [CAP.iam]: 'supporting' });
        const audit = await app.query("SELECT performed_by FROM platform.audit_log WHERE table_name = 'ServiceC3Mapping' AND record_label = 'DEMO-DOC-006'");
        assert.deepEqual(audit.map((row) => row.performed_by), ['map.editor']);
    });

    test('a demoted link is counted as supporting by the coverage views', async () => {
        const result = await save([
            { service_id: 'DEMO-RPA-004', c3_uuid: CAP.auto, from: 'primary', to: 'supporting' },
            { service_id: 'DEMO-RPA-004', c3_uuid: CAP.int, from: null, to: 'primary' },
        ]);
        assert.equal(result.status, 200, JSON.stringify(result.body));
        const rows = await app.query("SELECT capability_uuid, normalized_role FROM data.v_capability_governance_mapping WHERE service_id = 'DEMO-RPA-004'");
        assert.deepEqual(new Map(rows.map((row) => [row.capability_uuid, row.normalized_role])), new Map([[CAP.auto, 'supporting'], [CAP.int, 'primary']]));
    });

    test('an active service keeps a complete main capability and nothing is saved by halves', async () => {
        const other = { service_id: 'DEMO-DOC-006', c3_uuid: CAP.auto, from: null, to: 'supporting' };
        const without = await save([other, { service_id: 'DEMO-IAM-002', c3_uuid: CAP.iam, from: 'primary', to: null }]);
        assert.equal(without.status, 409);
        assert.match(without.body.error, /Identity/);
        const incomplete = await save([other, { service_id: 'DEMO-IAM-002', c3_uuid: CAP.iam, from: 'primary', to: null }, { service_id: 'DEMO-IAM-002', c3_uuid: CAP.open, from: null, to: 'primary' }]);
        assert.equal(incomplete.status, 409);
        assert.equal((await rolesOf('DEMO-DOC-006'))[CAP.auto], undefined);
        assert.deepEqual(await rolesOf('DEMO-IAM-002'), { [CAP.iam]: 'primary' });
    });

    test('refuses stale, duplicate and malformed changes', async () => {
        const change = { service_id: 'DEMO-IAM-002', c3_uuid: CAP.int, from: 'supporting', to: 'primary' };
        assert.equal((await save([change])).status, 409);
        assert.equal((await save([{ ...change, from: null }])).status, 422, 'a second main capability');
        for (const changes of [[], [change, change], [{ ...change, to: 'owner' }], [{ ...change, service_id: null }], [{ ...change, from: 'primary' }]]) {
            assert.equal((await save(changes)).status, 400, JSON.stringify(changes));
        }
        assert.equal((await save([{ ...change, from: null, c3_uuid: 'nope' }])).status, 409);
    });
});

describe('installer', () => {
    test('a repair with more administrators can be finished', async () => {
        const second = await admin.call('POST', '/admin/users', { username: 'map.admin2', role: 'admin', password: 'Password-123' });
        assert.equal(second.status, 201);
        assert.equal((await admin.call('POST', '/install/repair', { confirm: true })).status, 200);
        const wizard = app.session();
        const headers = { 'x-install-setup-token': SETUP_TOKEN };
        const post = (path, body = {}) => wizard.call('POST', `/install/${path}`, body, headers);

        assert.equal((await post('start')).status, 200);
        const again = await post('start');
        assert.deepEqual([again.status, again.body.locked], [409, true]);
        assert.equal((await post('start', { take_over: true })).status, 200);
        const check = await post('check-db');
        assert.equal(check.status, 200, JSON.stringify(check.body));
        assert.ok(check.body.environment.some((item) => item.id === 'schema' && item.ok));
        const account = await post('bootstrap-admin', { username: 'x.admin', displayName: 'X', email: 'x@example.test', password: 'Password-123' });
        assert.equal(account.status, 422);
        assert.ok(!account.body.error.startsWith('install.'), account.body.error);
        assert.equal((await post('execute', { activate_c3: true })).status, 200);
        assert.equal((await admin.call('GET', '/capabilities/service-map')).status, 200);
    });

    test('C3 can be turned on after the installation', async () => {
        await app.query("UPDATE platform.module_registry SET enabled = FALSE, ui_visible = FALSE, api_enabled = FALSE WHERE module_code = 'C3_TAXONOMY'");
        assert.equal((await editor.call('POST', '/install/enable-c3', {})).status, 403);
        assert.equal((await admin.call('POST', '/install/enable-c3', {})).status, 200);
        const status = await app.session().call('GET', '/install/status');
        assert.ok(status.body.modules.find((item) => item.code === 'C3_TAXONOMY').enabled);
        assert.equal((await admin.call('GET', '/capabilities/service-map')).status, 200);
    });
});
