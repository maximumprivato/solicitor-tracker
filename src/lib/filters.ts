import type { Firm, Scheme, Status } from './schema';
import { SCHEMES, STATUSES } from './schema';
import { addDays, isIsoDate, type IsoDay } from './dates';
import { deadlineSortKey, deriveStatus } from './status';
import { highestStage, isApplied } from './stages';

export type DeadlineWindow = 'week' | 'month' | '60' | 'any';
export type MyList = 'fav' | 'applied' | 'progress' | 'notstarted';
export type SortKey = 'deadline' | 'pay' | 'pep' | 'name' | 'progress';

export interface Filters {
  q: string;
  scheme: Scheme[];
  status: Status[];
  cities: string[];
  near: boolean;
  minPay: number;
  includeUnknownPay: boolean;
  window: DeadlineWindow;
  list: MyList | null;
  sort: SortKey;
}

export const PAY_MIN = 20_000;
export const PAY_MAX = 35_000;
export const PAY_STEP = 1_000;

export const DEFAULT_FILTERS: Filters = {
  q: '',
  scheme: ['Yes', 'Other'],
  status: [],
  cities: [],
  near: false,
  minPay: PAY_MIN,
  includeUnknownPay: true,
  window: 'any',
  list: null,
  sort: 'deadline',
};

export const WINDOW_DAYS: Record<Exclude<DeadlineWindow, 'any'>, number> = { week: 7, month: 31, '60': 60 };
export const WINDOW_LABELS: Record<DeadlineWindow, string> = { week: 'This week', month: 'This month', '60': 'Next 60 days', any: 'Any' };
export const LIST_LABELS: Record<MyList, string> = { fav: 'Favourites only', applied: 'Applied only', progress: 'In progress', notstarted: 'Not started' };
export const SORT_LABELS: Record<SortKey, string> = { deadline: 'Deadline', pay: 'Year-1 pay', pep: 'Prestige (PEP)', name: 'Name', progress: 'My progress' };

const FILTER_PARAM_KEYS = ['q', 'scheme', 'status', 'city', 'near', 'pay', 'unk', 'win', 'list', 'sort'] as const;

const splitList = (v: string | null) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []);

export interface ParamsLike {
  get(key: string): string | null;
}

export function parseFilters(params: ParamsLike): Filters {
  const f: Filters = { ...DEFAULT_FILTERS, scheme: [...DEFAULT_FILTERS.scheme] };
  f.q = params.get('q') ?? '';
  const scheme = params.get('scheme');
  if (scheme !== null) f.scheme = scheme === 'all' ? [...SCHEMES] : splitList(scheme).filter((s): s is Scheme => (SCHEMES as readonly string[]).includes(s));
  f.status = splitList(params.get('status')).filter((s): s is Status => (STATUSES as readonly string[]).includes(s));
  f.cities = splitList(params.get('city'));
  f.near = params.get('near') === '1';
  const pay = Number(params.get('pay'));
  if (Number.isFinite(pay) && pay >= PAY_MIN && pay <= PAY_MAX) f.minPay = Math.round(pay / PAY_STEP) * PAY_STEP;
  f.includeUnknownPay = params.get('unk') !== '0';
  const win = params.get('win');
  if (win === 'week' || win === 'month' || win === '60') f.window = win;
  const list = params.get('list');
  if (list === 'fav' || list === 'applied' || list === 'progress' || list === 'notstarted') f.list = list;
  const sort = params.get('sort');
  if (sort === 'pay' || sort === 'pep' || sort === 'name' || sort === 'progress') f.sort = sort;
  return f;
}

/** Writes only non-default values so URLs stay short and shareable. Keeps unrelated params. */
export function filtersToParams(f: Filters, base?: URLSearchParams): URLSearchParams {
  const p = new URLSearchParams(base);
  FILTER_PARAM_KEYS.forEach((k) => p.delete(k));
  if (f.q.trim()) p.set('q', f.q.trim());
  const schemeDefault = sameSet(f.scheme, DEFAULT_FILTERS.scheme);
  if (!schemeDefault) p.set('scheme', sameSet(f.scheme, [...SCHEMES]) ? 'all' : f.scheme.join(','));
  if (f.status.length) p.set('status', f.status.join(','));
  if (f.cities.length) p.set('city', f.cities.join(','));
  if (f.near) p.set('near', '1');
  if (f.minPay > PAY_MIN) p.set('pay', String(f.minPay));
  if (!f.includeUnknownPay) p.set('unk', '0');
  if (f.window !== 'any') p.set('win', f.window);
  if (f.list) p.set('list', f.list);
  if (f.sort !== 'deadline') p.set('sort', f.sort);
  return p;
}

export function filtersQueryString(f: Filters): string {
  const s = filtersToParams(f).toString();
  return s ? `?${s}` : '';
}

function sameSet<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((x) => b.includes(x));
}

export function activeFilterCount(f: Filters): number {
  let n = 0;
  if (f.q.trim()) n++;
  if (!sameSet(f.scheme, DEFAULT_FILTERS.scheme)) n++;
  if (f.status.length) n++;
  if (f.cities.length || f.near) n++;
  if (f.minPay > PAY_MIN || !f.includeUnknownPay) n++;
  if (f.window !== 'any') n++;
  if (f.list) n++;
  return n;
}

/** Minimal view of a user's record that filtering needs. */
export interface ProgressLike {
  favourite: boolean;
  stages: boolean[];
  outcome: string | null;
}

export interface FilterContext {
  today: IsoDay;
  nearbyCities: string[];
  progress: (firmId: string) => ProgressLike | undefined;
}

function statusKey(firm: Firm, today: IsoDay): Status {
  return deriveStatus(firm, today) ?? 'Unknown';
}

function matchesSearch(firm: Firm, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const hay = [firm.name, firm.officesText, firm.trainingProvider, firm.notes, ...firm.cities].filter(Boolean).join(' \n ').toLowerCase();
  return needle.split(/\s+/).every((w) => hay.includes(w));
}

function matchesLocation(firm: Firm, f: Filters, ctx: FilterContext): boolean {
  if (!f.cities.length && !f.near) return true;
  const wanted = new Set([...f.cities, ...(f.near ? ctx.nearbyCities : [])]);
  return firm.cities.some((c) => wanted.has(c));
}

function matchesPay(firm: Firm, f: Filters): boolean {
  if (firm.salaryYear1Gbp === null) return f.includeUnknownPay;
  return firm.salaryYear1Gbp >= f.minPay;
}

function matchesWindow(firm: Firm, f: Filters, today: IsoDay): boolean {
  if (f.window === 'any') return true;
  if (!isIsoDate(firm.deadline)) return false;
  return firm.deadline >= today && firm.deadline <= addDays(today, WINDOW_DAYS[f.window]);
}

export function progressState(p: ProgressLike | undefined): 'notstarted' | 'progress' | 'done' {
  if (!p || highestStage(p.stages) < 0) return p?.outcome ? 'done' : 'notstarted';
  return p.outcome ? 'done' : 'progress';
}

function matchesList(firm: Firm, f: Filters, ctx: FilterContext): boolean {
  if (!f.list) return true;
  const p = ctx.progress(firm.id);
  switch (f.list) {
    case 'fav':
      return Boolean(p?.favourite);
    case 'applied':
      return Boolean(p && isApplied(p.stages));
    case 'progress':
      return progressState(p) === 'progress';
    case 'notstarted':
      return progressState(p) === 'notstarted';
  }
}

type Predicate = 'q' | 'scheme' | 'status' | 'location' | 'pay' | 'window' | 'list';

function matches(firm: Firm, f: Filters, ctx: FilterContext, skip?: Predicate): boolean {
  return (
    (skip === 'q' || matchesSearch(firm, f.q)) &&
    (skip === 'scheme' || f.scheme.length === 0 || f.scheme.includes(firm.scheme)) &&
    (skip === 'status' || f.status.length === 0 || f.status.includes(statusKey(firm, ctx.today))) &&
    (skip === 'location' || matchesLocation(firm, f, ctx)) &&
    (skip === 'pay' || matchesPay(firm, f)) &&
    (skip === 'window' || matchesWindow(firm, f, ctx.today)) &&
    (skip === 'list' || matchesList(firm, f, ctx))
  );
}

export function applyFilters(firms: readonly Firm[], f: Filters, ctx: FilterContext): Firm[] {
  return sortFirms(firms.filter((firm) => matches(firm, f, ctx)), f.sort, ctx);
}

/** City → count of firms matching every *other* filter (faceted counts). */
export function cityCounts(firms: readonly Firm[], f: Filters, ctx: FilterContext): Map<string, number> {
  const m = new Map<string, number>();
  for (const firm of firms) {
    if (!matches(firm, f, ctx, 'location')) continue;
    for (const c of firm.cities) m.set(c, (m.get(c) ?? 0) + 1);
  }
  return m;
}

export function sortFirms(firms: Firm[], sort: SortKey, ctx: FilterContext): Firm[] {
  const byName = (a: Firm, b: Firm) => a.name.localeCompare(b.name);
  const byDeadline = (a: Firm, b: Firm) => {
    const [ga, da] = deadlineSortKey(a, ctx.today);
    const [gb, db] = deadlineSortKey(b, ctx.today);
    return ga - gb || da.localeCompare(db) || byName(a, b);
  };
  const desc = (x: number | null, y: number | null) => (y ?? -1) - (x ?? -1);
  const cmp: Record<SortKey, (a: Firm, b: Firm) => number> = {
    deadline: byDeadline,
    name: byName,
    pay: (a, b) => desc(a.salaryYear1Gbp, b.salaryYear1Gbp) || byDeadline(a, b),
    pep: (a, b) => desc(a.pepGbp, b.pepGbp) || byName(a, b),
    progress: (a, b) => {
      const pa = ctx.progress(a.id);
      const pb = ctx.progress(b.id);
      const sa = pa ? highestStage(pa.stages) + (pa.favourite ? 0.5 : 0) : -1;
      const sb = pb ? highestStage(pb.stages) + (pb.favourite ? 0.5 : 0) : -1;
      return sb - sa || byDeadline(a, b);
    },
  };
  return [...firms].sort(cmp[sort]);
}
