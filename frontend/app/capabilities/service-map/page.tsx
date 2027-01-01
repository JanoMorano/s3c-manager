'use client';

import { Suspense, useDeferredValue, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import PageHeader from '@/app/components/PageHeader';
import { useT } from '@/app/i18n/useI18n';
import { useRole } from '@/features/auth/useRole';
import { CanvasView } from '@/features/serviceMap/CanvasView';
import { MapView } from '@/features/serviceMap/MapView';
import { useServiceMap } from '@/features/serviceMap/useServiceMap';
import styles from '@/features/serviceMap/serviceMap.module.css';

const PAGE_SIZE = 40;
const COVERAGE = ['all', 'mapped', 'gap'] as const;
type Coverage = typeof COVERAGE[number];

function ServiceMap() {
  const t = useT();
  const router = useRouter();
  const view = useSearchParams()?.get('view') === 'canvas' ? 'canvas' : 'map';
  const { canChange } = useRole();
  const editable = canChange('c3_mapping');
  const map = useServiceMap();
  const { data, roles, changes, steps, message } = map;
  const [search, setSearch] = useState('');
  const [group, setGroup] = useState('');
  const [coverage, setCoverage] = useState<Coverage>('all');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [showSteps, setShowSteps] = useState(false);
  const query = useDeferredValue(search.trim().toLocaleLowerCase());

  const groups = useMemo(() => [...new Set((data?.capabilities ?? []).map((item) => item.group_title).filter((title): title is string => Boolean(title)))].sort(), [data]);

  const visible = useMemo(() => {
    const services = data?.services ?? [];
    const hit = (...texts: Array<string | null>) => !query || texts.some((text) => text?.toLocaleLowerCase().includes(query));
    const hitServices = new Set(services.filter((service) => hit(service.title, service.service_id)).map((service) => service.service_id));
    const users = new Map<string, string[]>();
    for (const [serviceId, own] of roles) for (const uuid of own.keys()) users.set(uuid, [...(users.get(uuid) ?? []), serviceId]);

    const capabilities = (data?.capabilities ?? [])
      .filter((item) => !group || item.group_title === group)
      .filter((item) => coverage === 'all' || (coverage === 'mapped') === Boolean(users.get(item.uuid)?.length))
      .filter((item) => hit(item.title, item.code) || Boolean(query && users.get(item.uuid)?.some((serviceId) => hitServices.has(serviceId))))
      // Capabilities with services first, so that the picture starts with what is known.
      .sort((a, b) => Number(!users.get(a.uuid)?.length) - Number(!users.get(b.uuid)?.length));
    const shown = capabilities.slice(0, limit);
    const shownIds = new Set(shown.map((item) => item.uuid));
    const unassigned = services.filter((service) => !roles.get(service.service_id)?.size && hitServices.has(service.service_id));
    const connected = services.filter((service) => [...(roles.get(service.service_id)?.keys() ?? [])].some((uuid) => shownIds.has(uuid)));
    return {
      shown,
      total: capabilities.length,
      unassigned: unassigned.slice(0, limit),
      unassignedTotal: unassigned.length,
      canvasServices: [...connected, ...unassigned.slice(0, limit)],
    };
  }, [data, roles, query, group, coverage, limit]);

  if (map.error) return <main className={styles.shell}><p className={styles.problem} role="alert">{t('service_map.load_failed')}</p></main>;
  if (!data) return <main className={styles.shell}><p>{t('common.loading')}</p></main>;
  const more = visible.total - visible.shown.length + visible.unassignedTotal - visible.unassigned.length;

  return (
    <main className={styles.shell}>
      <PageHeader title={t('service_map.title')} purpose={t('service_map.lead')} />
      <div className={styles.toolbar}>
        <div className={styles.switch} role="group" aria-label={t('service_map.view')}>
          {(['map', 'canvas'] as const).map((item) => (
            <button key={item} type="button" aria-pressed={view === item} onClick={() => router.replace(item === 'map' ? '/capabilities/service-map' : '/capabilities/service-map?view=canvas', { scroll: false })}>
              {t(`service_map.view.${item}`)}
            </button>
          ))}
        </div>
        <input type="search" aria-label={t('service_map.search')} placeholder={t('service_map.search')} value={search} onChange={(event) => setSearch(event.target.value)} />
        {groups.length > 1 && (
          <select aria-label={t('service_map.group')} value={group} onChange={(event) => setGroup(event.target.value)}>
            <option value="">{t('service_map.group_all')}</option>
            {groups.map((title) => <option key={title}>{title}</option>)}
          </select>
        )}
        <select aria-label={t('service_map.coverage')} value={coverage} onChange={(event) => setCoverage(event.target.value as Coverage)}>
          {COVERAGE.map((item) => <option key={item} value={item}>{t(`service_map.coverage.${item}`)}</option>)}
        </select>
      </div>

      {visible.total === 0 && visible.unassignedTotal === 0
        ? <p className={styles.hint}>{t(data.capabilities.length ? 'service_map.nothing_found' : 'service_map.no_capabilities')}</p>
        : view === 'map'
          ? <MapView capabilities={visible.shown} services={data.services} roles={roles} unassigned={visible.unassigned} canChange={editable} onMove={map.move} />
          : <CanvasView data={data} capabilities={visible.shown} services={visible.canvasServices} roles={roles} canChange={editable} onMove={map.move} />}
      {more > 0 && <button type="button" className={`${styles.button} ${styles.more}`} onClick={() => setLimit(limit + PAGE_SIZE)}>{t('service_map.more', { count: String(more) })}</button>}

      {editable && (changes.length > 0 || message) && (
        <aside className={styles.draft} aria-label={t('service_map.draft')}>
          {showSteps && steps.length > 0 && <ol>{steps.map((step, index) => <li key={index}>{step.text}</li>)}</ol>}
          <div>
            <p role={message?.tone === 'problem' ? 'alert' : 'status'} className={message?.tone === 'problem' ? styles.problem : undefined}>{message?.text}</p>
            {steps.length > 0 && <button type="button" className={styles.linkButton} aria-expanded={showSteps} onClick={() => setShowSteps(!showSteps)}>{t('service_map.draft_count', { count: String(steps.length) })}</button>}
            {steps.length === 0 && <button type="button" className={styles.button} onClick={() => map.setMessage(null)}>{t('common.close')}</button>}
            {steps.length > 0 && (
              <>
                <button type="button" className={styles.button} disabled={map.saving} onClick={() => { void map.discard(); }}>{t('service_map.discard')}</button>
                <button type="button" className={styles.button} disabled={map.saving} onClick={map.undo}>{t('service_map.undo')}</button>
                <button type="button" className={styles.primaryButton} disabled={map.saving || changes.length === 0} onClick={() => { void map.save(); }}>{t('common.save')}</button>
              </>
            )}
          </div>
        </aside>
      )}
    </main>
  );
}

export default function ServiceMapPage() {
  return <Suspense><ServiceMap /></Suspense>;
}
