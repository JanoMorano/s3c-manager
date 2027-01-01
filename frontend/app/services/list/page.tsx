/**
 * Service list: filters above a table.
 * URL-persisted filters: all state lives in search params so URLs are shareable.
 */
'use client';

import { useCallback, useEffect, useMemo, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useServices, usePortfolioGroups, useNetworkDomains, useCatalogQualitySummary } from '@/features/services/hooks/useServices';
import { ServiceListRow, ServiceListHeader } from '@/features/services/components/ServiceListRow';
import { authHeaders, buildListCsvExportUrl } from '@/features/services/api/services.api';
import type { SortField, SortOrder } from '@/features/services/api/services.api';
import { useRole } from '@/features/auth/useRole';
import { useT } from '@/app/i18n/useI18n';
import styles from './list.module.css';

const LIFECYCLE_OPTIONS = ['draft', 'live', 'deprecated', 'retired'] as const;
type LifecycleOption = typeof LIFECYCLE_OPTIONS[number];
const READINESS_OPTIONS = ['attention', 'blocked', 'warning', 'ready', 'missing_owner', 'missing_request', 'missing_capability'];

function isLifecycleOption(value: string): value is LifecycleOption {
  return LIFECYCLE_OPTIONS.includes(value as LifecycleOption);
}

function normalizeLifecycleFilter(value: string) {
  const normalized = value.trim().toLowerCase();
  if (['draft', 'planned', 'design', 'under_review', 'approved'].includes(normalized)) return 'draft';
  if (['live', 'active', 'published', 'production'].includes(normalized)) return 'live';
  if (['deprecated', 'retiring'].includes(normalized)) return 'deprecated';
  if (normalized === 'retired') return 'retired';
  return '';
}

// ── Inner component (needs Suspense boundary for useSearchParams) ─────────────
function ServiceList() {
  const t = useT();
  const router       = useRouter();
  const searchParams = useSearchParams();
  const { data: networkDomains }  = useNetworkDomains();
  const domainOptions = networkDomains?.map(d => d.code) ?? [];
  const getSearchParam = (key: string) => searchParams?.get(key) ?? null;

  // Read all filter state from URL params
  const search     = getSearchParam('search')    ?? '';
  const domainParam = getSearchParam('domain');
  const domains    = useMemo(() => domainParam ? domainParam.split(',') : [], [domainParam]);
  const owner      = getSearchParam('owner')     ?? '';
  const portfolio  = getSearchParam('portfolio') ?? '';
  const lifecycleParam = getSearchParam('lifecycle');
  const lifecycles = useMemo(() => Array.from(new Set(
    (lifecycleParam ? lifecycleParam.split(',') : [])
      .map(normalizeLifecycleFilter)
      .filter(isLifecycleOption),
  )), [lifecycleParam]);
  const readiness  = getSearchParam('readiness') ?? '';
  const reviewDue  = getSearchParam('review_due') ?? '';
  const requestableParam = getSearchParam('requestable') ?? '';
  const requestable = requestableParam === 'true' ? true : requestableParam === 'false' ? false : undefined;
  const sort      = (getSearchParam('sort')    ?? 'service_id') as SortField;
  const order     = (getSearchParam('order')   ?? 'ASC') as SortOrder;
  const page      = Math.max(1, Number(getSearchParam('page') ?? '1') || 1);
  const limit     = Math.min(200, Math.max(25, Number(getSearchParam('limit') ?? '50') || 50));

  const { data: portfolioGroups } = usePortfolioGroups();
  // Helper: push updated URL params
  const pushParams = useCallback((updates: Record<string, string | readonly string[] | undefined>) => {
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    for (const [key, value] of Object.entries(updates)) {
      if (!value || (Array.isArray(value) && value.length === 0)) {
        params.delete(key);
      } else {
        params.set(key, Array.isArray(value) ? value.join(',') : String(value));
      }
    }
    router.push(`/services/list?${params.toString()}`);
  }, [searchParams, router]);

  const clearAll = useCallback(() => {
    router.push('/services/list');
  }, [router]);

  // Build filter params for hook
  const params = useMemo(() => ({
    search:      search || undefined,
    domain:      domains.length    ? domains.join(',')    : undefined,
    owner:       owner || undefined,
    portfolio:   portfolio || undefined,
    lifecycle:   lifecycles.length ? lifecycles.join(',') : undefined,
    readiness:   readiness || undefined,
    reviewDue:   reviewDue || undefined,
    requestable,
    page,
    limit,
    sort,
    order,
  }), [domains, lifecycles, limit, order, owner, page, portfolio, readiness, requestable, reviewDue, search, sort]);

  const { data, isLoading, error } = useServices(params);
  const { data: qualityData } = useCatalogQualitySummary();
  const hasFilters = !!(domains.length || owner || portfolio || search || lifecycles.length || readiness || reviewDue || requestableParam);
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / limit));
  const { canEdit, canSee } = useRole();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const exportFilteredCsv = useCallback(async () => {
    setExportError(null);
    try {
      const response = await fetch(buildListCsvExportUrl(params), { credentials: 'include', headers: authHeaders() });
      if (!response.ok) {
        const requestId = response.headers.get('x-request-id');
        throw new Error(`${t('service_list.export_failed')} ${response.status}${requestId ? ` (${requestId})` : ''}`);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `service-catalogue-filtered-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : t('service_list.export_failed'));
    }
  }, [params, t]);

  const quality = qualityData?.item;
  const chips = [
    { key: 'missing_owner', label: 'service_list.chip.missing_owner', count: quality?.missing_owner_count, resource: 'completeness_score', tone: styles.chipBad, updates: { readiness: 'missing_owner', review_due: undefined }, active: readiness === 'missing_owner' },
    { key: 'overdue', label: 'service_list.chip.overdue', count: quality?.overdue_review_count, resource: 'governance', tone: styles.chipWarn, updates: { review_due: 'overdue', readiness: undefined }, active: reviewDue === 'overdue' },
    { key: 'missing_request', label: 'service_list.chip.missing_request', count: quality?.missing_request_channel_count, resource: 'completeness_score', tone: '', updates: { readiness: 'missing_request', review_due: undefined }, active: readiness === 'missing_request' },
    { key: 'missing_capability', label: 'service_list.chip.missing_capability', count: quality?.missing_capability_count, resource: 'completeness_score', tone: '', updates: { readiness: 'missing_capability', review_due: undefined }, active: readiness === 'missing_capability' },
  ].filter((chip) => canSee(chip.resource) && (chip.active || (chip.count ?? 0) > 0));
  const setFilter = (key: string) => (value: string | undefined) => pushParams({ [key]: value || undefined, page: undefined });
  const activeFilters = [portfolio, owner, lifecycles.length, readiness, domains.length].filter(Boolean).length;

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t('service_list.title')}</h1>
        {canEdit && (
          <button type="button" className={styles.secondary} disabled={!data?.total} onClick={() => { void exportFilteredCsv(); }}>
            {t('service_list.export')}
          </button>
        )}
      </header>

      <div className={styles.filters}>
        <DebouncedInput label={t('service_list.search')} value={search} onCommit={setFilter('search')} className={styles.search} />
        <button
          type="button"
          className={styles.filterToggle}
          aria-expanded={filtersOpen}
          aria-controls="service-filters"
          onClick={() => setFiltersOpen((value) => !value)}
        >
          {t('service_list.filters')}{activeFilters ? ` (${activeFilters})` : ''}
        </button>
        <div id="service-filters" className={`${styles.filterSet} ${filtersOpen ? styles.filterSetOpen : ''}`}>
          {canSee('portfolio_group_code') && <FilterSelect
            label={t('service_list.portfolio')}
            value={portfolio}
            onChange={setFilter('portfolio')}
            options={portfolioGroups?.map((group) => ({ value: group.code, label: group.name })) ?? []}
          />}
          {canSee('ownership') && <DebouncedInput label={t('service_list.owner')} value={owner} onCommit={setFilter('owner')} className={styles.owner} />}
          {canSee('service_status_code') && <FilterSelect
            label={t('service_list.lifecycle')}
            value={lifecycles.join(',')}
            onChange={setFilter('lifecycle')}
            options={[
              ...LIFECYCLE_OPTIONS.map((value) => ({ value: value as string, label: t(`service_detail.lifecycle.${value}`) })),
              { value: 'deprecated,retired', label: t('service_list.ending') },
            ]}
          />}
          {canSee('completeness_score') && <FilterSelect
            label={t('service_list.completeness')}
            value={readiness}
            onChange={setFilter('readiness')}
            options={READINESS_OPTIONS.map((value) => ({ value, label: t(`service_list.readiness.${value}`) }))}
          />}
          {canSee('domains') && <FilterSelect
            label={t('service_list.domain')}
            value={domains.join(',')}
            onChange={setFilter('domain')}
            options={domainOptions.map((value) => ({ value, label: value }))}
          />}
        </div>
      </div>

      <div className={styles.chips}>
        <span className={styles.count} aria-live="polite">
          {isLoading ? t('common.loading') : error ? '' : t('service_list.count', { count: String(data?.total ?? 0) })}
        </span>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            className={`${styles.chip} ${chip.tone} ${chip.active ? styles.chipActive : ''}`}
            aria-pressed={chip.active}
            onClick={() => pushParams(chip.active ? { readiness: undefined, review_due: undefined, page: undefined } : { ...chip.updates, page: undefined })}
          >
            {t(chip.label)}{chip.count != null ? ` ${chip.count}` : ''}
          </button>
        ))}
        {hasFilters && <button type="button" className={styles.clear} onClick={clearAll}>{t('service_list.clear')}</button>}
      </div>
      {exportError && <p className={styles.error} role="alert">{exportError}</p>}

      <div className={styles.table}>
        {error && <p className={styles.error} role="alert">{error instanceof Error && error.message ? error.message : t('service_list.load_failed')}</p>}
        {!isLoading && !error && (data?.items?.length ?? 0) === 0 && <p className={styles.state}>{t('service_list.empty')}</p>}
        {(data?.items?.length ?? 0) > 0 && (
          <ServiceListHeader
            sort={sort}
            order={order}
            onSort={(field) => pushParams(field === sort
              ? { order: order === 'ASC' ? 'DESC' : 'ASC', page: undefined }
              : { sort: field, order: 'ASC', page: undefined })}
          />
        )}
        {data?.items?.map((service) => <ServiceListRow key={service.service_id} service={service} />)}
      </div>

      {(data?.total ?? 0) > 25 && (
        <div className={styles.pagination}>
          <select value={String(limit)} onChange={(event) => pushParams({ limit: event.target.value, page: '1' })} aria-label={t('service_list.page_size')}>
            {[25, 50, 100, 200].map((size) => <option key={size} value={size}>{t('service_list.per_page', { count: String(size) })}</option>)}
          </select>
          <span>{t('service_list.page', { page: String(page), total: String(totalPages) })}</span>
          <button type="button" className={styles.secondary} disabled={page <= 1} onClick={() => pushParams({ page: String(page - 1) })}>{t('service_list.previous')}</button>
          <button type="button" className={styles.secondary} disabled={page >= totalPages} onClick={() => pushParams({ page: String(page + 1) })}>{t('service_list.next')}</button>
        </div>
      )}
    </div>
  );
}

export default function ServiceListPage() {
  return <Suspense><ServiceList /></Suspense>;
}

/** Commits after a pause, so that typing neither floods the history nor loses characters. */
function DebouncedInput({ label, value, onCommit, className }: {
  label: string; value: string; onCommit: (value: string) => void; className: string;
}) {
  const [draft, setDraft] = useState(value);
  const [committed, setCommitted] = useState(value);
  if (committed !== value) {
    setCommitted(value);
    setDraft(value);
  }
  useEffect(() => {
    if (draft === value) return;
    const timer = window.setTimeout(() => onCommit(draft), 350);
    return () => window.clearTimeout(timer);
  }, [draft, onCommit, value]);
  return <input type="search" className={className} placeholder={label} aria-label={label} value={draft} onChange={(event) => setDraft(event.target.value)} />;
}

function FilterSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (value: string) => void; options: Array<{ value: string; label: string }>;
}) {
  const t = useT();
  // A shared link may contain a combination that is not in the list.
  const custom = value && !options.some((option) => option.value === value);
  return (
    <select className={value ? styles.selectActive : undefined} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{label}: {t('service_list.any')}</option>
      {custom && <option value={value}>{value}</option>}
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}
