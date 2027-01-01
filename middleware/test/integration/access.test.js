'use strict';

const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { startApp, install, adminSession } = require('./harness');

const SRC = path.resolve(__dirname, '../../src');
const SERVICE = 'IT-SECRET-1';
let app;
let admin;

before(async () => {
    app = await startApp({ AUTH_RATE_LIMIT_IP_MAX: '1000', MCP_ENABLED: 'true' });
    await install(app);
    admin = await adminSession(app);
});
after(() => app?.stop());

const ok = (result, status = 200) => {
    assert.equal(result.status, status, JSON.stringify(result.body));
    return result.body;
};
const grant = (scope, permission, resources) => resources.map((resource) => ({ scope, permission, resource }));

/** User in a new group with the given permissions. */
async function member(username, role, permissions) {
    ok(await admin.call('POST', '/admin/users', { username, role, email: `${username}@example.test`, password: 'Password-123' }), 201);
    const group = ok(await admin.call('POST', '/admin/groups', { group_code: `G_${username}`.replace(/\W/g, '_'), group_name: username }), 201);
    ok(await admin.call('PUT', `/admin/groups/${group.id}/permissions`, { permissions }));
    ok(await admin.call('POST', `/admin/groups/${group.id}/members`, { user_sub: `${username}@example.test` }), 201);
    const session = app.session();
    ok(await session.login(username, 'Password-123'));
    return Object.assign(session, { groupId: group.id });
}

/** Path of every GET route, read from the sources so that new routes are included. */
function getRoutes() {
    const prefixes = {
        'modules/core/search.routes.js': '/search', 'routes/capability-links.js': '/taxonomy/c3/:uuid/links', 'routes/exports.js': '/export', 'routes/groups.js': '/admin',
    };
    const skip = new Set(['routes/install.js', 'routes/auth.js', 'routes/mcp.js']);
    const files = fs.readdirSync(SRC, { recursive: true }).filter((file) => file.endsWith('.js') && !file.includes('__tests__'));
    return files.flatMap((file) => {
        if (skip.has(file)) return [];
        const source = fs.readFileSync(path.join(SRC, file), 'utf8');
        const routes = [...source.matchAll(/router\.get\(\s*(\[[^\]]+\]|'[^']+')/g)];
        const prefix = prefixes[file] ?? `/${file.match(/^routes\/([\w-]+)/)?.[1]}`;
        return routes.flatMap(([, paths]) => [...paths.matchAll(/'([^']+)'/g)].map(([, route]) => `${prefix}${route === '/' ? '' : route}`));
    });
}

describe('group permissions', () => {
    let servicePk;
    before(async () => {
        ok(await admin.call('POST', '/services', { service_id: SERVICE, title: 'Plain title', service_type: 'CF', summary: 'Visible summary' }), 201);
        ok(await admin.call('PUT', `/services/${SERVICE}/roles`, { roleCode: 'service_owner', displayName: 'LEAK owner', email: 'leak@example.test' }));
        await app.query(`
            UPDATE data.service_catalog SET
                description = 'LEAK description', service_features = 'LEAK features', scope_text = 'LEAK scope', exclusions = 'LEAK exclusions',
                operational_notes_raw = 'LEAK operations', notes_json = '"LEAK notes"', ordering_note = 'LEAK ordering', rate_note = 'LEAK rate',
                unit_of_measure = 'LEAK unit', charging_basis = 'LEAK basis', retired_note = 'LEAK retired', budget_activity_code = 'LEAK budget',
                service_url = 'https://leak.example', target_audience_summary = 'LEAK audience', request_channel_url = 'https://leak.example/r',
                fulfillment_lead_time_text = 'LEAK lead time', created_by = 'LEAK creator', updated_by = 'LEAK editor'
            WHERE service_id = $1`, [SERVICE]);
        ok(await admin.call('POST', '/governance/decisions', { service_id: SERVICE, decision_type: 'other', decision: 'deferred', rationale: 'LEAK rationale' }), 201);
        ok(await admin.call('POST', '/governance/reviews', { service_id: SERVICE, review_type: 'publish_readiness', assigned_to: 'LEAK reviewer', due_at: '2026-01-01' }), 201);
        ok(await admin.call('POST', '/relations', { from_service_id: SERVICE, to_service_id: 'DEMO-PIS-001', relation_type: 'depends_on', relation_note: 'LEAK relation' }), 201);
        servicePk = (await app.query('SELECT id FROM data.service_catalog WHERE service_id = $1', [SERVICE]))[0].id;
    });

    test('hidden columns do not appear in any endpoint', async () => {
        const viewer = await member('it.view', 'viewer', grant('service_catalogue', 'view_column', ['short_description', 'service_type_code']));
        const routes = getRoutes();
        assert.ok(routes.length > 90, `found ${routes.length} routes`);
        const urls = routes.flatMap((route) => {
            if (!route.includes(':')) return [route, `${route}?limit=200`, `${route}?q=LEAK`, `${route}?search=LEAK`];
            return [SERVICE, servicePk, 'DEMO-PIS-001', '1'].map((value) => route.replace(/:\w+/g, value));
        });
        const leaks = [];
        const failures = [];
        let adminSees = 0;
        for (const url of new Set(urls)) {
            const visible = await viewer.call('GET', url);
            // The query is echoed by some endpoints.
            const text = JSON.stringify(visible.body).replace(/"(query|q|search)":"LEAK"/g, '');
            if (/LEAK|leak[.@]/.test(text)) leaks.push(`${url}: ${text.match(/.{60}(LEAK|leak[.@]).{20}/)?.[0] ?? ''}`);
            if (visible.status >= 500) failures.push(`${url}: ${visible.status}`);
            if (/LEAK [a-z]/.test(JSON.stringify((await admin.call('GET', url)).body))) adminSees += 1;
        }
        assert.deepEqual(leaks, []);
        assert.deepEqual(failures, []);
        assert.ok(adminSees > 15, `only ${adminSees} responses contain the planted values for an administrator`);
    });

    test('allowed columns stay visible and hidden ones cannot be filtered or searched', async () => {
        const viewer = await member('it.view2', 'viewer', grant('service_catalogue', 'view_column', ['short_description']));
        const detail = ok(await viewer.call('GET', `/services/${SERVICE}`));
        assert.equal(detail.title, 'Plain title');
        assert.equal(detail.summary, 'Visible summary');
        assert.equal(detail.detailed_description, null);
        assert.equal((await viewer.call('GET', '/services?owner=LEAK')).status, 403);
        assert.equal(ok(await viewer.call('GET', '/services?search=LEAK')).total, 0);
        assert.ok(ok(await viewer.call('GET', '/services?search=Plain')).total >= 1);
        assert.equal((await viewer.call('GET', '/services?reviewDue=overdue')).status, 403);
        assert.equal((await viewer.call('GET', '/services?sort=completeness_score')).status, 403);
        const exporter = await member('it.csv', 'editor', grant('service_catalogue', 'view_column', ['short_description']));
        const csv = await exporter.raw('GET', '/api/v1/services/export/csv').then((r) => r.text());
        assert.ok(csv.includes('Plain title') && !csv.includes('LEAK'));
        assert.equal((await viewer.call('GET', '/export/services.xlsx')).status, 403);
        const me = ok(await viewer.call('GET', '/auth/me'));
        assert.deepEqual(me.access.view.service_catalogue, ['short_description']);
    });

    test('an editor changes only the listed columns', async () => {
        const editor = await member('it.edit', 'editor', grant('service_catalogue', 'edit_column', ['short_description']));
        const current = ok(await editor.call('GET', `/services/${SERVICE}`));
        // The form sends every field; unchanged values are not a violation.
        ok(await editor.call('PUT', `/services/${SERVICE}`, {
            title: current.title, summary: 'Changed', exclusions: current.exclusions, expected_updated_at: current.updated_at,
        }));
        const denied = await editor.call('PUT', `/services/${SERVICE}`, { exclusions: 'Mine', expected_updated_at: ok(await editor.call('GET', `/services/${SERVICE}`)).updated_at });
        assert.equal(denied.status, 403);
        assert.deepEqual(denied.body.fields, ['exclusions']);
        assert.equal((await editor.call('PUT', `/services/${SERVICE}/roles`, { roleCode: 'service_owner', displayName: 'Me' })).status, 403);
        assert.equal((await editor.call('POST', '/relations', { from_service_id: SERVICE, to_service_id: 'DEMO-PIS-001', relation_type: 'related_to' })).status, 403);
        assert.equal((await editor.call('POST', '/import/services', { services: [] })).status, 403);
        const row = (await app.query('SELECT short_description, exclusions FROM data.service_catalog WHERE service_id = $1', [SERVICE]))[0];
        assert.deepEqual(row, { short_description: 'Changed', exclusions: 'LEAK exclusions' });
    });

    test('a form with blank hidden fields does not erase them', async () => {
        const editor = await member('it.blank', 'editor', [
            ...grant('service_catalogue', 'view_column', ['short_description']),
            ...grant('service_catalogue', 'edit_column', ['short_description']),
        ]);
        ok(await editor.call('PUT', `/services/${SERVICE}`, { summary: 'Again', exclusions: '', detailed_description: null }));
        const row = (await app.query('SELECT short_description, exclusions, description FROM data.service_catalog WHERE service_id = $1', [SERVICE]))[0];
        assert.deepEqual(row, { short_description: 'Again', exclusions: 'LEAK exclusions', description: 'LEAK description' });
    });

    test('reference data: an editor needs the group, a viewer never gets it', async () => {
        const item = { code: 'IT_LINE', name: 'IT line' };
        const permission = grant('service_catalogue', 'edit_ref', ['ref_ServiceLine']);
        const editor = await member('it.ref', 'editor', permission);
        const viewer = await member('it.refview', 'viewer', permission);
        const create = (session, table) => session.call('POST', `/ref/${table}`, item);
        assert.notEqual((await create(editor, 'ref_ServiceLine')).status, 403);
        assert.equal((await create(editor, 'ref_ServiceStatus')).status, 403);
        assert.equal((await create(viewer, 'ref_ServiceLine')).status, 403);
    });

    test('a change applies at once; an inactive group and administrators are not restricted', async () => {
        const viewer = await member('it.live', 'viewer', grant('service_catalogue', 'view_column', ['short_description']));
        ok(await admin.call('PUT', `/admin/groups/${viewer.groupId}/permissions`, { permissions: grant('service_catalogue', 'view_column', ['exclusions']) }));
        assert.equal(ok(await viewer.call('GET', `/services/${SERVICE}`)).exclusions, 'LEAK exclusions');
        await app.query('UPDATE platform.app_group SET is_active = FALSE WHERE id = $1', [viewer.groupId]);
        assert.equal(ok(await viewer.call('GET', `/services/${SERVICE}`)).detailed_description, 'LEAK description');
        ok(await admin.call('POST', `/admin/groups/${viewer.groupId}/members`, { user_sub: 'root.admin' }), 201);
        assert.equal(ok(await admin.call('GET', `/services/${SERVICE}`)).detailed_description, 'LEAK description');
        assert.equal((await admin.call('POST', `/admin/groups/${viewer.groupId}/members`, { user_sub: 'nobody' })).status, 404);
    });

    test('the work queue lists what waits, and only own services with mine=true', async () => {
        const all = ok(await admin.call('GET', '/dashboard/work-queue?limit=200'));
        assert.equal(all.counts.total, all.counts.publishable + all.counts.blocked);
        assert.ok(all.items.some((item) => item.kind === 'blocker' && item.service_id === SERVICE));
        assert.ok(all.items.some((item) => item.reason === 'governance_review_overdue' && item.service_id === SERVICE));
        assert.deepEqual(ok(await admin.call('GET', '/dashboard/work-queue?mine=true')).items, []);
        ok(await admin.call('POST', '/governance/reviews', { service_id: SERVICE, review_type: 'publish_readiness', assigned_to: 'root.admin', due_at: '2026-01-02' }), 201);
        assert.equal(ok(await admin.call('GET', '/dashboard/work-queue?mine=true')).items.length, 1);
    });

    test('only an administrator approves a publication exception', async () => {
        ok(await admin.call('POST', '/admin/users', { username: 'it.exception', role: 'editor', password: 'Password-123' }), 201);
        const editor = app.session();
        await editor.login('it.exception', 'Password-123');
        const body = { rule_key: 'service_has_owner', reason: 'Owner is being appointed' };
        assert.equal((await editor.call('POST', `/readiness/services/${SERVICE}/exceptions`, body)).status, 403);
        assert.ok((await admin.call('POST', `/readiness/services/${SERVICE}/exceptions`, body)).status < 300);
        assert.equal((await editor.call('DELETE', `/readiness/services/${SERVICE}/exceptions/service_has_owner`)).status, 403);
    });
});

describe('MCP', () => {
    let id = 0;
    async function rpc(token, method, params, headers = {}) {
        id += 1;
        const response = await fetch(`${app.baseUrl}/api/v1/mcp`, {
            method: 'POST',
            headers: {
                'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': '2025-06-18',
                ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers,
            },
            body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
        });
        return { status: response.status, body: await response.json() };
    }
    async function callTool(token, name, args = {}) {
        const { body } = await rpc(token, 'tools/call', { name, arguments: args });
        const text = body.result?.content?.[0]?.text ?? JSON.stringify(body.error);
        let data = text;
        try { data = JSON.parse(text); } catch { /* error text */ }
        return { isError: Boolean(body.result?.isError ?? body.error), data, text };
    }
    const newToken = async (session, options = {}) => ok(await session.call('POST', '/mcp/tokens', { name: 'test', days: 1, ...options }), 201);

    test('needs a valid token and is not accepted elsewhere', async () => {
        assert.equal((await rpc(null, 'tools/list')).status, 401);
        assert.equal((await rpc('s3c_mcp_wrong', 'tools/list')).status, 401);
        const { token, item } = await newToken(admin);
        const bearer = { authorization: `Bearer ${token}` };
        assert.equal((await app.session().call('GET', '/services', undefined, bearer)).status, 401);
        assert.equal((await rpc(token, 'tools/list')).status, 200);
        assert.equal((await admin.call('GET', '/mcp')).status, 405);
        const stored = await app.query('SELECT token_hash FROM platform.access_token WHERE id = $1', [item.id]);
        assert.ok(!stored[0].token_hash.includes(token));
        ok(await admin.call('DELETE', `/mcp/tokens/${item.id}`));
        assert.equal((await rpc(token, 'tools/list')).status, 401);
    });

    test('the official client connects and every read tool works', async () => {
        const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
        const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');
        const { token } = await newToken(admin);
        const client = new Client({ name: 'it', version: '1' });
        await client.connect(new StreamableHTTPClientTransport(new URL(`${app.baseUrl}/api/v1/mcp`), { requestInit: { headers: { authorization: `Bearer ${token}` } } }));
        const { tools } = await client.listTools();
        assert.ok(tools.length >= 10);
        assert.ok(tools.every((tool) => tool.annotations.readOnlyHint), 'a read-only token gets no write tools');
        const samples = { query: 'demo', service_id: 'DEMO-PIS-001' };
        for (const tool of tools) {
            const args = Object.fromEntries((tool.inputSchema.required ?? []).filter((key) => samples[key]).map((key) => [key, samples[key]]));
            const result = await client.callTool({ name: tool.name, arguments: args });
            assert.ok(!result.isError, `${tool.name}: ${result.content[0].text}`);
            assert.ok(result.content[0].text.length > 10 && result.content[0].text.length < 60000, `${tool.name}: ${result.content[0].text.length}`);
        }
        await client.close();
    });

    test('write tools follow validation, conflicts, the publish gate and the audit log', async () => {
        const { token } = await newToken(admin, { can_write: true });
        const created = await callTool(token, 'create_service', { service_id: 'IT-MCP-1', title: 'From MCP', service_type: 'CF' });
        assert.ok(!created.isError, created.text);
        const service = (await callTool(token, 'get_service', { service_id: 'IT-MCP-1' })).data;
        const publish = await callTool(token, 'update_service', { service_id: 'IT-MCP-1', expected_updated_at: service.updated_at, stage: 'active' });
        assert.ok(publish.isError && /Blockers/.test(publish.text), publish.text);
        const change = await callTool(token, 'update_service', { service_id: 'IT-MCP-1', expected_updated_at: service.updated_at, summary: 'New summary' });
        assert.ok(!change.isError, change.text);
        const stale = await callTool(token, 'update_service', { service_id: 'IT-MCP-1', expected_updated_at: service.updated_at, summary: 'Lost' });
        assert.match(stale.text, /HTTP 412/);
        for (const [name, args] of [
            ['set_service_owner', { service_id: 'IT-MCP-1', name: 'Jana Nova', email: 'jana@example.test' }],
            ['add_relation', { from_service_id: 'IT-MCP-1', to_service_id: 'DEMO-PIS-001' }],
            ['create_review', { service_id: 'IT-MCP-1', review_type: 'publish_readiness', due_at: '2030-01-31' }],
            ['record_decision', { service_id: 'IT-MCP-1', decision_type: 'other', decision: 'deferred', rationale: 'Waiting for the owner' }],
        ]) {
            const result = await callTool(token, name, args);
            assert.ok(!result.isError, `${name}: ${result.text}`);
        }
        const origins = await app.query("SELECT DISTINCT user_agent FROM platform.audit_log WHERE record_label LIKE 'IT-MCP-1%'");
        assert.ok(origins.length === 1 && /^mcp\/\d+$/.test(origins[0].user_agent), JSON.stringify(origins));
        const audit = await app.query("SELECT count(*)::int AS n FROM platform.audit_log WHERE record_label = 'IT-MCP-1' AND performed_by = 'root.admin'");
        assert.ok(audit[0].n >= 2, JSON.stringify(audit));
    });

    test('a tool sees and does only what its user may', async () => {
        const viewer = await member('it.mcpview', 'viewer', grant('service_catalogue', 'view_column', ['short_description']));
        assert.equal((await viewer.call('POST', '/mcp/tokens', { name: 'w', can_write: true })).status, 403);
        const { token } = await newToken(viewer);
        const detail = await callTool(token, 'get_service', { service_id: SERVICE });
        assert.ok(!detail.isError && !detail.text.includes('LEAK'), detail.text);
        assert.ok((await callTool(token, 'create_service', { service_id: 'X-1', title: 'xx', service_type: 'CF' })).isError);
        assert.match((await callTool(token, 'get_service_impact', { service_id: SERVICE })).text, /HTTP 403/);

        const editor = await member('it.mcpdemote', 'editor', []);
        const write = await newToken(editor, { can_write: true });
        const [{ id: userId }] = await app.query("SELECT id FROM platform.users WHERE username = 'it.mcpdemote'");
        ok(await admin.call('PUT', `/admin/users/${userId}`, { role: 'viewer' }));
        const list = await rpc(write.token, 'tools/list');
        assert.ok(list.status === 401 || list.body.result.tools.every((tool) => tool.annotations.readOnlyHint));
        ok(await admin.call('PUT', `/admin/users/${userId}`, { is_active: false }));
        assert.equal((await rpc(write.token, 'tools/list')).status, 401);
    });

    test('tokens end with a password change, by an administrator and without a directory sign-in', async () => {
        const user = await member('it.mcptokens', 'editor', []);
        const first = await newToken(user);
        assert.equal((await rpc(first.token, 'tools/list')).status, 200);
        ok(await user.call('POST', '/auth/change-password', { current_password: 'Password-123', new_password: 'Password-456' }));
        assert.equal((await rpc(first.token, 'tools/list')).status, 401);

        const second = await newToken(user);
        assert.equal((await user.call('GET', '/admin/access-tokens')).status, 403);
        assert.equal((await user.call('DELETE', `/admin/access-tokens/${second.item.id}`)).status, 403);
        const listed = ok(await admin.call('GET', '/admin/access-tokens')).items.filter((item) => item.username === 'it.mcptokens');
        assert.deepEqual(listed.map((item) => item.id), [second.item.id]);
        assert.ok(!JSON.stringify(listed).includes('token_hash'));
        ok(await admin.call('DELETE', `/admin/access-tokens/${second.item.id}`));
        assert.equal((await rpc(second.token, 'tools/list')).status, 401);

        const third = await newToken(user);
        await app.query("UPDATE platform.users SET auth_provider = 'ad', last_sso_login_at = CURRENT_TIMESTAMP - INTERVAL '31 days' WHERE username = 'it.mcptokens'");
        assert.equal((await rpc(third.token, 'tools/list')).status, 401);
        await app.query("UPDATE platform.users SET last_sso_login_at = CURRENT_TIMESTAMP WHERE username = 'it.mcptokens'");
        assert.equal((await rpc(third.token, 'tools/list')).status, 200);
    });

    test('a client cannot claim the MCP origin', async () => {
        ok(await admin.call('PATCH', '/auth/me', { display_name: 'Origin test' }, { 'user-agent': 'mcp/1' }));
        const [row] = await app.query("SELECT user_agent FROM platform.audit_log WHERE table_name = 'Users' AND performed_by = 'root.admin' ORDER BY id DESC LIMIT 1");
        assert.equal(row.user_agent, 'client mcp/1');
    });
});
