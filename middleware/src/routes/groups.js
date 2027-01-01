'use strict';
/**
 * routes/groups.js — Group Management API
 *
 * All endpoints require the admin role.
 *
 * GET    /api/v1/admin/groups
 * POST   /api/v1/admin/groups
 * GET    /api/v1/admin/groups/:id
 * PUT    /api/v1/admin/groups/:id
 * DELETE /api/v1/admin/groups/:id
 * PUT    /api/v1/admin/groups/:id/permissions
 * GET    /api/v1/admin/groups/:id/members
 * POST   /api/v1/admin/groups/:id/members
 * DELETE /api/v1/admin/groups/:id/members/:userSub
 * GET    /api/v1/admin/users/:sub/groups
 */
const express = require('express');
const router  = express.Router();
const { requireAuth } = require('../middleware/auth');
const { canAdmin }    = require('../middleware/rbac');
const repo = require('../db/groups.repo');
const audit = require('../db/audit.repo');
const { TABLES: REF_TABLES } = require('./ref');
const { C3_SCOPE, SERVICE_RESOURCES, SERVICE_SCOPE } = require('../services/access.service');

router.use(requireAuth, canAdmin);

const C3_RESOURCES = {
    view_column: ['c3_domain', 'c3_level', 'c3_type', 'c3_parent_uuid', 'is_primary', 'sync_status', 'last_synced_at', 'modification_date', 'revised', 'notes'],
};

function isKnownPermission(permission) {
    const { scope, permission: kind, resource } = permission ?? {};
    if (kind === 'edit_ref') return scope === SERVICE_SCOPE && Object.hasOwn(REF_TABLES, resource);
    if (scope === SERVICE_SCOPE) return ['view_column', 'edit_column'].includes(kind) && (resource === 'title' || SERVICE_RESOURCES.includes(resource));
    return scope === C3_SCOPE && (C3_RESOURCES[kind] ?? []).includes(resource);
}

function auditGroup(req, group, action, oldValues, newValues) {
    return audit.log({
        tableName: 'AppGroup',
        recordId: group.id,
        recordLabel: group.group_code ?? null,
        action,
        oldValues,
        newValues,
        performedBy: req.user?.username || 'system',
        clientIp: req.ip || null,
    });
}

// Group ids are integers; anything else is a bad request, not a database error.
router.param('id', (req, res, next, id) => {
    if (!/^[1-9]\d{0,17}$/.test(id)) return res.status(400).json({ error: 'Group id must be a positive integer' });
    return next();
});

// ─── Groups ─────────────────────────────────────────────────────────────────

router.get('/groups', async (req, res, next) => {
    try {
        res.json(await repo.listGroups());
    } catch (err) { next(err); }
});

router.post('/groups', async (req, res, next) => {
    try {
        const { group_code, group_name, description } = req.body;
        if (!group_code || !group_name)
            return res.status(400).json({ error: 'group_code a group_name jsou povinné' });
        const group = await repo.createGroup({ group_code, group_name, description });
        res.status(201).json(group);
    } catch (err) {
        if (err.code === '23505')
            return res.status(409).json({ error: 'group_code již existuje' });
        next(err);
    }
});

router.get('/groups/:id', async (req, res, next) => {
    try {
        const group = await repo.getGroup(Number(req.params.id));
        if (!group) return res.status(404).json({ error: 'Skupina nenalezena' });
        res.json(group);
    } catch (err) { next(err); }
});

router.put('/groups/:id', async (req, res, next) => {
    try {
        const { group_name, description, is_active } = req.body;
        if (!group_name)
            return res.status(400).json({ error: 'group_name je povinné' });
        const group = await repo.updateGroup(Number(req.params.id), {
            group_name, description,
            is_active: is_active !== false,
        });
        if (!group) return res.status(404).json({ error: 'Skupina nenalezena' });
        res.json(group);
    } catch (err) { next(err); }
});

router.delete('/groups/:id', async (req, res, next) => {
    try {
        const ok = await repo.deleteGroup(Number(req.params.id));
        if (!ok) return res.status(404).json({ error: 'Skupina nenalezena' });
        res.json({ ok: true });
    } catch (err) { next(err); }
});

// ─── Permissions ────────────────────────────────────────────────────────────

router.put('/groups/:id/permissions', async (req, res, next) => {
    try {
        const { permissions } = req.body;
        if (!Array.isArray(permissions))
            return res.status(400).json({ error: 'permissions musí být pole' });

        for (const p of permissions) {
            if (!isKnownPermission(p))
                return res.status(400).json({ error: `Neplatná permission: ${JSON.stringify(p)}` });
        }

        const before = await repo.getGroup(Number(req.params.id));
        if (!before) return res.status(404).json({ error: 'Skupina nenalezena' });
        await repo.setGroupPermissions(Number(req.params.id), permissions);
        await auditGroup(req, before, 'UPDATE', { permissions: before.permissions }, { permissions });
        res.json({ ok: true, count: permissions.length });
    } catch (err) { next(err); }
});

// ─── Members ─────────────────────────────────────────────────────────────────

router.get('/groups/:id/members', async (req, res, next) => {
    try {
        res.json(await repo.listGroupMembers(Number(req.params.id)));
    } catch (err) { next(err); }
});

router.post('/groups/:id/members', async (req, res, next) => {
    try {
        const { user_sub } = req.body;
        if (!user_sub)
            return res.status(400).json({ error: 'user_sub je povinný' });
        const group = await repo.getGroup(Number(req.params.id));
        if (!group) return res.status(404).json({ error: 'Skupina nenalezena' });
        // Membership is stored by user name, whatever identifier was entered.
        const username = await repo.resolveUsername(String(user_sub).trim());
        if (!username) return res.status(404).json({ error: 'Uživatel s tímto jménem nebo e-mailem neexistuje.' });
        await repo.addGroupMember(group.id, username, req.user?.username);
        await auditGroup(req, group, 'UPDATE', null, { member_added: username });
        res.status(201).json({ ok: true, user_sub: username });
    } catch (err) { next(err); }
});

router.delete('/groups/:id/members/:userSub', async (req, res, next) => {
    try {
        const ok = await repo.removeGroupMember(Number(req.params.id), req.params.userSub);
        if (!ok) return res.status(404).json({ error: 'Member nenalezen' });
        await auditGroup(req, { id: Number(req.params.id) }, 'UPDATE', { member_removed: req.params.userSub }, null);
        res.json({ ok: true });
    } catch (err) { next(err); }
});

// ─── User → groups lookup ────────────────────────────────────────────────────

router.get('/users/:sub/groups', async (req, res, next) => {
    try {
        res.json(await repo.getUserGroups(req.params.sub));
    } catch (err) { next(err); }
});

module.exports = router;
