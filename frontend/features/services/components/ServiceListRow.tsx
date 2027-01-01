/** One service in the list: Service | State | Owner | Completeness | Next step. */
import Link from '@/app/components/AppLink';
import { useT } from '@/app/i18n/useI18n';
import { useRole } from '@/features/auth/useRole';
import { cn } from '@/shared/utils/cn';
import type { ServiceListItem } from '../model/service.types';
import type { SortField, SortOrder } from '../api/services.api';
import { ruleFixHref, ruleResource } from '../readinessRules';
import styles from './ServiceListRow.module.css';

const LIFECYCLE: Record<string, 'draft' | 'live' | 'deprecated' | 'retired'> = {
  active: 'live', live: 'live', published: 'live', retiring: 'deprecated', deprecated: 'deprecated', retired: 'retired',
};

function hasC3Mapping(service: ServiceListItem) {
  if (service.has_c3_mapping != null) return service.has_c3_mapping === true || service.has_c3_mapping === 1;
  return (service.c3_mapping_count ?? 0) > 0;
}

/** First rule that the user can fix, or null. */
function firstGap(service: ServiceListItem, owner: string | null, canChange: (resource: string) => boolean) {
  const gaps: Array<[string, boolean]> = [
    ['service_has_owner', !owner],
    ['service_has_primary_capability_mapping', !hasC3Mapping(service)],
    ['service_has_sla', service.sla_availability == null && (service.completeness_score ?? 100) < 80],
  ];
  return gaps.find(([rule, missing]) => missing && canChange(ruleResource(rule)))?.[0] ?? null;
}

export function ServiceListRow({ service }: { service: ServiceListItem }) {
  const t = useT();
  const { canSee, canChange } = useRole();
  const score = service.completeness_score;
  const owner = service.service_owner ?? service.vlastnik ?? service.manager ?? null;
  const stage = LIFECYCLE[service.lifecycle_state ?? service.service_status ?? ''] ?? 'draft';
  const href = `/services/${encodeURIComponent(service.service_id)}`;
  const gap = stage !== 'retired' ? firstGap(service, owner, (resource) => canSee(resource) && canChange(resource)) : null;

  return (
    <div className={styles.row}>
      <div className={styles.service}>
        <Link href={href} className={styles.title}>{service.title}</Link>
        <span className={styles.meta}>{[service.service_id, service.service_type].filter(Boolean).join(' · ')}</span>
      </div>
      <div className={styles.state}>
        {canSee('service_status_code') ? (
          <>
            <span className={cn(styles.dot, styles[stage])} aria-hidden="true" />
            {t(`service_detail.lifecycle.${stage}`)}
          </>
        ) : '—'}
      </div>
      <div className={cn(styles.owner, !owner && canSee('ownership') && styles.missing)}>
        {owner ?? (canSee('ownership') ? t('service_list.no_owner') : '—')}
      </div>
      <div className={styles.score}>
        {score == null ? '—' : (
          <>
            <span className={styles.track} aria-hidden="true">
              <span className={cn(styles.fill, score >= 80 ? styles.good : styles.poor)} style={{ width: `${score}%` }} />
            </span>
            {Math.round(score)} %
          </>
        )}
      </div>
      <div className={styles.next}>
        <Link href={gap ? ruleFixHref(service.service_id, gap) : href}>{t(gap ? `readiness.fix.${gap}` : 'common.open')}</Link>
      </div>
    </div>
  );
}

export function ServiceListHeader({ sort, order, onSort }: { sort: SortField; order: SortOrder; onSort: (field: SortField) => void }) {
  const t = useT();
  const sortable = (field: SortField, label: string) => (
    <button type="button" className={cn(styles.sort, sort === field && styles.sorted)} onClick={() => onSort(field)}>
      {t(label)}{sort === field ? (order === 'ASC' ? ' ↑' : ' ↓') : ''}
    </button>
  );
  return (
    <div className={cn(styles.row, styles.header)}>
      <div>{sortable('title', 'service_list.column.service')}</div>
      <div>{sortable('service_status', 'service_list.column.state')}</div>
      <div>{t('service_list.column.owner')}</div>
      <div>{t('service_list.column.completeness')}</div>
      <div>{t('service_list.column.next')}</div>
    </div>
  );
}
