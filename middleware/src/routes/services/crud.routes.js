'use strict';

/** Validate, create, update, delete and history of a service. */

const express = require('express');
const repo = require('../../db/services.repo');
const flRepo = require('../../db/flavours.repo');
const relRepo = require('../../db/relations.repo');
const offeringsRepo = require('../../db/offerings.repo');
const { canonicalizeServiceInput } = require('../../db/service-fields');
const audit = require('../../db/audit.repo');
const { canEdit, canAdmin } = require('../../middleware/rbac');
const { validateCreate, validateUpdate } = require('../../services/validation');
const { getServiceReadiness } = require('../../services/readiness');
const { serviceScore } = require('../../services/scoring');
const { getPool, withTransaction } = require('../../db/pool');
const { DEPENDENCY_RELATION_TYPE_CODES } = require('../../../../shared/service-catalogue/relationTypes');
const logger = require('../../utils/logger');
const { accessOf, restrictServicePatch } = require('../../services/access.service');
const { _normalizeBody, _validateLiveReadiness } = require('./shared');

const router = express.Router();

const DENIED_MESSAGE = 'Vaše skupina nemá oprávnění tato pole měnit.';
const LIFECYCLE_INPUTS = ['lifecycle_stage_code', 'lifecycle_state', 'service_status'];

class NotPublishableError extends Error {
    constructor(readiness) {
        super('Službu nelze přepnout do stavu active, dokud nesplňuje publish readiness.');
        this.readiness = readiness;
    }
}

async function assertPublishable(serviceId) {
    const readiness = await getServiceReadiness(serviceId);
    if (!readiness?.is_publishable) throw new NotPublishableError(readiness);
}

/** Sends the publish gate result; other errors go to the error handler. */
function handleWriteError(err, res, next) {
    if (err instanceof NotPublishableError) {
        return res.status(409).json({ error: err.message, readiness: err.readiness });
    }
    return next(err);
}

/** True when the record changed after the client loaded it (`expected_updated_at`). */
function isStale(existing, expectedUpdatedAt) {
    if (!expectedUpdatedAt) return false;
    const expected = new Date(expectedUpdatedAt).getTime();
    return Number.isFinite(expected) && expected !== new Date(existing.updated_at).getTime();
}

// ─── POST /services/validate ──────────────────────────────────────────────────
router.post('/validate', async (req, res, next) => {
    try {
        const body     = _normalizeBody(req.body);
        const isCreate = body._mode !== 'update';
        const errors   = isCreate ? validateCreate(body) : validateUpdate(body);
        const score    = serviceScore(body);
        res.json({ valid: errors.length === 0, errors, score });
    } catch (err) { next(err); }
});

// ─── POST /services ───────────────────────────────────────────────────────────
router.post('/', canEdit, async (req, res, next) => {
    try {
        const { patch: body, denied } = restrictServicePatch(_normalizeBody(req.body), null, accessOf(req));
        if (denied.length) return res.status(403).json({ error: DENIED_MESSAGE, fields: denied });
        // A new service is a draft; publishing it goes through the readiness gate.
        if (LIFECYCLE_INPUTS.every((key) => !body[key])) body.lifecycle_stage_code = 'draft';
        const errors = validateCreate(body);
        if (errors.length) return res.status(422).json({ errors });

        if (await repo.serviceIdExists(body.service_id)) {
            return res.status(409).json({ error: `ServiceID '${body.service_id}' již existuje` });
        }
        if (await repo.serviceIdExists(body.service_id, { deleted: true })) {
            return res.status(409).json({ error: `ServiceID '${body.service_id}' patří smazané službě. Zvolte jiné ID.` });
        }

        // FK validation — service_type must exist in ref_ServiceType
        const typeCheck = await getPool().query('SELECT 1 AS ok FROM data.ref_service_type WHERE code = $1', [body.service_type]);
        if (!typeCheck.rows.length) {
            return res.status(422).json({ errors: [{ field: 'service_type', message: `ServiceType '${body.service_type}' neexistuje v číselníku` }] });
        }
        // FK validation — portfolio_group_code must exist if provided
        const pgCode = body.portfolio_group_code || body.portfolio_group || null;
        if (pgCode) {
            const pgCheck = await getPool().query('SELECT 1 AS ok FROM data.ref_portfolio_group WHERE code = $1 AND is_active = TRUE', [pgCode]);
            if (!pgCheck.rows.length) {
                return res.status(422).json({ errors: [{ field: 'portfolio_group_code', message: `PortfolioGroup '${pgCode}' neexistuje v číselníku` }] });
            }
        }

        // FK validation — global_service_group_code (optional, FK na ref_GlobalServiceGroup)
        const gsgCode = body.global_service_group_code || null;
        if (gsgCode) {
            const gsgCheck = await getPool().query('SELECT 1 AS ok FROM data.ref_global_service_group WHERE code = $1', [gsgCode]);
            if (!gsgCheck.rows.length) {
                return res.status(422).json({ errors: [{ field: 'global_service_group_code', message: `GlobalServiceGroup '${gsgCode}' neexistuje v číselníku` }] });
            }
        }

        // FK validation — service_line_code (optional, FK na ref_ServiceLine)
        const slCode = body.service_line_code || null;
        if (slCode) {
            const slCheck = await getPool().query('SELECT 1 AS ok FROM data.ref_service_line WHERE code = $1', [slCode]);
            if (!slCheck.rows.length) {
                return res.status(422).json({ errors: [{ field: 'service_line_code', message: `ServiceLine '${slCode}' neexistuje v číselníku` }] });
            }
        }

        const { newSvc, score } = await withTransaction(async () => {
            const newSvcId = await repo.create(body, req.user.username);
            if (Array.isArray(body.available_on)) {
                await repo.setDomains(newSvcId, body.available_on);
            }
            const created = await repo.findByServiceId(newSvcId);
            if (created?.lifecycle_stage_code === 'active') await assertPublishable(newSvcId);

            await audit.log({ tableName: 'ServiceCatalog', recordId: null, recordLabel: newSvcId, action: 'INSERT', newValues: body, performedBy: req.user.username, clientIp: req.ip });
            return { newSvc: created, score: serviceScore(created, []) };
        });

        logger.info(`CREATE service ${newSvc.service_id} by ${req.user.username}`);
        res.status(201).json({ ...newSvc, completeness_score: score });
    } catch (err) { handleWriteError(err, res, next); }
});

// ─── PUT /services/:id ────────────────────────────────────────────────────────
router.put('/:id', canEdit, async (req, res, next) => {
    try {
        const serviceId = req.params.id;

        const existing = await repo.findByServiceId(serviceId);
        if (!existing) return res.status(404).json({ error: 'Služba nenalezena' });

        const { expected_updated_at: expectedUpdatedAt, ...input } = req.body ?? {};
        if (isStale(existing, expectedUpdatedAt)) {
            return res.status(412).json({
                error: 'Službu mezitím upravil jiný uživatel.',
                updated_at: existing.updated_at,
                updated_by: existing.updated_by ?? null,
            });
        }

        const { patch: body, denied } = restrictServicePatch(_normalizeBody(input), existing, accessOf(req));
        if (denied.length) return res.status(403).json({ error: DENIED_MESSAGE, fields: denied });
        const existingOfferings = await offeringsRepo.listByService(existing.id);
        const errors = validateUpdate(body, existing, {
            offeringHasRequestChannel: existingOfferings.some((offering) =>
                offering.status !== 'deleted' && (offering.request_channel_type?.trim() || offering.request_channel_url?.trim())),
        });
        if (!errors.length) {
            errors.push(...await _validateLiveReadiness(existing.id, existing, body));
        }
        if (errors.length) return res.status(422).json({ errors });

        // Entering the active stage (via lifecycle_stage_code, lifecycle_state or service_status) publishes the service.
        const requestedStage = canonicalizeServiceInput(body).fields.lifecycle_stage_code;
        const isActivating = requestedStage === 'active' && existing.lifecycle_stage_code !== 'active';
        if (isActivating) await assertPublishable(serviceId);

        const changedFields = Object.keys(body).filter(k => body[k] !== existing[k]);
        const oldVals = {};
        const newVals = {};
        changedFields.forEach(k => { oldVals[k] = existing[k]; newVals[k] = body[k]; });

        const current = await withTransaction(async () => {
            await repo.update(serviceId, body, req.user.username);
            // Domains M:N — only if available_on is explicitly sent in the body
            if (Array.isArray(body.available_on)) {
                await repo.setDomains(serviceId, body.available_on);
            }
            await audit.log({ tableName: 'ServiceCatalog', recordId: null, recordLabel: serviceId, action: 'UPDATE', oldValues: oldVals, newValues: newVals, changedFields, performedBy: req.user.username, clientIp: req.ip });
            return repo.findByServiceId(serviceId);
        });

        const flavours = await flRepo.findByService(serviceId);
        const service = current || existing;
        res.json({ ...service, completeness_score: serviceScore(service, flavours) });
    } catch (err) { handleWriteError(err, res, next); }
});

// ─── DELETE /services/:id ─────────────────────────────────────────────────────
router.delete('/:id', canAdmin, async (req, res, next) => {
    try {
        const serviceId = req.params.id;
        const svc = await repo.findByServiceId(serviceId);
        if (!svc) return res.status(404).json({ error: 'Služba nenalezena' });

        // Only services that depend on this one block the deletion, not its own dependencies.
        const relations = await relRepo.findAll({ serviceId });
        const dependents = relations.filter((relation) =>
            relation.to_service_id === serviceId && DEPENDENCY_RELATION_TYPE_CODES.includes(relation.relation_type));
        if (dependents.length > 0 && req.query.force !== 'true') {
            return res.status(409).json({
                error: `Nelze smazat: ${dependents.length} jiných služeb závisí na '${serviceId}'. Použijte ?force=true pro vynucené smazání.`,
                dependents: dependents.map((relation) => ({
                    service_id: relation.from_service_id,
                    title: relation.from_title,
                })),
            });
        }

        await withTransaction(async () => {
            await relRepo.removeByService(serviceId);
            await repo.softDelete(serviceId, req.user.username);
            await audit.log({ tableName: 'ServiceCatalog', recordId: null, recordLabel: serviceId, action: 'SOFT_DELETE', oldValues: { service_status: svc.service_status }, performedBy: req.user.username, clientIp: req.ip });
        });

        logger.info(`DELETE service ${serviceId} by ${req.user.username}`);
        res.json({ message: `Služba '${serviceId}' smazána` });
    } catch (err) { next(err); }
});

// ─── GET /services/:id/history ────────────────────────────────────────────────
router.get('/:id/history', async (req, res, next) => {
    try {
        const serviceId = req.params.id;
        const history = await audit.findByRecord('ServiceCatalog', serviceId, 100);
        res.json(history);
    } catch (err) { next(err); }
});

module.exports = router;
