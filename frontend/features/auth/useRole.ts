'use client';

import { useEffect, useState } from 'react';
import { AUTH_STATE_EVENT, restoreAuthSession, type AuthSnapshot } from './authStore';
import { hasRoleAccess } from './roles';

/** Signed-in user, kept in step with sign-in, sign-out and changes in another tab. */
export function useAuthSnapshot() {
  const [snapshot, setSnapshot] = useState<AuthSnapshot | null>(null);
  useEffect(() => {
    let cancelled = false;
    const sync = async () => {
      const restored = await restoreAuthSession();
      if (!cancelled) setSnapshot(restored);
    };
    void sync();
    window.addEventListener(AUTH_STATE_EVENT, sync);
    window.addEventListener('focus', sync);
    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_STATE_EVENT, sync);
      window.removeEventListener('focus', sync);
    };
  }, []);
  return snapshot;
}

/** Role of the signed-in user and, for restricted groups, which service resources they may see or edit. */
export function useRole() {
  const snapshot = useAuthSnapshot();
  const role = snapshot?.role ?? null;
  const canEdit = hasRoleAccess(role, 'editor');
  const allowed = (kind: 'view' | 'edit', resource: string) => {
    const resources = snapshot?.access?.[kind].service_catalogue;
    return !resources || resources.includes(resource);
  };
  return {
    role,
    canEdit,
    isAdmin: hasRoleAccess(role, 'admin'),
    canSee: (resource: string) => allowed('view', resource),
    canChange: (resource: string) => canEdit && allowed('edit', resource),
  };
}
