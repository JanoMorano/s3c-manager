import Link from 'next/link';
import { HELP_PAGES, helpPageHref, type HelpLocale, type HelpPage } from './helpContent';
import styles from './help.module.css';

const TEXT = {
  cs: { back: 'Zpět do aplikace', title: 'Nápověda', chapters: 'Kapitoly nápovědy', sections: 'V této kapitole', previous: 'Předchozí', next: 'Další' },
  en: { back: 'Back to application', title: 'Help', chapters: 'Help chapters', sections: 'In this chapter', previous: 'Previous', next: 'Next' },
};

/** Help has its own language, given by the address, and its own layout without the application menu. */
export default function HelpManual({ locale, page }: { locale: HelpLocale; page: HelpPage }) {
  const text = TEXT[locale];
  const pages = HELP_PAGES[locale];
  const index = pages.indexOf(page);
  const neighbours = [[text.previous, pages[index - 1]], [text.next, pages[index + 1]]] as const;
  const chapters = (
    <ul>
      {pages.map((item) => (
        <li key={item.key}>
          <Link href={helpPageHref(locale, item.key)} prefetch={false} aria-current={item === page ? 'page' : undefined}>{item.name}</Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.help} data-i18n-skip="true" lang={locale}>
      <header className={styles.header}>
        <Link href="/" prefetch={false} className={styles.back}><span aria-hidden="true">← </span>{text.back}</Link>
        <span className={styles.brand}>S3C Manager · {text.title}</span>
      </header>
      <div className={styles.layout}>
        <nav className={styles.chapters} aria-label={text.chapters}>{chapters}</nav>
        <main className={styles.content}>
          <details className={styles.chaptersMobile}>
            <summary>{page.name}</summary>
            {chapters}
          </details>
          {/* Built from the Markdown in docs/help; the build escapes HTML. */}
          <article dangerouslySetInnerHTML={{ __html: page.html }} />
          <nav className={styles.neighbours}>
            {neighbours.map(([label, item]) => item && (
              <Link key={item.key} href={helpPageHref(locale, item.key)} prefetch={false}><small>{label}</small>{item.name}</Link>
            ))}
          </nav>
        </main>
        {page.sections.length > 2 && (
          <nav className={styles.sections} aria-label={text.sections}>
            <strong>{text.sections}</strong>
            <ul>{page.sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ul>
          </nav>
        )}
      </div>
    </div>
  );
}
