import { CalendarDays, Columns3, GitCompare, LayoutDashboard, Settings, Table2, type LucideIcon } from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  short: string;
  icon: LucideIcon;
  /** Pages with the shared filter bar keep the current filters when you switch between them. */
  keepsFilters?: boolean;
}

export const NAV: NavItem[] = [
  { href: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
  { href: '/firms', label: 'Firms', short: 'Firms', icon: Table2, keepsFilters: true },
  { href: '/board', label: 'Board', short: 'Board', icon: Columns3, keepsFilters: true },
  { href: '/calendar', label: 'Calendar', short: 'Calendar', icon: CalendarDays, keepsFilters: true },
  { href: '/compare', label: 'Compare', short: 'Compare', icon: GitCompare },
  { href: '/settings', label: 'Settings', short: 'Settings', icon: Settings },
];

export const MOBILE_PRIMARY = NAV.slice(0, 4);
export const MOBILE_MORE = NAV.slice(4);

const FILTER_KEYS = ['q', 'scheme', 'status', 'city', 'near', 'pay', 'unk', 'win', 'list', 'sort'];

/** Link target that carries filter params across Firms / Board / Calendar. */
export function navHref(item: NavItem, search: URLSearchParams | null): string {
  if (!item.keepsFilters || !search) return item.href;
  const p = new URLSearchParams();
  for (const k of FILTER_KEYS) {
    const v = search.get(k);
    if (v !== null) p.set(k, v);
  }
  const qs = p.toString();
  return qs ? `${item.href}?${qs}` : item.href;
}

export function isActive(item: NavItem, pathname: string): boolean {
  return item.href === '/' ? pathname === '/' : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
