/** Pure rules of the service ↔ capability map; shared by both views and covered by unit tests. */

export type MappingRole = 'primary' | 'supporting';

export interface MapCapability { uuid: string; code: string | null; title: string; group_title: string | null; is_complete: boolean | null }
export interface MapService { service_id: string; title: string; lifecycle_stage_code: string | null }
export interface ServiceMapData {
  capabilities: MapCapability[];
  services: MapService[];
  mappings: Array<{ service_id: string; c3_uuid: string; mapping_role: MappingRole }>;
  dependencies: Array<{ from_service_id: string; to_service_id: string }>;
}
/** service_id → capability uuid → role */
export type Roles = ReadonlyMap<string, ReadonlyMap<string, MappingRole>>;
export interface RoleChange { service_id: string; c3_uuid: string; from: MappingRole | null; to: MappingRole | null }
export type CapabilityState = 'covered' | 'limited' | 'no_active' | 'down' | 'gap';
export type MoveProblem = 'active_needs_primary' | 'incomplete';

export function toRoles(data: ServiceMapData): Roles {
  const roles = new Map<string, Map<string, MappingRole>>();
  for (const { service_id, c3_uuid, mapping_role } of data.mappings) {
    if (!roles.has(service_id)) roles.set(service_id, new Map());
    roles.get(service_id)!.set(c3_uuid, mapping_role);
  }
  return roles;
}

export function primaryOf(roles: Roles, serviceId: string): string | null {
  for (const [uuid, role] of roles.get(serviceId) ?? []) if (role === 'primary') return uuid;
  return null;
}

export interface Move {
  service: MapService;
  /** Capability the service is taken from; without it the link is added. */
  from: string | null;
  /** null removes the link. */
  to: MapCapability | null;
  role: MappingRole;
}

/** Applies one move, or says why it is not allowed. A service has one main capability, so a new one replaces it. */
export function applyMove(roles: Roles, { service, from, to, role }: Move): { roles: Roles } | { problem: MoveProblem } {
  const before = primaryOf(roles, service.service_id);
  const own = new Map(roles.get(service.service_id));
  if (from && from !== to?.uuid) own.delete(from);
  if (to) {
    if (role === 'primary') for (const [uuid, current] of own) if (current === 'primary') own.delete(uuid);
    own.set(to.uuid, role);
  }
  const next = new Map(roles).set(service.service_id, own);
  const after = primaryOf(next, service.service_id);
  if (service.lifecycle_stage_code === 'active') {
    if (before && !after) return { problem: 'active_needs_primary' };
    if (to && after === to.uuid && before !== after && to.is_complete === false) return { problem: 'incomplete' };
  }
  return { roles: next };
}

export function diffRoles(before: Roles, after: Roles): RoleChange[] {
  const changes: RoleChange[] = [];
  for (const service_id of new Set([...before.keys(), ...after.keys()])) {
    const old = before.get(service_id);
    const now = after.get(service_id);
    for (const c3_uuid of new Set([...(old?.keys() ?? []), ...(now?.keys() ?? [])])) {
      const from = old?.get(c3_uuid) ?? null;
      const to = now?.get(c3_uuid) ?? null;
      if (from !== to) changes.push({ service_id, c3_uuid, from, to });
    }
  }
  return changes;
}

/** The switched-off services and everything that depends on them. */
export function affectedServices(down: ReadonlySet<string>, dependencies: ServiceMapData['dependencies']): Set<string> {
  const affected = new Set(down);
  for (let size = -1; size !== affected.size;) {
    size = affected.size;
    for (const { from_service_id, to_service_id } of dependencies) if (affected.has(to_service_id)) affected.add(from_service_id);
  }
  return affected;
}

/** Only active services with the main role cover a capability. */
export function capabilityState(main: MapService[], affected: ReadonlySet<string>): CapabilityState {
  const active = main.filter((service) => service.lifecycle_stage_code === 'active');
  if (active.length === 0) return main.length > 0 ? 'no_active' : 'gap';
  const working = active.filter((service) => !affected.has(service.service_id));
  if (working.length === 0) return 'down';
  return working.length < active.length ? 'limited' : 'covered';
}
