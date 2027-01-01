'use client';

import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from '@/app/components/AppLink';
import { useT } from '@/app/i18n/useI18n';
import NavHelpCenter from './NavHelpCenter';
import NavUser from './NavUser';
import { useNavigation } from './navigation';
import styles from './MobileNav.module.css';

const PRIMARY = ['overview', 'services', 'governance'];

/** Bottom bar on phones: three main sections and a sheet with the rest. */
export default function MobileNav() {
  const t = useT();
  const pathname = usePathname();
  const sections = useNavigation();
  const [open, setOpen] = useState(false);
  const primary = sections.filter((section) => PRIMARY.includes(section.id));
  const rest = sections.filter((section) => !PRIMARY.includes(section.id));
  const restActive = rest.some((section) => section.active);

  /* eslint-disable-next-line react-hooks/set-state-in-effect -- the sheet closes when a link in it opens another page */
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <div className={styles.mobileNav}>
      {open && (
        <>
          <button type="button" className={styles.backdrop} aria-label={t('common.close')} onClick={() => setOpen(false)} />
          <div className={styles.sheet} id="mobile-more">
            {rest.map(({ id, href, label, icon: Icon, active }) => (
              <Link key={id} href={href} className={styles.sheetLink} aria-current={active ? 'page' : undefined}>
                <Icon size={18} aria-hidden="true" />
                {t(label)}
              </Link>
            ))}
            <div className={styles.sheetFooter}>
              <NavHelpCenter />
              <NavUser />
            </div>
          </div>
        </>
      )}
      <nav className={styles.bar} aria-label={t('nav.bottom')}>
        {primary.map(({ id, href, label, icon: Icon, active }) => (
          <Link key={id} href={href} className={`${styles.item} ${active && !open ? styles.itemActive : ''}`} aria-current={active ? 'page' : undefined}>
            <Icon size={20} aria-hidden="true" />
            {t(label)}
          </Link>
        ))}
        <button
          type="button"
          className={`${styles.item} ${open || restActive ? styles.itemActive : ''}`}
          aria-expanded={open}
          aria-controls="mobile-more"
          onClick={() => setOpen((value) => !value)}
        >
          <Menu size={20} aria-hidden="true" />
          {t('nav.more')}
        </button>
      </nav>
    </div>
  );
}
