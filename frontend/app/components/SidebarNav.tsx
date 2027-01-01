'use client';

import Link from '@/app/components/AppLink';
import { useT } from '@/app/i18n/useI18n';
import { useNavigation } from './navigation';
import styles from '../layout.module.css';

export default function SidebarNav() {
  const t = useT();
  return (
    <nav className={styles.sidebarNavList}>
      {useNavigation().map(({ id, href, label, icon: Icon, active }) => (
        <Link
          key={id}
          prefetch={false}
          href={href}
          aria-current={active ? 'page' : undefined}
          className={`${styles.sidebarNavItem} ${active ? styles.sidebarNavItemActive : ''}`}
        >
          <Icon size={18} aria-hidden="true" />
          <span>{t(label)}</span>
        </Link>
      ))}
    </nav>
  );
}
