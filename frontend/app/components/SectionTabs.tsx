'use client';

import { usePathname } from 'next/navigation';
import Link from '@/app/components/AppLink';
import { useT } from '@/app/i18n/useI18n';
import { useNavigation } from './navigation';
import styles from '../layout.module.css';

/** Pages of the current section. Records (a service, a group) have their own tabs. */
export default function SectionTabs() {
  const t = useT();
  const pathname = usePathname() ?? '/';
  const section = useNavigation().find((item) => item.active);
  const isRecord = /^\/(services|portfolio|capabilities|spirals)\/[^/]+/.test(pathname)
    && !section?.pages.some((page) => page.href === pathname);
  if (!section || section.pages.length < 2 || isRecord || pathname.startsWith('/management/')) return null;

  return (
    <nav className={styles.sectionTabs} aria-label={t(section.label)}>
      {section.pages.map((page) => (
        <Link
          key={page.href}
          href={page.href}
          aria-current={page.active ? 'page' : undefined}
          className={`${styles.sectionTab} ${page.active ? styles.sectionTabActive : ''}`}
        >
          {t(page.label)}
        </Link>
      ))}
    </nav>
  );
}
