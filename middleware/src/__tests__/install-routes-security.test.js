'use strict';

const express = require('express');
const request = require('supertest');

const queryMock = jest.fn();

jest.mock('../utils/logger', () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    http: jest.fn(),
}));
jest.mock('../config', () => ({
    app: { env: 'test', port: 4000 },
    rateLimit: { auth: { windowMs: 60000, max: 10 } },
    install: {
        setupToken: 'bootstrap-secret',
    },
    jwt: {
        secret: 'test-secret',
        expiryMinutes: 60,
        refreshDays: 7,
        issuer: 'service-catalogue',
        audience: 'service-catalogue-ui',
    },
    auth: {
        sso: {
            enabled: false,
            header: 'x-remote-user',
            displayNameHeader: 'x-remote-name',
            emailHeader: 'x-remote-email',
            givenNameHeader: 'x-remote-given-name',
            surnameHeader: 'x-remote-surname',
            departmentHeader: 'x-remote-department',
        },
    },
}));
jest.mock('../middleware/module-gates', () => ({
    invalidateModuleStatus: jest.fn(),
    requireModuleApiEnabled: jest.fn(() => (req, res, next) => next()),
}));
const mockRequireAuth = jest.fn((req, res, next) => {
    req.user = {
        id: 42,
        username: 'viewer',
        role: 'viewer',
    };
    next();
});
const mockCanAdmin = jest.fn((req, res, _next) => res.status(403).json({ error: 'Forbidden' }));
jest.mock('../middleware/auth', () => ({
    requireAuth: (...args) => mockRequireAuth(...args),
}));
jest.mock('../middleware/rbac', () => ({
    canAdmin: (...args) => mockCanAdmin(...args),
}));
jest.mock('../db/pool', () => ({
    getPlatformPool: jest.fn(),
    getPool: jest.fn(),
}));
jest.mock('../services/install.service', () => ({
    getInstallRow: jest.fn(),
    detectInstallMode: jest.fn(),
    acquireLock: jest.fn(),
    bootstrapAdmin: jest.fn(),
    hasActiveAdminAccount: jest.fn(),
    executeInstall: jest.fn(),
    checkConnectivity: jest.fn(),
    checkEnvironment: jest.fn().mockResolvedValue([]),
    enableC3Module: jest.fn(),
    getInstallSummary: jest.fn(),
    getModules: jest.fn(),
    serializeModule: jest.fn((row) => row),
    releaseLock: jest.fn(),
    transitionTo: jest.fn(),
}));
jest.mock('../utils/platform-config', () => ({
    getConfigValues: jest.fn(),
    upsertConfigValue: jest.fn(),
    invalidateConfigValues: jest.fn(),
}));

function buildApp() {
    const router = require('../routes/install');
    const app = express();
    app.use(express.json());
    app.use('/api/v1/install', router);
    return app;
}

describe('install route security', () => {
    const validHeaders = { 'x-install-setup-token': 'bootstrap-secret' };
    const preReadyInstallRow = {
        id: 1,
        install_status: 'NOT_INSTALLED',
        lock_token: null,
        install_lock: false,
        locked_by: null,
    };

    function expectNoPrivilegedInstallSideEffects() {
        const installSvc = require('../services/install.service');
        expect(installSvc.acquireLock).not.toHaveBeenCalled();
        expect(installSvc.bootstrapAdmin).not.toHaveBeenCalled();
        expect(installSvc.executeInstall).not.toHaveBeenCalled();
        expect(installSvc.checkConnectivity).not.toHaveBeenCalled();
        expect(installSvc.transitionTo).not.toHaveBeenCalled();
        expect(installSvc.releaseLock).not.toHaveBeenCalled();
        expect(queryMock).not.toHaveBeenCalled();
    }

    beforeEach(() => {
        jest.resetModules();
        jest.clearAllMocks();
        mockRequireAuth.mockClear();
        mockCanAdmin.mockClear();

        const pool = require('../db/pool');
        pool.getPlatformPool.mockReturnValue({ query: queryMock });
        pool.getPool.mockReturnValue({ query: queryMock });

        const installSvc = require('../services/install.service');
        installSvc.detectInstallMode.mockResolvedValue({ mode: 'fresh', status: 'NOT_INSTALLED', row: null });
        installSvc.getInstallRow.mockResolvedValue(preReadyInstallRow);
        installSvc.acquireLock.mockResolvedValue({ ok: true, token: 'lock-1' });
        installSvc.bootstrapAdmin.mockResolvedValue({ ok: true, userId: 2 });
        installSvc.hasActiveAdminAccount.mockResolvedValue(true);
        installSvc.executeInstall.mockResolvedValue({ ok: true, summary: { status: 'READY' } });
        installSvc.checkConnectivity.mockResolvedValue({
            db_reachable: true,
            db_write_access: true,
            platform_schema: true,
            errors: [],
        });
        installSvc.getInstallSummary.mockResolvedValue({ status: 'READY', modules: [] });
        installSvc.getModules.mockResolvedValue([]);
        installSvc.releaseLock.mockResolvedValue(undefined);
        installSvc.transitionTo.mockResolvedValue(undefined);

        queryMock.mockResolvedValue({ rows: [] });
    });

    test.each([
        ['POST /start', 'post', '/api/v1/install/start', { performed_by: 'attacker' }],
        ['POST /bootstrap-admin', 'post', '/api/v1/install/bootstrap-admin', {
            username: 'attacker',
            displayName: 'Attacker',
            email: 'attacker@example.local',
            password: 'Secret123!',
        }],
        ['POST /reset', 'post', '/api/v1/install/reset', { confirm: true }],
        ['POST /check-db', 'post', '/api/v1/install/check-db', {}],
    ])('%s requires a valid install setup token before READY', async (_label, method, path, body) => {
        const app = buildApp();
        const response = await request(app)[method](path).send(body);

        expect(response.status).toBe(401);
        expectNoPrivilegedInstallSideEffects();
    });

    test('GET /status remains public without a setup token', async () => {
        const app = buildApp();

        const response = await request(app).get('/api/v1/install/status');

        expect(response.status).toBe(200);
        expect(response.body).toEqual(expect.objectContaining({
            status: 'NOT_INSTALLED',
        }));
    });

    test('GET /status returns a localized DB unavailable message', async () => {
        const installSvc = require('../services/install.service');
        installSvc.detectInstallMode.mockRejectedValueOnce(new Error('db down'));

        const app = buildApp();
        const response = await request(app)
            .get('/api/v1/install/status')
            .set('accept-language', 'en-US,en;q=0.9');

        expect(response.status).toBe(200);
        expect(response.body.db_error).toBe('The database is not yet available or has not been initialized.');
    });

    test('POST /start returns a localized admin-required error when READY and user locale wins', async () => {
        const installSvc = require('../services/install.service');
        installSvc.getInstallRow.mockResolvedValue({
            id: 1,
            install_status: 'READY',
            lock_token: null,
            install_lock: false,
            locked_by: null,
        });
        mockRequireAuth.mockImplementationOnce((req, res, next) => {
            req.user = {
                id: 42,
                username: 'viewer',
                role: 'viewer',
                preferred_lang: 'en',
            };
            next();
        });

        const app = buildApp();
        const response = await request(app)
            .post('/api/v1/install/start')
            .set('cookie', 'sc_locale=cs')
            .set('accept-language', 'cs-CZ,cs;q=0.9')
            .send({ performed_by: 'installer' });

        expect(response.status).toBe(403);
        expect(response.body.error).toBe('Administrator privileges required.');
    });

    test('POST /execute requires a valid install setup token on a fresh install', async () => {
        const app = buildApp();

        const response = await request(app)
            .post('/api/v1/install/execute')
            .send({
                activate_c3: false,
                seed_demo: false,
                performed_by: 'installer',
            });

        expect(response.status).toBe(401);
        expectNoPrivilegedInstallSideEffects();
    });

    test('POST /execute takes the lock itself after a restart during the wizard', async () => {
        const installSvc = require('../services/install.service');
        const app = buildApp();
        const execute = () => request(app).post('/api/v1/install/execute').set(validHeaders).send({ activate_c3: false });

        installSvc.acquireLock.mockResolvedValueOnce({ ok: false, reasonKey: 'install.errors.locked', reasonParams: { lockedBy: 'other' } });
        const refused = await execute();
        expect(refused.status).toBe(409);
        expect(refused.body.locked).toBe(true);
        expect(installSvc.executeInstall).not.toHaveBeenCalled();

        expect((await execute()).status).toBe(200);
    });

    test('POST /start continues an interrupted installation only when asked to', async () => {
        const installSvc = require('../services/install.service');
        const app = buildApp();
        await request(app).post('/api/v1/install/start').set(validHeaders).send({});
        expect(installSvc.acquireLock).toHaveBeenLastCalledWith(expect.anything(), 'installer', { takeOver: false });
        await request(app).post('/api/v1/install/start').set(validHeaders).send({ take_over: true });
        expect(installSvc.acquireLock).toHaveBeenLastCalledWith(expect.anything(), 'installer', { takeOver: true });
    });

    test('POST /check-db blocks on an outdated schema and only warns about the rest', async () => {
        const installSvc = require('../services/install.service');
        const app = buildApp();
        const check = async (environment) => {
            installSvc.checkEnvironment.mockResolvedValueOnce(environment);
            return request(app).post('/api/v1/install/check-db').set(validHeaders).send({});
        };
        const warned = await check([{ id: 'https', ok: false, severity: 'warning' }]);
        expect([warned.status, warned.body.ok]).toEqual([200, true]);
        const blocked = await check([{ id: 'schema', ok: false, severity: 'error' }]);
        expect([blocked.status, blocked.body.ok]).toEqual([503, false]);
    });

    test('POST /execute propagates request locale during the fresh install flow', async () => {
        const app = buildApp();

        await request(app)
            .post('/api/v1/install/start')
            .set(validHeaders)
            .set('cookie', 'sc_locale=en')
            .send({ performed_by: 'installer' });

        const response = await request(app)
            .post('/api/v1/install/execute')
            .set(validHeaders)
            .set('cookie', 'sc_locale=en')
            .set('accept-language', 'cs-CZ,cs;q=0.9')
            .send({
                activate_c3: false,
                seed_demo: true,
                performed_by: 'installer',
            });

        const installSvc = require('../services/install.service');

        expect(response.status).toBe(200);
        expect(installSvc.executeInstall).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                seedDemoData: true,
                locale: 'en',
            }),
            'lock-1',
            'installer',
        );
    });

    test('POST /execute rejects install completion before the first admin exists', async () => {
        const app = buildApp();
        await request(app)
            .post('/api/v1/install/start')
            .set(validHeaders)
            .send({ performed_by: 'installer' });
        const installSvc = require('../services/install.service');
        installSvc.hasActiveAdminAccount.mockResolvedValue(false);

        const response = await request(app)
            .post('/api/v1/install/execute')
            .set(validHeaders)
            .send({
                activate_c3: false,
                seed_demo: false,
                performed_by: 'installer',
            });

        expect(response.status).toBe(422);
        expect(response.body.error).toMatch(/administrátorský účet/i);
        expect(installSvc.executeInstall).not.toHaveBeenCalled();
    });

    test('POST /start accepts a valid install setup token before READY', async () => {
        const app = buildApp();

        const response = await request(app)
            .post('/api/v1/install/start')
            .set(validHeaders)
            .send({ performed_by: 'installer' });

        expect(response.status).toBe(200);
        expect(response.body.ok).toBe(true);
    });

    test('POST /bootstrap-admin can update the in-progress bootstrap admin account', async () => {
        const installSvc = require('../services/install.service');
        installSvc.bootstrapAdmin.mockResolvedValueOnce({
            ok: true,
            userId: 2,
            username: 'admin',
            mode: 'updated',
        });
        const app = buildApp();

        const response = await request(app)
            .post('/api/v1/install/bootstrap-admin')
            .set(validHeaders)
            .send({
                username: 'Admin',
                displayName: 'Admin User',
                email: 'admin@example.com',
                password: 'Admin123!',
                mustChangePassword: false,
            });

        expect(response.status).toBe(200);
        expect(response.body).toEqual(expect.objectContaining({
            ok: true,
            user_id: 2,
            username: 'admin',
            mode: 'updated',
        }));
        expect(installSvc.bootstrapAdmin).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                username: 'Admin',
                displayName: 'Admin User',
                email: 'admin@example.com',
                password: 'Admin123!',
                mustChangePassword: false,
            }),
            'Admin',
        );
        expect(queryMock).not.toHaveBeenCalled();
    });

    test.each([
        ['POST /start', '/api/v1/install/start', { performed_by: 'installer' }, 'acquireLock'],
        ['POST /check-db', '/api/v1/install/check-db', {}, 'checkConnectivity'],
        ['POST /bootstrap-admin', '/api/v1/install/bootstrap-admin', {
            username: 'admin',
            displayName: 'Admin',
            email: 'admin@example.com',
            password: 'Admin123!',
        }, 'bootstrapAdmin'],
        ['POST /enable-c3', '/api/v1/install/enable-c3', {}, 'enableC3Module'],
        ['POST /execute', '/api/v1/install/execute', { activate_c3: false, seed_demo: false, performed_by: 'installer' }, 'executeInstall'],
        ['POST /reset', '/api/v1/install/reset', { confirm: true }, 'queryMock'],
    ])('%s rejects setup-token-only access when READY', async (_label, path, body, sideEffect) => {
        const installSvc = require('../services/install.service');
        installSvc.getInstallRow.mockResolvedValue({
            id: 1,
            install_status: 'READY',
            lock_token: null,
            install_lock: false,
            locked_by: null,
        });

        const app = buildApp();
        const response = await request(app)
            .post(path)
            .set(validHeaders)
            .send(body);

        expect(response.status).toBe(403);
        expect(mockRequireAuth).toHaveBeenCalled();
        if (sideEffect === 'queryMock') {
            expect(queryMock).not.toHaveBeenCalled();
        } else {
            expect(installSvc[sideEffect]).not.toHaveBeenCalled();
        }
    });

    test('POST /check-db accepts a valid install setup token before READY', async () => {
        const app = buildApp();

        const response = await request(app)
            .post('/api/v1/install/check-db')
            .set(validHeaders)
            .send({});

        expect(response.status).toBe(200);
        expect(response.body.ok).toBe(true);
    });

    test('POST /check-db returns a localized setup-token error when missing token', async () => {
        const app = buildApp();

        const response = await request(app)
            .post('/api/v1/install/check-db')
            .set('accept-language', 'en-US,en;q=0.9')
            .send({});

        expect(response.status).toBe(401);
        expect(response.body.error).toBe('The setup token is missing or invalid. Set INSTALL_SETUP_TOKEN and enter the same value in the installer.');
    });
});
