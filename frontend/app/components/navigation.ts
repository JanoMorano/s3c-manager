'use client';

import { usePathname } from 'next/navigation';
import { BriefcaseBusiness, House, Layers, Settings, ShieldCheck, Upload, type LucideIcon } from 'lucide-react';
import { useRole } from '@/features/auth/useRole';
import { useInstallStatus } from '@/features/install/installStatus';
import { C3_ROUTES } from '../lib/c3Routes';

interface Page {
  href: string;
  label: string;
  /** Other paths that belong to this page; a trailing slash matches everything below. */
  paths?: string[];
  visible?: boolean;
}

export interface NavigationSection {
  id: string;
  label: string;
  icon: LucideIcon;
  href: string;
  active: boolean;
  pages: Array<{ href: string; label: string; active: boolean }>;
}

const matches = (pathname: string, path: string) =>
  path.length > 1 && path.endsWith('/') ? pathname.startsWith(path) : pathname === path;

/**
 * The whole navigation: six sections, each with its pages. The sidebar and the
 * mobile bar show the sections, the tabs under the top bar show the pages.
 */
export function useNavigation(): NavigationSection[] {
  const pathname = usePathname() ?? '/';
  const { c3Visible, serviceCatalogueVisible, managementVisible } = useInstallStatus();
  const { canEdit, isAdmin } = useRole();

  const sections: Array<{ id: string; label: string; icon: LucideIcon; visible: boolean; pages: Page[] }> = [
    {
      id: 'overview', label: 'nav.section.overview', icon: House, visible: true,
      pages: [
        { href: '/', label: 'nav.page.work_queue' },
        { href: '/cockpit/my-tasks', label: 'nav.page.my_tasks', visible: managementVisible },
      ],
    },
    {
      id: 'services', label: 'nav.section.services', icon: BriefcaseBusiness, visible: serviceCatalogueVisible,
      pages: [
        { href: '/services/list', label: 'nav.page.service_list', paths: ['/services'] },
        { href: '/catalogue', label: 'nav.page.service_cards', paths: ['/services/dashboard'] },
        { href: '/services/graph', label: 'nav.page.service_graph', paths: ['/services/dependency-flow', '/services/impact', '/services/consolidation-matrix'] },
        { href: '/portfolio', label: 'nav.page.portfolios', paths: ['/portfolio/'], visible: managementVisible },
      ],
    },
    {
      id: 'capabilities', label: 'nav.section.capabilities', icon: Layers, visible: c3Visible && canEdit,
      pages: [
        { href: '/capabilities', label: 'nav.page.capabilities', paths: ['/capabilities/'] },
        { href: '/capabilities/service-map', label: 'nav.page.service_map' },
        { href: C3_ROUTES.capabilityMapSpiral7, label: 'nav.page.capability_maps', paths: [C3_ROUTES.capabilityMapSpiral6] },
        { href: C3_ROUTES.list, label: 'nav.page.c3_reference', paths: ['/c3/', '/c3-entities/', '/spirals', '/spirals/'], visible: isAdmin },
      ],
    },
    {
      id: 'governance', label: 'nav.section.governance', icon: ShieldCheck, visible: managementVisible,
      pages: [
        { href: '/operations/readiness', label: 'nav.page.readiness' },
        { href: '/operations/reviews', label: 'nav.page.reviews' },
        { href: '/operations/decisions', label: 'nav.page.decisions' },
        { href: '/operations', label: 'nav.page.operations', paths: ['/operations/owner-load'] },
      ],
    },
    {
      id: 'import', label: 'nav.section.import', icon: Upload, visible: canEdit,
      pages: [
        { href: '/import', label: 'nav.page.import_overview' },
        { href: '/import/upload', label: 'nav.page.import_upload', paths: ['/import/upload/'] },
        { href: '/administration/import', label: 'nav.page.import_profiles', paths: ['/administration/import/'] },
      ],
    },
    {
      id: 'administration', label: 'nav.section.administration', icon: Settings, visible: isAdmin,
      pages: [
        { href: '/administration', label: 'nav.page.administration' },
        { href: '/administration/users', label: 'nav.page.users', paths: ['/administration/users/'] },
        { href: '/administration/groups', label: 'nav.page.groups', paths: ['/administration/groups/'] },
        { href: '/administration/web', label: 'nav.page.sign_in' },
        { href: '/administration/catalogue-ref', label: 'nav.page.reference_data', paths: ['/administration/catalogue-ref/'] },
        { href: '/administration/logs', label: 'nav.page.logs' },
        { href: '/administration/installation', label: 'nav.page.installation' },
      ],
    },
  ];

  // Import profiles live under /administration, so the longest match decides.
  const score = (page: Page) => Math.max(0, ...[page.href, ...(page.paths ?? [])].filter((path) => matches(pathname, path)).map((path) => path.length));
  const visible = sections
    .filter((section) => section.visible)
    .map((section) => ({ ...section, pages: section.pages.filter((page) => page.visible !== false) }));
  const best = Math.max(0, ...visible.flatMap((section) => section.pages.map(score)));
  const fallback = pathname.startsWith('/services/') || pathname.startsWith('/management/') ? 'services'
    : pathname.startsWith('/admin') ? 'administration' : null;

  return visible.map((section) => {
    const pages = section.pages.map((page) => ({ href: page.href, label: page.label, active: best > 0 && score(page) === best }));
    return {
      id: section.id,
      label: section.label,
      icon: section.icon,
      href: section.pages[0].href,
      active: best > 0 ? pages.some((page) => page.active) : section.id === fallback,
      pages,
    };
  });
}
