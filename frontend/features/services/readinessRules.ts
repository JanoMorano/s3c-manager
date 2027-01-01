/** Readiness rules with a translation, the editor section and the group resource that fix each of them. */
const RESOURCE: Record<string, string> = {
  service_has_owner: 'ownership',
  service_has_offering: 'request_access',
  service_has_lifecycle_stage: 'service_status_code',
  service_has_primary_capability_mapping: 'c3_mapping',
  service_has_complete_primary_capability: 'c3_mapping',
  service_has_sla: 'sla',
  service_has_dependency_classification: 'relations',
  service_has_relations: 'relations',
  service_has_review_date: 'governance',
  requestable_service_has_pricing: 'request_access',
};

const EDITOR_SECTION: Record<string, string> = {
  service_has_owner: 'ownership',
  service_has_offering: 'offerings',
  service_has_lifecycle_stage: 'identity',
  service_has_primary_capability_mapping: 'c3mapping',
  service_has_complete_primary_capability: 'c3mapping',
  service_has_sla: 'availability',
  service_has_dependency_classification: 'relationships',
  service_has_relations: 'relationships',
  service_has_review_date: 'readiness-governance',
  requestable_service_has_pricing: 'offerings',
};

export const ruleResource = (rule: string) => RESOURCE[rule] ?? 'extended_data';

export const isKnownRule = (rule: string) => rule in EDITOR_SECTION;

export function ruleFixHref(serviceId: string, rule: string) {
  return `/services/${encodeURIComponent(serviceId)}/edit#${EDITOR_SECTION[rule] ?? 'readiness-governance'}`;
}
