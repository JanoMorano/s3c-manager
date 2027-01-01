import { describe, expect, test } from 'vitest';
import { affectedServices, applyMove, capabilityState, diffRoles, primaryOf, toRoles, type MapCapability, type MapService, type Roles } from './model';

const active: MapService = { service_id: 'A', title: 'A', lifecycle_stage_code: 'active' };
const draft: MapService = { service_id: 'D', title: 'D', lifecycle_stage_code: 'draft' };
const cap = (uuid: string, is_complete = true): MapCapability => ({ uuid, code: null, title: uuid, group_title: null, is_complete });
const roles = toRoles({
  capabilities: [], services: [], dependencies: [],
  mappings: [
    { service_id: 'A', c3_uuid: 'x', mapping_role: 'primary' },
    { service_id: 'A', c3_uuid: 'y', mapping_role: 'supporting' },
    { service_id: 'D', c3_uuid: 'x', mapping_role: 'primary' },
  ],
});
const moved = (result: ReturnType<typeof applyMove>): Roles => {
  if ('problem' in result) throw new Error(result.problem);
  return result.roles;
};

describe('moves', () => {
  test('a new main capability replaces the previous one', () => {
    const next = moved(applyMove(roles, { service: active, from: null, to: cap('z'), role: 'primary' }));
    expect(primaryOf(next, 'A')).toBe('z');
    expect(diffRoles(roles, next)).toEqual([
      { service_id: 'A', c3_uuid: 'x', from: 'primary', to: null },
      { service_id: 'A', c3_uuid: 'z', from: null, to: 'primary' },
    ]);
  });

  test('a supporting link becomes the main one', () => {
    const next = moved(applyMove(roles, { service: active, from: 'y', to: cap('y'), role: 'primary' }));
    expect([...next.get('A')!]).toEqual([['y', 'primary']]);
  });

  test('an active service keeps a main capability', () => {
    expect(applyMove(roles, { service: active, from: 'x', to: null, role: 'primary' })).toEqual({ problem: 'active_needs_primary' });
    expect(applyMove(roles, { service: active, from: 'x', to: cap('x'), role: 'supporting' })).toEqual({ problem: 'active_needs_primary' });
    expect(moved(applyMove(roles, { service: draft, from: 'x', to: null, role: 'primary' })).get('D')!.size).toBe(0);
  });

  test('an incomplete capability cannot be the main one of an active service', () => {
    expect(applyMove(roles, { service: active, from: null, to: cap('z', false), role: 'primary' })).toEqual({ problem: 'incomplete' });
    expect('roles' in applyMove(roles, { service: active, from: null, to: cap('z', false), role: 'supporting' })).toBe(true);
    expect('roles' in applyMove(roles, { service: draft, from: null, to: cap('z', false), role: 'primary' })).toBe(true);
  });

  test('moving there and back leaves no change', () => {
    const there = moved(applyMove(roles, { service: draft, from: 'x', to: cap('y'), role: 'primary' }));
    expect(diffRoles(roles, moved(applyMove(there, { service: draft, from: 'y', to: cap('x'), role: 'primary' })))).toEqual([]);
  });
});

describe('outage', () => {
  const dependencies = [{ from_service_id: 'B', to_service_id: 'A' }, { from_service_id: 'C', to_service_id: 'B' }, { from_service_id: 'A', to_service_id: 'C' }];
  test('spreads to dependent services, cycles included', () => {
    expect([...affectedServices(new Set(['A']), dependencies)].sort()).toEqual(['A', 'B', 'C']);
    expect(affectedServices(new Set(), dependencies).size).toBe(0);
  });

  test('only active main services cover a capability', () => {
    const other = { ...active, service_id: 'B' };
    expect(capabilityState([], new Set())).toBe('gap');
    expect(capabilityState([draft], new Set())).toBe('no_active');
    expect(capabilityState([active, draft], new Set())).toBe('covered');
    expect(capabilityState([active, other], new Set(['A']))).toBe('limited');
    expect(capabilityState([active], new Set(['A']))).toBe('down');
  });
});
