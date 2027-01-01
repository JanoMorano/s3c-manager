'use client';

import { useState } from 'react';
import Link from '@/app/components/AppLink';
import { useI18n } from '@/app/i18n/useI18n';
import { useRole } from '@/features/auth/useRole';
import { useInstallStatus } from '@/features/install/installStatus';
import { useWorkQueue, type WorkItem } from '@/features/services/hooks/useWorkQueue';
import { isKnownRule, ruleFixHref } from '@/features/services/readinessRules';
import styles from './home.module.css';

const PAGE = 15;
type Translate = ReturnType<typeof useI18n>['t'];

function describe(item: WorkItem, t: Translate, locale: string, canEdit: boolean) {
  const date = item.due_at ? new Date(item.due_at).toLocaleDateString(locale === 'cs' ? 'cs-CZ' : 'en-GB') : '';
  const service = encodeURIComponent(item.service_id ?? '');
  if (item.kind === 'blocker') {
    const known = isKnownRule(item.reason);
    return {
      title: item.title,
      why: known ? t(`readiness.missing.${item.reason}`) : item.reason_text,
      action: t(!canEdit ? 'overview.action.open' : known ? `readiness.fix.${item.reason}` : 'overview.action.fix'),
      href: canEdit ? ruleFixHref(item.service_id ?? '', item.reason) : `/services/${service}`,
    };
  }
  if (item.kind === 'overdue') {
    return {
      title: item.title,
      why: t(`overview.reason.${item.reason}`, { date }),
      action: t(item.reason === 'governance_review_overdue' ? 'overview.action.finish_review' : 'overview.action.start_review'),
      href: `/operations/reviews?service_id=${service}`,
    };
  }
  return {
    title: t('overview.reason.unverified_relations', { count: String(item.count ?? 0) }),
    why: t('overview.reason.unverified_relations_detail'),
    action: t('overview.action.check_relations'),
    href: '/services/graph',
  };
}

export default function OverviewPage() {
  const { t, locale } = useI18n();
  const { canEdit } = useRole();
  const { managementVisible } = useInstallStatus();
  const [mine, setMine] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const { data, error, isLoading } = useWorkQueue(mine, limit);

  if (isLoading && !data) return <p className={styles.state}>{t('common.loading')}</p>;
  if (error && !data) {
    return (
      <div className={styles.state} role="alert">
        <p>{t(managementVisible ? 'overview.load_failed' : 'overview.module_off')}</p>
        <Link href="/services/list" className={styles.link}>{t('nav.page.service_list')}</Link>
      </div>
    );
  }
  if (!data) return null;

  const { counts } = data;
  const numbers = [
    { value: counts.total, label: 'overview.count.total', href: '/services/list', tone: '' },
    { value: counts.publishable, label: 'overview.count.publishable', href: '/operations/readiness', tone: '' },
    { value: counts.blocked, label: 'overview.count.blocked', href: '/operations/readiness?filter=blocked', tone: counts.blocked ? styles.bad : '' },
    { value: counts.overdue, label: 'overview.count.overdue', href: '/operations/reviews', tone: counts.overdue ? styles.warn : '' },
  ].filter((item) => item.value !== null);

  return (
    <div className={styles.shell}>
      <header>
        <h1 className={styles.title}>{t('overview.title')}</h1>
        {counts.publishable !== null && (
          <p className={styles.lead}>{t('overview.lead', { ready: String(counts.publishable), total: String(counts.total) })}</p>
        )}
      </header>

      <section className={styles.numbers} aria-label={t('overview.numbers')}>
        {numbers.map(({ value, label, href, tone }) => (
          <Link key={label} href={href} className={`${styles.number} ${tone}`}>
            <strong>{value}</strong>
            <span>{t(label)}</span>
          </Link>
        ))}
      </section>

      <section className={styles.queue} aria-labelledby="work-queue">
        <div className={styles.queueHeader}>
          <h2 id="work-queue">{t('overview.queue')}</h2>
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              className={styles.toggle}
              aria-pressed={mine === value}
              onClick={() => { setMine(value); setLimit(PAGE); }}
            >
              {t(value ? 'overview.mine' : 'overview.all')}
            </button>
          ))}
        </div>

        {data.items.length === 0 && <p className={styles.state}>{t(counts.blocked === null && counts.overdue === null ? 'overview.restricted' : mine ? 'overview.empty_mine' : 'overview.empty')}</p>}
        <ul className={styles.list}>
          {data.items.map((item) => {
            const { title, why, action, href } = describe(item, t, locale, canEdit);
            return (
              <li key={`${item.reason}:${item.service_id}:${item.review_id ?? ''}`} className={styles.item}>
                <span className={`${styles.kind} ${item.kind === 'blocker' ? styles.bad : item.kind === 'overdue' ? styles.warn : styles.info}`}>
                  {t(`overview.kind.${item.kind}`)}
                </span>
                <span className={styles.itemText}>
                  {item.service_id
                    ? <Link href={`/services/${encodeURIComponent(item.service_id)}`} className={styles.itemTitle}>{title}</Link>
                    : <strong className={styles.itemTitle}>{title}</strong>}
                  <span className={styles.why}>{why}</span>
                </span>
                <Link href={href} className={styles.link}>{action}</Link>
              </li>
            );
          })}
        </ul>
        {data.total_items > data.items.length && (
          <button type="button" className={styles.more} onClick={() => setLimit((value) => Math.min(200, value + 30))}>
            {t('overview.more', { count: String(data.total_items - data.items.length) })}
          </button>
        )}
      </section>
    </div>
  );
}
