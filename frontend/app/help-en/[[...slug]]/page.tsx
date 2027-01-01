import { notFound } from 'next/navigation';
import HelpManual from '@/app/_help/HelpManual';
import { HELP_PAGES, findHelpPage } from '@/app/_help/helpContent';

interface Props {
  params: Promise<{ slug?: string[] }>;
}

export function generateStaticParams() {
  return HELP_PAGES.en.map((page) => ({ slug: page.key === 'index' ? [] : [page.key] }));
}

export async function generateMetadata({ params }: Props) {
  const page = findHelpPage('en', (await params).slug);
  return { title: page ? `${page.name} – S3C Manager` : 'S3C Manager' };
}

export default async function HelpPage({ params }: Props) {
  const page = findHelpPage('en', (await params).slug);
  if (!page) notFound();
  return <HelpManual locale="en" page={page} />;
}
