'use strict';
/** Runs the real server against a real, freshly initialised PostgreSQL database. */

const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');
const { Client } = require('pg');

const SERVER = path.resolve(__dirname, '../../src/server.js');
const SETUP_TOKEN = 'integration-token';
const ADMIN = { username: 'root.admin', password: 'Integration-1' };

function freePort() {
    return new Promise((resolve) => {
        const probe = net.createServer().listen(0, '127.0.0.1', () => {
            const { port } = probe.address();
            probe.close(() => resolve(port));
        });
    });
}

class Session {
    constructor(baseUrl) {
        this.baseUrl = baseUrl;
        this.cookies = new Map();
    }

    async raw(method, url, { body, headers = {}, text = false } = {}) {
        const target = url.startsWith('http') ? url : `${this.baseUrl}${url}`;
        const response = await fetch(target, {
            method,
            redirect: 'manual',
            headers: {
                ...(body !== undefined && !text ? { 'content-type': 'application/json' } : {}),
                ...(this.cookies.size ? { cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ') } : {}),
                ...headers,
            },
            body: body === undefined ? undefined : text ? body : JSON.stringify(body),
        });
        for (const line of response.headers.getSetCookie()) {
            const [pair] = line.split(';');
            const index = pair.indexOf('=');
            const value = pair.slice(index + 1);
            if (value) this.cookies.set(pair.slice(0, index), value);
            else this.cookies.delete(pair.slice(0, index));
        }
        return response;
    }

    /** Calls /api/v1<url>; returns { status, body }. */
    async call(method, url, body, headers) {
        const response = await this.raw(method, `/api/v1${url}`, { body, headers });
        const content = await response.text();
        let parsed = content;
        try { parsed = JSON.parse(content); } catch { /* not JSON */ }
        return { status: response.status, body: parsed };
    }

    login(username, password, headers) {
        return this.call('POST', '/auth/login', { username, password }, headers);
    }
}

async function startApp(env = {}) {
    const port = await freePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const extra = typeof env === 'function' ? env(baseUrl) : env;
    const child = spawn(process.execPath, [SERVER], {
        env: {
            ...process.env,
            NODE_ENV: 'development',
            PORT: String(port),
            JWT_SECRET: 'kV3n8QwZ5rT1yB7mL0xC4pH9sD2fG6jA',
            INSTALL_SETUP_TOKEN: SETUP_TOKEN,
            LOG_LEVEL: 'error',
            ...extra,
        },
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    for (let attempt = 0; ; attempt += 1) {
        const ready = await fetch(`${baseUrl}/health/live`).then((r) => r.ok, () => false);
        if (ready) break;
        if (attempt > 100 || child.exitCode !== null) throw new Error(`Server did not start:\n${output}`);
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    const db = new Client({
        host: process.env.DB_HOST, port: process.env.DB_PORT, user: process.env.DB_USER,
        password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
    });
    await db.connect();
    return {
        baseUrl,
        session: () => new Session(baseUrl),
        query: async (sql, values) => (await db.query(sql, values)).rows,
        log: () => output,
        async stop() {
            await db.end();
            const exited = new Promise((resolve) => child.once('exit', resolve));
            child.kill('SIGTERM');
            await exited;
        },
    };
}

/** Installs the application with demo data, unless an earlier test file did. */
async function install(app) {
    const wizard = app.session();
    const status = await wizard.call('GET', '/install/status');
    if (status.body.status === 'READY') return;
    const headers = { 'x-install-setup-token': SETUP_TOKEN };
    const steps = [
        ['/install/start', {}],
        ['/install/bootstrap-admin', { ...ADMIN, displayName: 'Root Admin', email: 'root@example.test' }],
        ['/install/execute', { activate_c3: true, seed_demo: true }],
    ];
    for (const [url, body] of steps) {
        const result = await wizard.call('POST', url, body, headers);
        if (result.status !== 200) throw new Error(`${url}: ${result.status} ${JSON.stringify(result.body)}`);
    }
}

async function adminSession(app) {
    const session = app.session();
    const result = await session.login(ADMIN.username, ADMIN.password);
    if (result.status !== 200) throw new Error(`Admin sign-in failed: ${JSON.stringify(result.body)}`);
    return session;
}

module.exports = { startApp, install, adminSession, ADMIN, SETUP_TOKEN };
