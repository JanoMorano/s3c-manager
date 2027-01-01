'use strict';

const express = require('express');
const { getPool } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { parseIntFilter } = require('../utils/query-filters');
const { accessOf, canView } = require('../services/access.service');
const { getReadinessSummary } = require('../services/readiness');

const router = express.Router();
router.use(requireAuth);

function getUserIdentity(req) {
    return {
        email: req.user?.email ?? null,
        username: req.user?.username ?? null,
        displayName: req.user?.display_name ?? null,
    };
}

function toInboxItem(row) {
    return {
        id: row.id,
        type: row.type,
        title: row.title,
        description: row.description,
        href: row.href,
        severity: row.severity,
        created_at: row.created_at,
    };
}

function toCount(value) {
    return Number(value ?? 0);
}

function emptySummary() {
    return {
        total_services: 0,
        services_ready_for_publish: 0,
        services_blocked_by_readiness: 0,
        overdue_reviews: 0,
        uncovered_capabilities: 0,
        over_covered_capabilities: 0,
        active_governance_reviews: 0,
        recent_decisions: 0,
    };
}

function normalizeSummary(row) {
    const fallback = emptySummary();
    if (!row) return fallback;
    return Object.fromEntries(
        Object.keys(fallback).map((key) => [key, toCount(row[key])]),
    );
}

function summaryLinks() {
    return {
        governance_health: '/operations',
        readiness_queue: '/operations/readiness',
        capability_coverage: '/capabilities/coverage',
        review_deadlines: '/operations/reviews',
        owner_load: '/operations/owner-load',
        recent_decisions: '/operations/decisions',
    };
}

// ─── GET /dashboard/summary ─────────────────────────────────────────────────
router.get('/summary', async (req, res, next) => {
    try {
        const result = await getPool().query(`
            WITH service_totals AS (
                SELECT COUNT(*)::integer AS total_services
                FROM data.service_catalog sc
                WHERE sc.is_deleted = FALSE
                  AND sc.is_stub = FALSE
            ),
            readiness AS (
                SELECT
                    COUNT(*) FILTER (WHERE COALESCE(is_publishable, FALSE) = TRUE)::integer AS services_ready_for_publish,
                    COUNT(*) FILTER (WHERE COALESCE(is_publishable, FALSE) = FALSE)::integer AS services_blocked_by_readiness
                FROM data.v_servicepublishreadiness
            ),
            capability AS (
                SELECT
                    COUNT(*) FILTER (WHERE governance_state = 'uncovered')::integer AS uncovered_capabilities,
                    COUNT(*) FILTER (WHERE governance_state = 'over_covered')::integer AS over_covered_capabilities
                FROM data.v_capability_governance_coverage
            ),
            reviews AS (
                SELECT
                    COUNT(*) FILTER (
                        WHERE status IN ('pending', 'in_review')
                          AND due_at IS NOT NULL
                          AND due_at < CURRENT_TIMESTAMP
                    )::integer AS overdue_reviews,
                    COUNT(*) FILTER (WHERE status IN ('pending', 'in_review'))::integer AS active_governance_reviews
                FROM data.governance_review
            ),
            decisions AS (
                SELECT COUNT(*)::integer AS recent_decisions
                FROM (
                    SELECT id
                    FROM data.governance_decision
                    ORDER BY decided_at DESC
                    LIMIT 25
                ) recent
            )
            SELECT
                COALESCE(service_totals.total_services, 0)::integer AS total_services,
                COALESCE(readiness.services_ready_for_publish, 0)::integer AS services_ready_for_publish,
                COALESCE(readiness.services_blocked_by_readiness, 0)::integer AS services_blocked_by_readiness,
                COALESCE(reviews.overdue_reviews, 0)::integer AS overdue_reviews,
                COALESCE(capability.uncovered_capabilities, 0)::integer AS uncovered_capabilities,
                COALESCE(capability.over_covered_capabilities, 0)::integer AS over_covered_capabilities,
                COALESCE(reviews.active_governance_reviews, 0)::integer AS active_governance_reviews,
                COALESCE(decisions.recent_decisions, 0)::integer AS recent_decisions
            FROM service_totals
            CROSS JOIN readiness
            CROSS JOIN capability
            CROSS JOIN reviews
            CROSS JOIN decisions
        `);

        res.json({
            generated_at: new Date().toISOString(),
            summary: normalizeSummary(result.rows[0]),
            links: summaryLinks(),
        });
    } catch (err) { next(err); }
});

// ─── GET /dashboard/inbox ────────────────────────────────────────────────────
router.get('/inbox', async (req, res, next) => {
    try {
        const { email, username, displayName } = getUserIdentity(req);
        const result = await getPool().query(`
            WITH owned_services AS (
                SELECT DISTINCT sc.id, sc.service_id, sc.title, sc.updated_at, sc.completeness_score
                FROM data.service_catalog sc
                LEFT JOIN data.service_role_assignment sra
                    ON sra.service_id = sc.id
                   AND sra.role_code = 'service_owner'
                   AND sra.valid_to IS NULL
                WHERE sc.is_deleted = FALSE
                  AND sc.is_stub = FALSE
                  AND (
                      LOWER(COALESCE(sra.email, '')) = LOWER($1::text)
                      OR LOWER(COALESCE(sra.display_name, '')) = LOWER($2::text)
                  )
            ),
            inbox AS (
                SELECT
                    'review-' || service_id AS id,
                    'service_review' AS type,
                    title,
                    'Metadata readiness is below publishable threshold' AS description,
                    '/services/' || service_id || '/edit' AS href,
                    CASE WHEN COALESCE(completeness_score, 0) < 40 THEN 'danger' ELSE 'warning' END AS severity,
                    updated_at AS created_at
                FROM owned_services
                WHERE COALESCE(completeness_score, 0) < 70
                UNION ALL
                SELECT
                    'mapping-' || service_id AS id,
                    'c3_mapping_gap' AS type,
                    title,
                    'Primary C3 mapping is missing' AS description,
                    '/services/' || service_id || '/edit#c3' AS href,
                    'warning' AS severity,
                    updated_at AS created_at
                FROM owned_services os
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM data.service_c3_mapping scm
                    WHERE scm.service_id = os.id
                      AND scm.is_primary = TRUE
                )
                UNION ALL
                SELECT
                    'offering-evidence-' || service_id AS id,
                    'offering_evidence_gap' AS type,
                    title,
                    'No offering or legacy variant evidence exists' AS description,
                    '/services/' || service_id || '/edit#offerings' AS href,
                    'info' AS severity,
                    updated_at AS created_at
                FROM owned_services os
                WHERE NOT EXISTS (
                    SELECT 1
                    FROM data.service_flavour sf
                    WHERE sf.service_id = os.id
                      AND sf.is_deleted = FALSE
                      AND LOWER(COALESCE(sf.flavour_status_code, '')) IN ('available', 'active')
                )
            )
            SELECT *
            FROM inbox
            ORDER BY created_at DESC NULLS LAST, severity DESC, title ASC
            LIMIT 5
        `, [email, username]);

        const [ownedServices, myReviews, myDecisions] = await Promise.all([
            getPool().query(`
                SELECT DISTINCT
                    sc.service_id,
                    sc.title,
                    data.fn_service_status_code(sc.lifecycle_stage_code, sc.is_stub) AS service_status,
                    sc.lifecycle_stage_code,
                    sc.completeness_score,
                    sc.review_due_at,
                    sc.updated_at
                FROM data.service_catalog sc
                JOIN data.service_role_assignment sra
                  ON sra.service_id = sc.id
                 AND sra.valid_to IS NULL
                WHERE sc.is_deleted = FALSE
                  AND sc.is_stub = FALSE
                  AND sra.role_code IN ('service_owner', 'owner', 'steward', 'delivery_manager')
                  AND (
                      LOWER(COALESCE(sra.email, '')) IN (LOWER(COALESCE($1::text, '')), LOWER(COALESCE($2::text, '')), LOWER(COALESCE($3::text, '')))
                      OR LOWER(COALESCE(sra.display_name, '')) IN (LOWER(COALESCE($1::text, '')), LOWER(COALESCE($2::text, '')), LOWER(COALESCE($3::text, '')))
                  )
                ORDER BY sc.updated_at DESC NULLS LAST, sc.title ASC
                LIMIT 8
            `, [email, username, displayName]),
            getPool().query(`
                SELECT
                    gr.id,
                    sc.service_id,
                    sc.title AS service_title,
                    gr.review_type,
                    gr.status,
                    gr.assigned_to,
                    gr.due_at,
                    gr.created_at,
                    gr.updated_at
                FROM data.governance_review gr
                JOIN data.service_catalog sc ON sc.id = gr.service_id
                WHERE gr.status IN ('pending', 'in_review', 'deferred')
                  AND (
                      LOWER(COALESCE(gr.assigned_to, '')) IN (LOWER(COALESCE($1::text, '')), LOWER(COALESCE($2::text, '')), LOWER(COALESCE($3::text, '')))
                      OR LOWER(COALESCE(gr.requested_by, '')) IN (LOWER(COALESCE($1::text, '')), LOWER(COALESCE($2::text, '')), LOWER(COALESCE($3::text, '')))
                  )
                ORDER BY gr.due_at ASC NULLS LAST, gr.updated_at DESC
                LIMIT 8
            `, [email, username, displayName]),
            getPool().query(`
                WITH mine AS (
                    SELECT DISTINCT sc.id
                    FROM data.service_catalog sc
                    JOIN data.service_role_assignment sra
                      ON sra.service_id = sc.id
                     AND sra.valid_to IS NULL
                    WHERE sc.is_deleted = FALSE
                      AND sra.role_code IN ('service_owner', 'owner', 'steward', 'delivery_manager')
                      AND (
                          LOWER(COALESCE(sra.email, '')) IN (LOWER(COALESCE($1::text, '')), LOWER(COALESCE($2::text, '')), LOWER(COALESCE($3::text, '')))
                          OR LOWER(COALESCE(sra.display_name, '')) IN (LOWER(COALESCE($1::text, '')), LOWER(COALESCE($2::text, '')), LOWER(COALESCE($3::text, '')))
                      )
                )
                SELECT
                    gd.id,
                    sc.service_id,
                    sc.title AS service_title,
                    gd.decision_type,
                    gd.decision,
                    gd.rationale,
                    gd.decided_by,
                    gd.decided_at
                FROM data.governance_decision gd
                JOIN data.service_catalog sc ON sc.id = gd.service_id
                WHERE gd.service_id IN (SELECT id FROM mine)
                   OR LOWER(COALESCE(gd.decided_by, '')) IN (LOWER(COALESCE($1::text, '')), LOWER(COALESCE($2::text, '')), LOWER(COALESCE($3::text, '')))
                ORDER BY gd.decided_at DESC
                LIMIT 8
            `, [email, username, displayName]),
        ]);

        const items = result.rows.map(toInboxItem);
        res.json({
            items,
            my_owned_services: ownedServices.rows,
            my_reviews: myReviews.rows,
            my_blockers: items,
            my_decisions: myDecisions.rows,
        });
    } catch (err) { next(err); }
});

// ─── GET /dashboard/work-queue ───────────────────────────────────────────────
// Everything that waits for somebody: publish-gate blockers, overdue reviews and
// unverified relations. `mine=true` keeps the services and reviews of the caller.
// The client translates `kind` and `reason`.
router.get('/work-queue', async (req, res, next) => {
    try {
        const access = accessOf(req);
        const mine = req.query.mine === 'true';
        const limit = parseIntFilter(req.query.limit, { fallback: 30, min: 1, max: 200 });
        const identity = Object.values(getUserIdentity(req)).filter(Boolean).map((value) => value.toLowerCase());
        const showReadiness = canView(access, 'completeness_score');
        const showReviews = canView(access, 'governance');

        const [readiness, owned, reviews, serviceReviews, relations] = await Promise.all([
            getReadinessSummary({ limit: 100000 }),
            getPool().query(`
                SELECT DISTINCT sc.service_id
                FROM data.service_catalog sc
                JOIN data.service_role_assignment sra ON sra.service_id = sc.id AND sra.valid_to IS NULL
                WHERE sra.role_code IN ('service_owner', 'owner', 'steward', 'delivery_manager')
                  AND (LOWER(sra.email) = ANY($1) OR LOWER(sra.display_name) = ANY($1))
            `, [identity]),
            getPool().query(`
                SELECT gr.id, sc.service_id, sc.title, gr.due_at, LOWER(gr.assigned_to) = ANY($1) AS assigned_to_me
                FROM data.governance_review gr
                JOIN data.service_catalog sc ON sc.id = gr.service_id AND sc.is_deleted = FALSE AND sc.is_stub = FALSE
                WHERE gr.status IN ('pending', 'in_review', 'deferred') AND gr.due_at < CURRENT_TIMESTAMP
            `, [identity]),
            getPool().query(`
                SELECT service_id, title, review_due_at AS due_at
                FROM data.service_catalog
                WHERE is_deleted = FALSE AND is_stub = FALSE AND review_due_at < CURRENT_TIMESTAMP
            `),
            getPool().query(`
                SELECT COUNT(*)::integer AS count
                FROM data.service_relation
                WHERE is_deleted = FALSE AND COALESCE(is_verified, FALSE) = FALSE
            `),
        ]);

        const ownedIds = new Set(owned.rows.map((row) => row.service_id));
        const isMine = (serviceId) => !mine || ownedIds.has(serviceId);
        const items = [];
        if (showReadiness) {
            for (const service of readiness.items.filter((item) => isMine(item.service_id))) {
                for (const rule of service.rules.filter((item) => item.status === 'failed' && item.blocking)) {
                    items.push({ kind: 'blocker', reason: rule.rule_key, reason_text: rule.title, service_id: service.service_id, title: service.title, due_at: null });
                }
            }
        }
        if (showReviews) {
            const overdue = [
                ...reviews.rows.filter((row) => isMine(row.service_id) || row.assigned_to_me).map((row) => ({ ...row, reason: 'governance_review_overdue' })),
                ...serviceReviews.rows.filter((row) => isMine(row.service_id)).map((row) => ({ ...row, reason: 'service_review_overdue' })),
            ].sort((a, b) => new Date(a.due_at) - new Date(b.due_at));
            items.push(...overdue.map((row) => ({
                kind: 'overdue', reason: row.reason, service_id: row.service_id, title: row.title, due_at: row.due_at, review_id: row.id ?? null,
            })));
        }
        if (!mine && canView(access, 'relations') && relations.rows[0].count > 0) {
            items.push({ kind: 'quality', reason: 'unverified_relations', service_id: null, title: null, due_at: null, count: relations.rows[0].count });
        }

        res.json({
            counts: {
                total: readiness.counts.total,
                publishable: showReadiness ? readiness.counts.total - readiness.counts.blockers : null,
                blocked: showReadiness ? readiness.counts.blockers : null,
                overdue: showReviews ? serviceReviews.rows.length + reviews.rows.length : null,
            },
            total_items: items.length,
            items: items.slice(0, limit),
        });
    } catch (err) { next(err); }
});

module.exports = router;
