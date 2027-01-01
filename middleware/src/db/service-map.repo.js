'use strict';
/**
 * Service ↔ capability map: one read of the whole picture and one atomic write of
 * the changes prepared in the map. A service has at most one main (primary)
 * capability; every other mapping is supporting.
 */

const { getPool, withTransaction } = require('./pool');
const { types: RELATION_TYPES } = require('../../../shared/service-catalogue/relationTypes.json');

// A mandatory relation of these types makes the first service stop with the second one.
const DEPENDENCY_CODES = RELATION_TYPES
    .filter((type) => type.category === 'dependency' || type.code === 'provided_by')
    .map((type) => type.code);

const ROLE_SQL = "CASE WHEN BOOL_OR(m.is_primary) THEN 'primary' ELSE 'supporting' END";
// Types that the coverage views count as a main capability even without is_primary.
const MAIN_TYPES = new Set(['primary', 'fully_fulfills']);

async function getServiceMap(db = getPool()) {
    const [capabilities, services, mappings, dependencies] = await Promise.all([
        db.query(`
            SELECT c.uuid, c.external_id AS code, c.title, parent.title AS group_title,
                   (cc.completeness_status = 'complete') AS is_complete
            FROM data.c3_taxonomy c
            LEFT JOIN data.c3_taxonomy parent ON parent.uuid = c.parent_uuid
            LEFT JOIN data.v_c3capabilitycompleteness cc ON cc.uuid = c.uuid
            WHERE c.item_type = 'CP'
              AND (c.level_num = 3 OR EXISTS (SELECT 1 FROM data.service_c3_mapping m WHERE m.c3_uuid = c.uuid))
            ORDER BY c.title, c.uuid
        `),
        db.query(`
            SELECT service_id, title, lifecycle_stage_code
            FROM data.service_catalog
            WHERE is_deleted = FALSE AND is_stub = FALSE
            ORDER BY title, service_id
        `),
        db.query(`
            SELECT sc.service_id, m.c3_uuid, ${ROLE_SQL} AS mapping_role
            FROM data.service_c3_mapping m
            JOIN data.service_catalog sc ON sc.id = m.service_id AND sc.is_deleted = FALSE AND sc.is_stub = FALSE
            JOIN data.c3_taxonomy c ON c.uuid = m.c3_uuid AND c.item_type = 'CP'
            GROUP BY sc.service_id, m.c3_uuid
        `),
        db.query(`
            SELECT DISTINCT f.service_id AS from_service_id, t.service_id AS to_service_id
            FROM data.service_relation r
            JOIN data.service_catalog f ON f.id = r.from_service_id AND f.is_deleted = FALSE AND f.is_stub = FALSE
            JOIN data.service_catalog t ON t.id = r.to_service_id AND t.is_deleted = FALSE AND t.is_stub = FALSE
            WHERE r.is_deleted = FALSE AND r.is_mandatory = TRUE AND r.relation_type_code = ANY($1::varchar[])
        `, [DEPENDENCY_CODES]),
    ]);
    return {
        capabilities: capabilities.rows,
        services: services.rows,
        mappings: mappings.rows,
        dependencies: dependencies.rows,
    };
}

/** Problem of the whole request; `code` is translated by the route. */
class ServiceMapError extends Error {
    constructor(status, code, params = {}) {
        super(code);
        this.status = status;
        this.code = code;
        this.params = params;
    }
}

const roleOf = (rows) => {
    if (rows.length === 0) return null;
    return rows.some((row) => row.is_primary) ? 'primary' : 'supporting';
};

/**
 * Applies changes { service_id, c3_uuid, from, to } (roles: 'primary', 'supporting' or
 * null) in one transaction. `from` is the role the user saw; a different current role
 * means that somebody else edited the mapping. `log(entry)` records each change.
 */
async function applyServiceMapChanges(changes, log) {
    await withTransaction(async () => {
        const client = getPool();
        const serviceIds = [...new Set(changes.map((change) => change.service_id))];
        const capabilityIds = [...new Set(changes.map((change) => change.c3_uuid))];
        const services = new Map((await client.query(`
            SELECT id, service_id, title, lifecycle_stage_code
            FROM data.service_catalog
            WHERE service_id = ANY($1::varchar[]) AND is_deleted = FALSE AND is_stub = FALSE
            ORDER BY id
            FOR UPDATE
        `, [serviceIds])).rows.map((row) => [row.service_id, row]));
        const capabilities = new Map((await client.query(`
            SELECT c.uuid, c.title, (cc.completeness_status = 'complete') AS is_complete
            FROM data.c3_taxonomy c
            LEFT JOIN data.v_c3capabilitycompleteness cc ON cc.uuid = c.uuid
            WHERE c.uuid = ANY($1::varchar[]) AND c.item_type = 'CP'
        `, [capabilityIds])).rows.map((row) => [row.uuid, row]));
        if (services.size !== serviceIds.length || capabilities.size !== capabilityIds.length) {
            throw new ServiceMapError(409, 'changed');
        }
        const rows = (await client.query(`
            SELECT * FROM data.service_c3_mapping WHERE service_id = ANY($1::bigint[]) ORDER BY is_primary DESC, id
        `, [[...services.values()].map((service) => service.id)])).rows;
        const rowsOf = (service, uuid) => rows.filter((row) => String(row.service_id) === String(service.id) && (!uuid || row.c3_uuid === uuid));

        for (const service of services.values()) {
            const own = changes.filter((change) => change.service_id === service.service_id);
            if (own.some((change) => roleOf(rowsOf(service, change.c3_uuid)) !== change.from)) throw new ServiceMapError(409, 'changed');

            const before = new Set(rowsOf(service).filter((row) => row.is_primary).map((row) => row.c3_uuid));
            const after = new Set(before);
            for (const change of own) {
                if (change.to === 'primary') after.add(change.c3_uuid);
                else after.delete(change.c3_uuid);
            }
            // A new main capability replaces one outside the map (another C3 entity type).
            const added = [...after].filter((uuid) => !before.has(uuid));
            if (added.length > 1) throw new ServiceMapError(422, 'one_primary', { service: service.title });
            if (added.length === 1) {
                const kept = [...after].filter((uuid) => before.has(uuid));
                const inMap = await client.query("SELECT 1 FROM data.c3_taxonomy WHERE uuid = ANY($1::varchar[]) AND item_type = 'CP'", [kept]);
                if (inMap.rowCount > 0) throw new ServiceMapError(422, 'one_primary', { service: service.title });
            }
            if (service.lifecycle_stage_code === 'active') {
                if (before.size > 0 && after.size === 0) throw new ServiceMapError(409, 'active_needs_primary', { service: service.title });
                const incomplete = added.map((uuid) => capabilities.get(uuid)).find((capability) => !capability.is_complete);
                if (incomplete) throw new ServiceMapError(409, 'incomplete', { service: service.title, capability: incomplete.title });
            }
        }

        const order = { supporting: 1, primary: 2 };
        for (const change of [...changes].sort((a, b) => (order[a.to] ?? 0) - (order[b.to] ?? 0))) {
            const service = services.get(change.service_id);
            const own = rowsOf(service, change.c3_uuid);
            if (change.to === null) {
                await client.query('DELETE FROM data.service_c3_mapping WHERE id = ANY($1::bigint[])', [own.map((row) => row.id)]);
            } else if (own.length === 0) {
                if (change.to === 'primary') await client.query('UPDATE data.service_c3_mapping SET is_primary = FALSE WHERE service_id = $1 AND is_primary', [service.id]);
                await client.query(`
                    INSERT INTO data.service_c3_mapping
                        (service_id, c3_uuid, mapping_type_code, is_primary, c3_level, c3_domain, c3_source, synced_at, sync_status)
                    SELECT $1::bigint, uuid, 'supports', $3::boolean, level_num, 'Capabilities', 'service-map', CURRENT_TIMESTAMP, 'manual'
                    FROM data.c3_taxonomy WHERE uuid = $2
                `, [service.id, change.c3_uuid, change.to === 'primary']);
            } else if (change.to === 'primary') {
                await client.query('UPDATE data.service_c3_mapping SET is_primary = (id = $2) WHERE service_id = $1 AND (is_primary OR id = $2)', [service.id, own[0].id]);
            } else {
                // Without this the coverage views would go on counting it as a main capability.
                const supporting = own.find((row) => !MAIN_TYPES.has(row.mapping_type_code));
                const extra = own.filter((row) => MAIN_TYPES.has(row.mapping_type_code) && (supporting || row !== own[0]));
                await client.query('DELETE FROM data.service_c3_mapping WHERE id = ANY($1::bigint[])', [extra.map((row) => row.id)]);
                const keep = supporting ?? own[0];
                await client.query(`
                    UPDATE data.service_c3_mapping SET is_primary = FALSE, mapping_type_code = $2 WHERE id = $1
                `, [keep.id, supporting ? keep.mapping_type_code : 'supports']);
            }
            await log({ service, change, oldRow: own[0] ?? null });
        }
    });
}

module.exports = { getServiceMap, applyServiceMapChanges, ServiceMapError, DEPENDENCY_CODES };
