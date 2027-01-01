'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { useI18n } from '@/app/i18n/useI18n';
import { apiFetch } from '@/features/services/api/services.api';
import { applyMove, diffRoles, toRoles, type Move, type Roles, type ServiceMapData } from './model';

interface Step { text: string; before: Roles }

/** Loaded map with a local draft: moves are collected and saved together. */
export function useServiceMap() {
  const { t, locale } = useI18n();
  const { data, error, mutate } = useSWR<ServiceMapData>('/api/v1/capabilities/service-map', apiFetch, { revalidateOnFocus: false });
  const saved = useMemo(() => (data ? toRoles(data) : new Map() as Roles), [data]);
  const [draft, setDraft] = useState<Roles | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'problem' } | null>(null);
  const [saving, setSaving] = useState(false);
  const roles = draft ?? saved;
  const changes = useMemo(() => diffRoles(saved, roles), [saved, roles]);

  useEffect(() => {
    if (changes.length === 0) return undefined;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changes.length]);

  const move = useCallback((request: Move) => {
    const result = applyMove(roles, request);
    if ('problem' in result) {
      setMessage({ tone: 'problem', text: t(`service_map.errors.${result.problem}`, { service: request.service.title, capability: request.to?.title ?? '' }) });
      return;
    }
    if (diffRoles(roles, result.roles).length === 0) return;
    const text = request.to
      ? t(`service_map.step.${request.role}`, { service: request.service.title, capability: request.to.title })
      : t('service_map.step.removed', { service: request.service.title });
    setSteps((current) => [...current, { text, before: roles }]);
    setDraft(result.roles);
    setMessage({ tone: 'info', text });
  }, [roles, t]);

  const undo = useCallback(() => {
    const last = steps.at(-1);
    if (!last) return;
    setSteps(steps.slice(0, -1));
    setDraft(steps.length > 1 ? last.before : null);
    setMessage({ tone: 'info', text: t('service_map.undone', { step: last.text }) });
  }, [steps, t]);

  const discard = useCallback(async () => {
    setDraft(null);
    setSteps([]);
    setMessage(null);
    await mutate();
  }, [mutate]);

  const save = useCallback(async () => {
    setSaving(true);
    try {
      const response = await fetch('/api/v1/taxonomy/mapping', {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'Accept-Language': locale },
        body: JSON.stringify({ changes }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error ?? t('common.failed'));
      await mutate();
      setDraft(null);
      setSteps([]);
      setMessage({ tone: 'info', text: t('service_map.saved', { count: String(changes.length) }) });
    } catch (err) {
      setMessage({ tone: 'problem', text: err instanceof Error ? err.message : t('common.failed') });
    } finally {
      setSaving(false);
    }
  }, [changes, locale, mutate, t]);

  return { data, error, roles, changes, steps, message, setMessage, saving, move, undo, discard, save };
}
