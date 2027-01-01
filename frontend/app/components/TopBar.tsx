'use client';

import Link from '@/app/components/AppLink';
import { ArrowLeft, Moon, Plus, Sun } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useRole } from '@/features/auth/useRole';
import { useTheme, type ThemeMode } from '@/features/theme/ThemeContext';
import { useT } from '@/app/i18n/useI18n';
import NavGlobalSearch from './NavGlobalSearch';
import styles from '../layout.module.css';

function nextThemeMode(mode: ThemeMode): ThemeMode {
  return mode === 'dark' ? 'light' : 'dark';
}

/** Back link on the page of one record. */
function parentOf(pathname: string): { href: string; label: string } | null {
  const service = pathname.match(/^\/services\/([^/]+)(\/.+)?$/);
  if (service && !['list', 'graph', 'dashboard', 'dependency-flow', 'impact', 'consolidation-matrix'].includes(service[1])) {
    return service[2] ? { href: `/services/${service[1]}`, label: 'nav.back.service' } : { href: '/services/list', label: 'nav.page.service_list' };
  }
  if (/^\/portfolio\/./.test(pathname)) return { href: '/portfolio', label: 'nav.page.portfolios' };
  if (/^\/capabilities\/./.test(pathname)) return { href: '/capabilities', label: 'nav.page.capabilities' };
  if (pathname.startsWith('/management/')) return { href: '/services/list', label: 'nav.page.service_list' };
  return null;
}

export default function TopBar() {
  const t = useT();
  const pathname = usePathname() ?? '/';
  const { mode, setMode } = useTheme();
  const { canEdit } = useRole();
  const parent = parentOf(pathname);

  return (
    <div className={styles.topBar} role="banner">
      {parent && (
        <Link href={parent.href} className={styles.topBarBack}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{t(parent.label)}</span>
        </Link>
      )}
      <NavGlobalSearch />
      <div className={styles.topBarRight}>
        {canEdit && !pathname.startsWith('/management/new-service') && (
          <Link href="/management/new-service" className={styles.topBarPrimaryAction} aria-label={t('nav.action.new_service')}>
            <Plus size={16} aria-hidden="true" />
            <span>{t('nav.action.new_service')}</span>
          </Link>
        )}
        <button
          type="button"
          className={styles.topBarIconButton}
          aria-label={t('nav.theme')}
          title={t('nav.theme')}
          onClick={() => setMode(nextThemeMode(mode))}
        >
          {mode === 'dark' ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
