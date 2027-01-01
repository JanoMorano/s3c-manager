import cs from './content/cs.json';
import en from './content/en.json';

export type HelpLocale = 'cs' | 'en';

/** One chapter, built from docs/help/<locale>/<key>.md by scripts/build-help.mjs. */
export interface HelpPage {
  key: string;
  /** Short name for the list of chapters. */
  name: string;
  title: string;
  sections: Array<{ id: string; title: string }>;
  html: string;
}

export const HELP_PAGES: Record<HelpLocale, HelpPage[]> = { cs, en };

export function helpPageHref(locale: HelpLocale, key: string) {
  return key === 'index' ? `/help-${locale}` : `/help-${locale}/${key}`;
}

/** Page for the URL segments; addresses with .html come from older versions. */
export function findHelpPage(locale: HelpLocale, slug: string[] | undefined) {
  if (slug && slug.length > 1) return null;
  const key = (slug?.[0] ?? 'index').replace(/\.html$/, '');
  return HELP_PAGES[locale].find((page) => page.key === key) ?? null;
}
