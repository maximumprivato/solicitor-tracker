import { formatInTimeZone } from 'date-fns-tz';

export const TZ = 'Europe/London';
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** A whole calendar day, "YYYY-MM-DD". Never passed to new Date(). */
export type IsoDay = string;

export function isIsoDate(s: string | null | undefined): s is IsoDay {
  if (!s) return false;
  const m = ISO_RE.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1) return false;
  return d <= daysInMonth(y, mo);
}

export function daysInMonth(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

/** Today's date in Europe/London. `NEXT_PUBLIC_FAKE_TODAY` overrides it for testing. */
export function todayLondon(now: Date = new Date()): IsoDay {
  const fake = process.env.NEXT_PUBLIC_FAKE_TODAY;
  if (fake && isIsoDate(fake)) return fake;
  return formatInTimeZone(now, TZ, 'yyyy-MM-dd');
}

/** Day number since the Unix epoch, computed from the date parts only (no timezone). */
export function dayNumber(iso: IsoDay): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function fromDayNumber(n: number): IsoDay {
  const dt = new Date(n * 86_400_000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: IsoDay, to: IsoDay): number {
  return dayNumber(to) - dayNumber(from);
}

export function addDays(iso: IsoDay, n: number): IsoDay {
  return fromDayNumber(dayNumber(iso) + n);
}

/** 0 = Monday … 6 = Sunday */
export function weekdayMon0(iso: IsoDay): number {
  // 1970-01-01 was a Thursday (index 3).
  return (((dayNumber(iso) + 3) % 7) + 7) % 7;
}

export function formatDay(iso: IsoDay, opts: { weekday?: boolean; year?: boolean } = {}): string {
  const [y, m, d] = iso.split('-').map(Number);
  const base = `${d} ${MONTHS[m - 1]}`;
  const wd = opts.weekday ? `${DOW[weekdayMon0(iso)]} ` : '';
  return `${wd}${base}${opts.year === false ? '' : ` ${y}`}`;
}

export function formatMonth(year: number, month1: number): string {
  return `${MONTHS_LONG[month1 - 1]} ${year}`;
}

export const WEEKDAY_LABELS = DOW;

/** Show an ISO date nicely, or the free-text value as-is, or "Unknown". */
export function displayDateish(value: string | null | undefined): string {
  if (!value) return 'Unknown';
  if (isIsoDate(value)) return formatDay(value);
  const partial = /^(\d{4})-(\d{2})$/.exec(value);
  if (partial) return `${MONTHS_LONG[Number(partial[2]) - 1]} ${partial[1]} (day not set)`;
  return value;
}

/** For sorting only: "2027-02" sorts as the last day of February. Free text → null. */
export function approxSortDay(value: string | null | undefined): IsoDay | null {
  if (!value) return null;
  if (isIsoDate(value)) return value;
  const partial = /^(\d{4})-(\d{2})$/.exec(value);
  if (partial) {
    const y = Number(partial[1]);
    const m = Number(partial[2]);
    return `${partial[1]}-${partial[2]}-${String(daysInMonth(y, m)).padStart(2, '0')}`;
  }
  return null;
}

export function monthKey(iso: IsoDay): string {
  return iso.slice(0, 7);
}

/** Monday-first grid of 6 weeks covering the month. */
export function monthGrid(year: number, month1: number): IsoDay[] {
  const first = `${year}-${String(month1).padStart(2, '0')}-01`;
  const start = addDays(first, -weekdayMon0(first));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function relativeTime(fromIso: string, now = Date.now()): string {
  const diff = Math.max(0, Math.round((now - Date.parse(fromIso)) / 1000));
  if (diff < 10) return 'just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  return `${Math.floor(diff / 86400)} d ago`;
}
