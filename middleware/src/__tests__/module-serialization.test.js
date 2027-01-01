'use strict';

const {
    MODULE_CODES,
} = require('../modules/manifest');
const {
    serializeRegisteredModule,
} = require('../modules/module-serialization');

describe('module serialization', () => {
    test('serializes registry row with manifest-owned management metadata', () => {
        const payload = serializeRegisteredModule({
            module_code: MODULE_CODES.MANAGEMENT,
            module_label: 'Management Cockpit',
            is_mandatory: true,
            enabled: true,
            schema_installed: true,
            reference_seed_installed: true,
            ui_visible: true,
            api_enabled: true,
            version: '1.0.0',
            install_order: 4,
        });

        expect(payload).toEqual(expect.objectContaining({
            code: MODULE_CODES.MANAGEMENT,
            mandatory: true,
            is_mandatory: true,
            enabled: true,
            kind: 'domain',
            seed_installed: true,
            manifest_managed: true,
        }));
        expect(payload.optional_integrations).toContain(MODULE_CODES.C3);
        expect(payload.db_slices).toContain('27_impact_analysis');
    });
});
