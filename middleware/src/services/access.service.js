'use strict';
/**
 * Group permissions (platform.app_group_permission).
 *
 * The role is the upper limit of what a user may do; groups narrow it or add
 * reference data:
 *   view_column / edit_column — when any active group of the user lists columns
 *       for a scope, only the union of the listed columns is visible/editable.
 *       Without such a list the role alone decides. Editable columns are visible.
 *   edit_ref — lets an editor maintain the listed reference tables, which
 *       otherwise needs the administrator role.
 * Administrators are never restricted.
 */

const SERVICE_SCOPE = 'service_catalogue';
const C3_SCOPE = 'c3_taxonomy';

// ── Fields → permission resources ───────────────────────────────────────────

const ALWAYS_VISIBLE = new Set([
    'id', 'service_pk', 'service_id', 'title', 'service_title', 'is_stub', 'is_deleted', 'created_at', 'updated_at',
    'catalogue_version', 'graph_x', 'graph_y', 'security_classification', 'security_classification_code',
]);

const SERVICE_FIELDS = {
    short_description: ['short_description', 'summary', 'business_summary', 'consumer_value', 'value_proposition', 'business_purpose'],
    description: ['description', 'detailed_description', 'service_features'],
    service_status_code: ['service_status', 'service_status_code', 'service_status_name', 'lifecycle_state', 'lifecycle_stage_code', 'lifecycle', 'retired_note'],
    service_type_code: ['service_type', 'service_type_code', 'service_type_name'],
    portfolio_group_code: ['portfolio_id', 'portfolio_code', 'portfolio_title', 'portfolio_group', 'portfolio_group_code', 'portfolio_group_name', 'portfolio_display_name', 'portfolio'],
    service_line_code: ['service_line_code', 'service_line_name'],
    organizational_element_code: ['organizational_element_code'],
    global_service_group_code: ['global_service_group_code', 'global_service_group_name'],
    service_url: ['service_url', 'source_url'],
    availability_pct: ['availability_pct', 'sla_availability'],
    domains: ['available_on', 'domains', 'domain_codes'],
    pricing_variants: [
        'pricing', 'flavours', 'flavours_summary', 'flavour_count', 'active_flavour_count', 'priced_flavour_count', 'in_service_eur',
        'price_value', 'unit_of_measure', 'charging_basis', 'rate_note', 'ordering_note', 'service_cost_raw', 'pricing_note_raw', 'budget_activity_code',
    ],
    sla: [
        'sla', 'sla_summary', 'sla_records', 'sla_record_count', 'sla_restoration', 'sla_restoration_hours', 'sla_delivery', 'sla_delivery_days',
        'sla_restoration_text', 'sla_delivery_text', 'restoration_hours', 'restoration_text', 'delivery_days', 'delivery_text',
        'support_window_code', 'priority_model_raw', 'sla_note_raw',
    ],
    relations: [
        'relations', 'relation_count', 'dependency_relation_count', 'dependents', 'dependencies', 'upstream', 'downstream',
        'edges', 'relation_note', 'dependency_summary', 'prerequisites_json', 'dependencies_json', 'prerequisites',
    ],
    ownership: ['roles', 'role_history', 'responsibilities'],
    completeness_score: ['completeness_score', 'completeness', 'score', 'readiness', 'blockers', 'warnings', 'rules', 'is_publishable', 'missing_actions', 'governance_risks'],
    c3_mapping: ['c3_uuid', 'has_c3_mapping', 'c3_mapping_count', 'c3_mappings', 'primary_capability_title', 'primary_capability_code', 'capability_mappings', 'capabilities', 'capability'],
    scope_text: ['scope_text', 'scope'],
    exclusions: ['exclusions'],
    customer_type: ['customer_type', 'customer_type_json'],
    operational_notes_raw: ['operational_notes_raw'],
    request_access: [
        'requestable', 'request_channel_type', 'request_channel_url', 'approval_required', 'fulfillment_lead_time_text',
        'target_audience_summary', 'offerings', 'primary_offering', 'offering_count', 'support_model', 'audience_policies', 'operational_links',
    ],
    governance: ['review_due_at', 'next_review_due_at', 'criticality_code', 'governance', 'reviews', 'decisions', 'rationale'],
    audit_history: ['audit_summary', 'history', 'audit', 'audit_history', 'changelog', 'changed_fields', 'updated_by', 'created_by'],
    extended_data: ['notes', 'notes_json', 'options', 'training_refs', 'additional_information_raw', 'other_info_raw', 'raw_fields'],
};
// Names of people appear under many keys (owner_key, support_owner_name, …).
const OWNERSHIP_KEY = /(^|_)(owners?|vlastnik|stewards?|managers?)(_|$)/;
const C3_MAPPING_KEY = /^(primary_)?c3_/;

const C3_FIELDS = {
    c3_domain: ['c3_domain', 'domain', 'domain_code'],
    c3_level: ['c3_level', 'level', 'level_num'],
    c3_type: ['c3_type', 'item_type', 'item_type_code'],
    c3_parent_uuid: ['c3_parent_uuid', 'c3_parent_id', 'parent_uuid', 'parent_id', 'parent_title'],
    is_primary: ['is_primary', 'c3_is_primary'],
    sync_status: ['sync_status', 'c3_sync_status'],
    last_synced_at: ['last_synced_at', 'synced_at', 'c3_synced_at'],
    modification_date: ['modification_date', 'source_modified_at'],
    revised: ['revised', 'revised_by'],
    notes: ['notes', 'description'],
};

function invert(definition) {
    return new Map(Object.entries(definition).flatMap(([resource, keys]) => keys.map((key) => [key, resource])));
}
const SERVICE_KEY_TO_RESOURCE = invert(SERVICE_FIELDS);
const C3_KEY_TO_RESOURCE = invert(C3_FIELDS);
// Meaningful only inside a service record; other objects use the same names.
const AMBIGUOUS_KEYS = new Set([
    'description', 'summary', 'scope', 'notes', 'options', 'domains', 'portfolio', 'lifecycle', 'score', 'rules', 'readiness',
    'capabilities', 'capability', 'roles', 'history', 'audit', 'governance', 'edges', 'dependencies', 'blockers', 'warnings', 'completeness',
]);

function serviceResource(key, inServiceRecord) {
    if (ALWAYS_VISIBLE.has(key)) return null;
    if (AMBIGUOUS_KEYS.has(key) && !inServiceRecord) return null;
    const known = SERVICE_KEY_TO_RESOURCE.get(key);
    if (known) return known;
    if (OWNERSHIP_KEY.test(key)) return 'ownership';
    if (C3_MAPPING_KEY.test(key)) return 'c3_mapping';
    return undefined;
}

// ── Access of one user ──────────────────────────────────────────────────────

const UNRESTRICTED = Object.freeze({
    view: Object.freeze({ [SERVICE_SCOPE]: null, [C3_SCOPE]: null }),
    edit: Object.freeze({ [SERVICE_SCOPE]: null, [C3_SCOPE]: null }),
    refs: Object.freeze(new Set()),
});

/** `permissions`: rows { scope, permission, resource } of the user's active groups. */
function buildAccess(role, permissions) {
    if (role === 'admin' || !permissions?.length) return UNRESTRICTED;
    const pick = (scope, permission) => {
        const resources = permissions.filter((row) => row.scope === scope && row.permission === permission).map((row) => row.resource);
        return resources.length > 0 ? new Set(resources) : null;
    };
    const view = {};
    const edit = {};
    for (const scope of [SERVICE_SCOPE, C3_SCOPE]) {
        edit[scope] = pick(scope, 'edit_column');
        const visible = pick(scope, 'view_column');
        view[scope] = visible && new Set([...visible, ...(edit[scope] ?? [])]);
    }
    const refs = role === 'editor'
        ? new Set(permissions.filter((row) => row.permission === 'edit_ref').map((row) => row.resource))
        : new Set();
    return { view, edit, refs };
}

const accessOf = (req) => req.access ?? UNRESTRICTED;
const canView = (access, resource, scope = SERVICE_SCOPE) => !access.view[scope] || access.view[scope].has(resource);
const canEdit = (access, resource, scope = SERVICE_SCOPE) => !access.edit[scope] || access.edit[scope].has(resource);

/** Plain summary for the client: null = no restriction. */
function describeAccess(access) {
    const list = (set) => (set ? [...set].sort() : null);
    return {
        view: { service_catalogue: list(access.view[SERVICE_SCOPE]), c3_taxonomy: list(access.view[C3_SCOPE]) },
        edit: { service_catalogue: list(access.edit[SERVICE_SCOPE]), c3_taxonomy: list(access.edit[C3_SCOPE]) },
        refs: list(access.refs),
    };
}

// ── Reading: response filter ────────────────────────────────────────────────

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date);

/**
 * Hidden values keep their shape, so clients do not fail on a missing array or
 * object. Extended data is keyed by its content, so it becomes null as a whole.
 */
function blank(value, resource) {
    if (Array.isArray(value)) return [];
    if (!isPlainObject(value) || resource === 'extended_data') return null;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, blank(item, resource)]));
}

/**
 * Removes values the user may not see. `strict` (service endpoints) also hides
 * unknown fields of a service record unless `extended_data` is visible, so that
 * a new column is not exposed by omission.
 */
function filterResponse(body, access, { strict = false, c3 = false } = {}) {
    const filterServices = access.view[SERVICE_SCOPE] !== null;
    const filterC3 = c3 && access.view[C3_SCOPE] !== null;
    if (!filterServices && !filterC3) return body;

    const visit = (value, parentIsService) => {
        if (Array.isArray(value)) return value.map((item) => visit(item, parentIsService));
        if (!isPlainObject(value)) return value;
        const isService = parentIsService || 'service_id' in value
            || (typeof value.href === 'string' && /^\/services\//.test(value.href));
        const record = strict && 'service_id' in value && 'title' in value;
        const result = {};
        for (const [key, item] of Object.entries(value)) {
            let hidden = false;
            let resource;
            if (filterServices) {
                resource = serviceResource(key, isService);
                hidden = resource ? !canView(access, resource) : false;
                if (resource === undefined && record) hidden = !canView(access, 'extended_data');
                // Search results describe a service with generic names.
                if (isService && 'href' in value && (key === 'subtitle' || key === 'status')) hidden = !canView(access, 'service_status_code');
            }
            if (!hidden && filterC3) {
                resource = C3_KEY_TO_RESOURCE.get(key);
                hidden = resource ? !canView(access, resource, C3_SCOPE) : false;
            }
            result[key] = hidden ? blank(item, resource ?? 'extended_data') : visit(item, isService);
        }
        return result;
    };
    // pg rows and driver types become plain JSON first.
    return visit(JSON.parse(JSON.stringify(body)), strict);
}

// Query parameters that would reveal a hidden column through the result set.
const FILTER_RESOURCES = {
    owner: 'ownership', readiness: 'completeness_score', domain: 'domains', status: 'service_status_code',
    lifecycle: 'service_status_code', lifecycle_state: 'service_status_code', lifecycle_stage_code: 'service_status_code',
    service_type: 'service_type_code', portfolio_group: 'portfolio_group_code', portfolio_code: 'portfolio_group_code',
    requestable: 'request_access', review_due: 'governance', criticality_code: 'governance',
};
const camel = (name) => name.replace(/_(\w)/g, (_, letter) => letter.toUpperCase());

// Endpoints about one resource. Order matters: the first match decides.
const ENDPOINT_RESOURCES = [
    [/^\/api\/v1\/services\/[^/]+\/history$/, 'audit_history'],
    [/^\/api\/v1\/services\/[^/]+\/raw-fields$/, 'extended_data'],
    [/^\/api\/v1\/services\/[^/]+\/roles$/, 'ownership'],
    [/^\/api\/v1\/services\/[^/]+\/sla(\/|$)/, 'sla'],
    [/^\/api\/v1\/services\/[^/]+\/flavours$/, 'pricing_variants'],
    [/^\/api\/v1\/services\/[^/]+\/(relations|graph|impact)$/, 'relations'],
    [/^\/api\/v1\/services\/[^/]+\/(score|readiness)$/, 'completeness_score'],
    [/^\/api\/v1\/services\/[^/]+\/(c3-mappings|frameworks|preview-mapping)$/, 'c3_mapping'],
    [/^\/api\/v1\/services\/[^/]+\/domains$/, 'domains'],
    [/^\/api\/v1\/services\/[^/]+\/(offerings|support-model|audience|operational-links)(\/|$)/, 'request_access'],
    [/^\/api\/v1\/flavours(\/|$)/, 'pricing_variants'],
    [/^\/api\/v1\/relations(\/|$)/, 'relations'],
    [/^\/api\/v1\/impact(\/|$)/, 'relations'],
    [/^\/api\/v1\/graph\/layout$/, null],
    [/^\/api\/v1\/graph\/(overview\/layout)$/, null],
    [/^\/api\/v1\/graph(\/|$)/, 'relations'],
    [/^\/api\/v1\/readiness(\/|$)/, 'completeness_score'],
    [/^\/api\/v1\/governance\/owner-load/, 'ownership'],
    [/^\/api\/v1\/governance(\/|$)/, 'governance'],
    [/^\/api\/v1\/taxonomy\/mapping(\/|$)/, 'c3_mapping'],
    [/^\/api\/v1\/capabilities\/service-map$/, 'c3_mapping'],
];
// Whole-catalogue documents; they are not column-filtered, so they need full access.
const FULL_ACCESS_ENDPOINTS = /^\/api\/v1\/(export|import)(\/|$)/;

function endpointResource(path) {
    const match = ENDPOINT_RESOURCES.find(([pattern]) => pattern.test(path));
    return match ? match[1] : null;
}

function forbidden(message, fields) {
    return { status: 403, body: { error: message, ...(fields ? { fields } : {}) } };
}

/** Checks the endpoint itself; returns null or { status, body }. */
function checkRequest(req, access) {
    const path = String(req.originalUrl || '').split('?')[0].replace(/\/+$/, '');
    const resource = endpointResource(path);
    const viewRestricted = access.view[SERVICE_SCOPE] !== null;
    const editRestricted = access.edit[SERVICE_SCOPE] !== null;
    const reading = ['GET', 'HEAD'].includes(req.method);

    if (FULL_ACCESS_ENDPOINTS.test(path) && (viewRestricted || (!reading && editRestricted))) {
        return forbidden('Import a export vyžadují přístup ke všem polím katalogu. Vaše skupina má přístup omezený.');
    }
    if (reading) {
        if (resource && !canView(access, resource)) return forbidden('Vaše skupina nemá k těmto údajům přístup.', [resource]);
        if (viewRestricted) {
            const blocked = Object.entries(FILTER_RESOURCES)
                .filter(([name, target]) => (req.query?.[name] || req.query?.[camel(name)]) && !canView(access, target))
                .map(([name]) => name);
            // The order of records reveals the values they are sorted by.
            const sorted = req.query?.sort && serviceResource(String(req.query.sort), true);
            if (sorted && !canView(access, sorted)) blocked.push('sort');
            if (blocked.length) return forbidden('Podle skrytého pole nelze filtrovat ani řadit.', blocked);
        }
        return null;
    }
    if (resource && !canEdit(access, resource)) {
        return forbidden('Vaše skupina nemá oprávnění tyto údaje měnit.', [resource]);
    }
    if (/^\/api\/v1\/portfolio(\/|$)/.test(path) && !canEdit(access, 'portfolio_group_code')) {
        return forbidden('Vaše skupina nemá oprávnění tyto údaje měnit.', ['portfolio_group_code']);
    }
    return null;
}

/** Runs the endpoint check and installs the response filter. Returns false when it answered. */
function applyAccess(req, res, access) {
    req.access = access;
    if (access === UNRESTRICTED) return true;
    const problem = checkRequest(req, access);
    if (problem) {
        res.status(problem.status).json(problem.body);
        return false;
    }
    const path = String(req.originalUrl || '').split('?')[0];
    if (path.startsWith('/api/v1/auth/') || path.startsWith('/api/v1/mcp')) return true;
    const options = {
        strict: path.startsWith('/api/v1/services'),
        c3: /^\/api\/v1\/(taxonomy|capabilities|spirals|search)(\/|$)/.test(path),
    };
    const json = res.json.bind(res);
    res.json = (body) => json(res.statusCode < 400 ? filterResponse(body, access, options) : body);
    return true;
}

// ── Writing: service fields ─────────────────────────────────────────────────

const EDIT_IGNORED = new Set(['service_id', 'expected_updated_at', '_mode']);
const isEmpty = (value) => value === undefined || value === null || value === '' || value === false
    || (Array.isArray(value) && value.length === 0);
const normalizeForCompare = (value) => {
    if (isEmpty(value)) return '';
    return typeof value === 'object' ? JSON.stringify(value) : String(value);
};

/**
 * Splits a service patch by permission. Forms send every field, so values that
 * are unchanged — or empty only because the user cannot see them — are dropped
 * instead of being refused (and instead of erasing the stored value).
 */
function restrictServicePatch(body, existing, access) {
    if (!access.edit[SERVICE_SCOPE] && !access.view[SERVICE_SCOPE]) return { patch: body, denied: [] };
    const patch = {};
    const denied = [];
    for (const [key, value] of Object.entries(body)) {
        const resource = key === 'title' ? 'title' : serviceResource(key, true) ?? 'extended_data';
        if (EDIT_IGNORED.has(key)) { patch[key] = value; continue; }
        if (canEdit(access, resource) && (resource === 'title' || canView(access, resource))) { patch[key] = value; continue; }
        const unchanged = existing && normalizeForCompare(value) === normalizeForCompare(existing[key]);
        if (unchanged || isEmpty(value)) continue;
        denied.push(key);
    }
    return { patch, denied };
}

/** Express guard: administrator, or an editor whose group maintains the table. */
function canEditRef(resolveResource) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ error: 'Není přihlášen' });
        const resource = typeof resolveResource === 'function' ? resolveResource(req) : resolveResource;
        if (req.user.role === 'admin' || (req.user.role === 'editor' && accessOf(req).refs.has(resource))) return next();
        return res.status(403).json({ error: 'Číselník může upravovat administrátor nebo editor, jehož skupina k tomu má oprávnění.' });
    };
}

module.exports = {
    SERVICE_SCOPE,
    C3_SCOPE,
    SERVICE_RESOURCES: Object.freeze(Object.keys(SERVICE_FIELDS)),
    UNRESTRICTED,
    accessOf,
    buildAccess,
    canView,
    canEdit,
    describeAccess,
    filterResponse,
    checkRequest,
    applyAccess,
    restrictServicePatch,
    canEditRef,
};
