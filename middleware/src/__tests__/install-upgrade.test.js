'use strict';

jest.mock('../config', () => ({ app: {}, db: {} }));

jest.mock('../utils/logger', () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));

const { SCHEMA_VERSION } = require('../config/schema-version');
const { getInstallableModuleDefinitions } = require('../modules/manifest');
const { checkAndApplyUpgradeIfNeeded } = require('../services/install.service');

/** Answers the reads of the upgrade check and records every write. */
function fakePool({ status, dbSchema, schemaApplied, enabled }) {
    const writes = [];
    const query = jest.fn(async (sql, params = []) => {
        if (/SELECT \* FROM platform\.system_installation/.test(sql)) return { rows: [{ id: 1, install_status: status }] };
        if (/SELECT \* FROM platform\.release_metadata/.test(sql)) return { rows: [{ schema_version: dbSchema }] };
        if (/FROM platform\.schema_migrations/.test(sql)) return { rows: [], rowCount: schemaApplied ? 1 : 0 };
        if (/SELECT \* FROM platform\.module_registry/.test(sql)) {
            return { rows: getInstallableModuleDefinitions().map((d) => ({ module_code: d.code, enabled: enabled.includes(d.code) })) };
        }
        writes.push({ sql, params });
        return { rows: [{ id: 1 }], rowCount: 1 };
    });
    const activated = () => writes.filter((w) => /SET enabled = TRUE/.test(w.sql)).map((w) => w.params[0]);
    const statuses = () => writes.filter((w) => /SET install_status/.test(w.sql)).map((w) => w.params[0]);
    const releases = () => writes.filter((w) => /INSERT INTO platform\.release_metadata/.test(w.sql)).map((w) => w.params[1]);
    return { query, writes, activated, statuses, releases };
}

describe('upgrade on start', () => {
    test('completes when the schema is applied and leaves a declined optional module off', async () => {
        const pool = fakePool({ status: 'READY', dbSchema: '2.2.1', schemaApplied: true, enabled: ['SERVICE_CATALOGUE_CORE'] });
        await checkAndApplyUpgradeIfNeeded(pool);
        expect(pool.activated().sort()).toEqual(['DATABASE_LAYER', 'MANAGEMENT', 'PLATFORM_CORE']);
        expect(pool.releases()).toEqual([SCHEMA_VERSION]);
        expect(pool.statuses()).toEqual([]);
    });

    test('completes an upgrade that an earlier version left waiting', async () => {
        const pool = fakePool({ status: 'UPGRADE_REQUIRED', dbSchema: '2.2.1', schemaApplied: true, enabled: [] });
        await checkAndApplyUpgradeIfNeeded(pool);
        expect(pool.statuses()).toEqual(['READY']);
    });

    test('asks for an upgrade when the schema is not applied', async () => {
        const pool = fakePool({ status: 'READY', dbSchema: '2.2.1', schemaApplied: false, enabled: [] });
        await checkAndApplyUpgradeIfNeeded(pool);
        expect(pool.statuses()).toEqual(['UPGRADE_REQUIRED']);
        expect(pool.releases()).toEqual([]);
    });

    test('does nothing when the version matches', async () => {
        const pool = fakePool({ status: 'READY', dbSchema: SCHEMA_VERSION, schemaApplied: true, enabled: [] });
        await checkAndApplyUpgradeIfNeeded(pool);
        expect(pool.writes).toEqual([]);
    });
});
