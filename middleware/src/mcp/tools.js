'use strict';
/**
 * MCP tools. Every tool calls the public REST API as the owner of the token, so
 * roles, group permissions, validation, the publish gate and the audit log are
 * the same as in the web application. Nothing here reads the database.
 */

const { z } = require('zod');

const READ = { readOnlyHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

const serviceId = z.string().regex(/^[A-Za-z0-9_.-]{2,50}$/).describe('Service ID, e.g. DEMO-PIS-001');
const limit = z.number().int().min(1).max(100).default(25);
const offset = z.number().int().min(0).default(0);
const stage = z.enum(['draft', 'design', 'active', 'retiring', 'retired']);
const date = z.iso.date().describe('ISO date, YYYY-MM-DD');
const path = encodeURIComponent;

function pick(source, keys) {
    return Object.fromEntries(keys.filter((key) => source?.[key] !== undefined).map((key) => [key, source[key]]));
}

const LIST_FIELDS = [
    'service_id', 'title', 'short_description', 'service_type', 'lifecycle_stage_code', 'portfolio_code', 'service_owner',
    'completeness_score', 'requestable', 'review_due_at', 'primary_capability_title', 'updated_at',
];

const DUPLICATED_FIELDS = new Set(['business_view', 'technical_view', 'primary_offering']);

/** Service record without empty values and duplicated views, to keep the answer short. */
function compactService(service) {
    return Object.fromEntries(Object.entries(service).filter(([key, value]) =>
        !DUPLICATED_FIELDS.has(key) && value !== null && value !== '' && !(Array.isArray(value) && value.length === 0)));
}

const editableFields = {
    title: z.string().min(2).max(255),
    summary: z.string().max(2000).describe('Short description'),
    detailed_description: z.string().max(20000),
    service_type: z.enum(['CF', 'CFS', 'ES', 'SS', 'MS', 'AS']),
    portfolio_group_code: z.string().max(100),
    service_line_code: z.string().max(100),
    consumer_value: z.string().max(5000).describe('Value for the consumer'),
    scope_text: z.string().max(10000),
    exclusions: z.string().max(10000),
    requestable: z.boolean(),
    request_channel_type: z.string().max(100),
    request_channel_url: z.url().max(1000),
    review_due_at: date,
    sla_availability: z.number().min(0).max(100).describe('Availability in percent'),
    sla_restoration: z.number().min(0).describe('Restoration time in hours'),
    sla_delivery: z.number().min(0).describe('Delivery time in days'),
};
const optional = (shape) => Object.fromEntries(Object.entries(shape).map(([key, type]) => [key, type.optional()]));

/** { name, title, description, input, write, run(api, args) } */
const TOOLS = [
    {
        name: 'search',
        title: 'Search',
        description: 'Full-text search over services, capabilities, C3 entities and governance records. Use it when the exact ID is unknown.',
        input: { query: z.string().min(2).max(200), limit: z.number().int().min(1).max(25).default(10) },
        run: async (api, args) => {
            const body = await api.get('/search/global', { q: args.query, limit: args.limit });
            return {
                groups: (body.groups ?? [])
                    .filter((group) => !['pages', 'help'].includes(group.key) && group.items?.length)
                    .map((group) => ({ group: group.key, items: group.items.map((item) => pick(item, ['code', 'title', 'description', 'status', 'href'])) })),
            };
        },
    },
    {
        name: 'list_services',
        title: 'List services',
        description: 'Lists catalogue services with optional filters. `readiness` is based on record completeness; for the publish gate use get_service_readiness.',
        input: {
            search: z.string().max(200).optional(),
            stage: stage.optional().describe('Lifecycle stage'),
            owner: z.string().max(200).optional().describe('Part of the owner name or e-mail'),
            portfolio_code: z.string().max(100).optional(),
            readiness: z.enum(['ready', 'warning', 'blocked', 'missing_owner', 'missing_capability', 'missing_request']).optional(),
            review_due: z.enum(['overdue', 'missing', 'next_30', 'next_90']).optional(),
            sort: z.enum(['title', 'service_id', 'updated_at']).default('title'),
            page: z.number().int().min(1).default(1),
            limit,
        },
        run: async (api, { stage: lifecycle, ...args }) => {
            const body = await api.get('/services', { ...args, lifecycle_stage_code: lifecycle });
            return { total: body.total, page: body.page, limit: body.limit, items: body.items.map((item) => pick(item, LIST_FIELDS)) };
        },
    },
    {
        name: 'get_service',
        title: 'Get service',
        description: 'Full record of one service including offerings, SLA, support model and relations. `updated_at` is needed for update_service.',
        input: { service_id: serviceId },
        run: async (api, args) => compactService(await api.get(`/services/${path(args.service_id)}`)),
    },
    {
        name: 'get_service_impact',
        title: 'Get service impact',
        description: 'Services affected when the given service fails (everything that depends on it, directly or through other services).',
        input: { service_id: serviceId, depth: z.number().int().min(1).max(10).default(5) },
        run: (api, args) => api.get(`/services/${path(args.service_id)}/impact`, { depth: args.depth }),
    },
    {
        name: 'get_service_readiness',
        title: 'Get service readiness',
        description: 'Publish gate of one service: which rules pass or fail, what blocks publication and how to fix it.',
        input: { service_id: serviceId },
        run: async (api, args) => {
            const body = await api.get(`/readiness/services/${path(args.service_id)}`);
            return {
                ...pick(body, ['service_id', 'title', 'lifecycle_stage_code', 'is_publishable', 'blockers', 'warnings']),
                rules: (body.rules ?? []).map((rule) => pick(rule, ['rule_key', 'title', 'status', 'severity', 'blocking', 'howto_text'])),
            };
        },
    },
    {
        name: 'readiness_summary',
        title: 'Readiness summary',
        description: 'Counts of blocked and ready services, with the services that do not pass the publish gate.',
        input: { stage: stage.optional(), owner: z.string().max(200).optional(), limit, offset },
        run: async (api, args) => {
            const body = await api.get('/readiness/summary', { lifecycle: args.stage, owner: args.owner, limit: args.limit, offset: args.offset });
            const brief = (item) => pick(item, ['service_id', 'title', 'blockers', 'warnings']);
            return { counts: body.counts, blocked: body.groups.blockers.map(brief), with_warnings: body.groups.warnings.map(brief) };
        },
    },
    {
        name: 'list_reviews',
        title: 'List governance reviews',
        description: 'Governance reviews, newest due first. Filter by service, status or overdue.',
        input: {
            service_id: serviceId.optional(),
            status: z.enum(['pending', 'in_review', 'approved', 'rejected', 'deferred', 'cancelled']).optional(),
            overdue: z.boolean().optional(),
            limit,
            offset,
        },
        run: (api, args) => api.get('/governance/reviews', args),
    },
    {
        name: 'list_decisions',
        title: 'List governance decisions',
        description: 'Recorded governance decisions with their rationale.',
        input: { service_id: serviceId.optional(), limit, offset },
        run: (api, args) => api.get('/governance/decisions', args),
    },
    {
        name: 'list_portfolios',
        title: 'List portfolios',
        description: 'Capability portfolios with service counts, overdue reviews and capability gaps.',
        input: {},
        run: (api) => api.get('/portfolio'),
    },
    {
        name: 'capability_coverage',
        title: 'Capability coverage',
        description: 'How services cover C3/FMN capabilities. `view` selects coverage, gaps or overlaps. Needs the C3 module.',
        input: {
            view: z.enum(['coverage', 'gaps', 'overlaps']).default('coverage'),
            spiral: z.string().max(80).optional().describe('e.g. Spiral_7'),
            limit,
            offset,
        },
        run: (api, { view, ...args }) => api.get(`/capabilities/${view}`, args),
    },
    {
        name: 'create_service',
        title: 'Create service',
        description: 'Creates a service as a draft. Publishing is a separate step (update_service with stage "active") and passes the publish gate.',
        write: true,
        input: {
            service_id: serviceId,
            ...optional(editableFields),
            title: editableFields.title,
            service_type: editableFields.service_type,
        },
        run: async (api, args) => pick(await api.post('/services', { ...args, lifecycle_stage_code: 'draft' }), LIST_FIELDS),
    },
    {
        name: 'update_service',
        title: 'Update service',
        description: 'Changes the given fields of a service. Pass `expected_updated_at` from get_service: the change is refused when someone else edited the record meanwhile.',
        write: true,
        input: {
            service_id: serviceId,
            expected_updated_at: z.string().describe('updated_at returned by get_service'),
            stage: stage.optional().describe('New lifecycle stage; "active" publishes the service'),
            ...optional(editableFields),
        },
        run: async (api, { service_id: id, stage: lifecycle, ...changes }) => pick(await api.put(`/services/${path(id)}`, {
            ...changes,
            ...(lifecycle ? { lifecycle_stage_code: lifecycle } : {}),
        }), LIST_FIELDS),
    },
    {
        name: 'set_service_owner',
        title: 'Set service owner',
        description: 'Assigns the accountable owner of a service and closes the previous assignment.',
        write: true,
        input: {
            service_id: serviceId,
            name: z.string().min(2).max(200),
            email: z.email().optional(),
            organization: z.string().max(200).optional(),
        },
        run: (api, args) => api.put(`/services/${path(args.service_id)}/roles`, {
            roleCode: 'service_owner', displayName: args.name, email: args.email ?? null, orgName: args.organization ?? null,
        }),
    },
    {
        name: 'add_relation',
        title: 'Add relation',
        description: 'Adds a relation between two services. For depends_on the first service needs the second one.',
        write: true,
        input: {
            from_service_id: serviceId,
            to_service_id: serviceId,
            relation_type: z.enum(['depends_on', 'prerequisite', 'underlying', 'provided_by', 'replaces', 'related_to']).default('depends_on'),
            note: z.string().max(2000).optional(),
        },
        run: (api, { note, ...args }) => api.post('/relations', { ...args, relation_note: note ?? null }),
    },
    {
        name: 'create_review',
        title: 'Create governance review',
        description: 'Opens a governance review of a service.',
        write: true,
        input: {
            service_id: serviceId,
            review_type: z.string().min(2).max(80).describe('e.g. publish_readiness'),
            assigned_to: z.string().max(255).optional(),
            due_at: date.optional(),
        },
        run: (api, args) => api.post('/governance/reviews', args),
    },
    {
        name: 'record_decision',
        title: 'Record governance decision',
        description: 'Records a governance decision. It is permanent evidence, so state the decision of the responsible person, not your own.',
        write: true,
        input: {
            service_id: serviceId,
            decision_type: z.enum(['publish', 'lifecycle', 'other']),
            decision: z.enum(['approved', 'rejected', 'deferred', 'cancelled']),
            rationale: z.string().min(5).max(4000),
        },
        run: (api, args) => api.post('/governance/decisions', args),
    },
].map((tool) => ({ write: false, ...tool, annotations: tool.write ? WRITE : READ }));

module.exports = { TOOLS };
