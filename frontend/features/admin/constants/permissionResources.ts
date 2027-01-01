/**
 * Resources of group permissions. The server enforces the same names
 * (middleware/src/services/access.service.js); labels are `access.resource.<key>`.
 */
const SERVICE_EDIT = [
  'title', 'short_description', 'description', 'service_type_code', 'service_status_code', 'portfolio_group_code', 'service_line_code',
  'organizational_element_code', 'global_service_group_code', 'service_url', 'domains', 'scope_text', 'exclusions', 'customer_type',
  'request_access', 'pricing_variants', 'availability_pct', 'sla', 'relations', 'ownership', 'c3_mapping', 'governance',
  'operational_notes_raw', 'extended_data',
]

export const PERMISSION_SECTIONS = [
  { scope: 'service_catalogue', permission: 'view_column', resources: [...SERVICE_EDIT, 'completeness_score', 'audit_history'] },
  { scope: 'service_catalogue', permission: 'edit_column', resources: SERVICE_EDIT },
  {
    scope: 'service_catalogue',
    permission: 'edit_ref',
    resources: [
      'ref_ServiceStatus', 'ref_ServiceType', 'ref_PortfolioGroup', 'ref_ServiceLine', 'ref_NetworkDomain',
      'ref_RelationType', 'ref_SupportWindow', 'ref_OrganizationalElement',
    ],
  },
  {
    scope: 'c3_taxonomy',
    permission: 'view_column',
    resources: [
      'c3_name', 'c3_domain', 'c3_level', 'c3_type', 'c3_parent_uuid', 'is_primary', 'sync_status',
      'last_synced_at', 'modification_date', 'revised', 'notes',
    ],
  },
] as const

/** Names used by earlier versions. */
const RENAMED: Record<string, string> = { service_id: 'title', c3_uuid: 'c3_name', notes_json: 'extended_data' }

/** Keys `scope|permission|resource` of the stored permissions that this version supports. */
export function supportedPermissionKeys(permissions: ReadonlyArray<{ scope: string; permission: string; resource: string }>) {
  const supported = new Set(PERMISSION_SECTIONS.flatMap((section) =>
    section.resources.map((resource) => `${section.scope}|${section.permission}|${resource}`)))
  return permissions
    .map(({ scope, permission, resource }) => `${scope}|${permission}|${RENAMED[resource] ?? resource}`)
    .filter((key) => supported.has(key))
}
