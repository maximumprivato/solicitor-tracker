import type { Firm, Status } from './schema';
import { approxSortDay, daysBetween, isIsoDate, type IsoDay } from './dates';

/**
 * Derived 2027 status, computed from the stored status and dates. Never stored.
 *  1. deadline before today (and not "No 2027 intake") → Closed
 *  2. "Opening soon" and opens today or earlier → Open
 *  3. otherwise the stored status (null is shown as "Unknown")
 */
export function deriveStatus(
  firm: Pick<Firm, 'status2027' | 'opens' | 'deadline'>,
  today: IsoDay,
): Status | null {
  const { status2027, opens, deadline } = firm;
  if (isIsoDate(deadline) && deadline < today && status2027 !== 'No 2027 intake') return 'Closed';
  if (status2027 === 'Opening soon' && isIsoDate(opens) && opens <= today) return 'Open';
  return status2027;
}

/** Days from today to the deadline, or null when there is no exact deadline. */
export function daysLeft(deadline: string | null | undefined, today: IsoDay): number | null {
  if (!isIsoDate(deadline)) return null;
  return daysBetween(today, deadline);
}

export const URGENT_DAYS = 14;

export interface DeadlineLabel {
  text: string;
  urgent: boolean;
  past: boolean;
}

export function deadlineLabel(days: number | null): DeadlineLabel | null {
  if (days === null) return null;
  if (days < 0) return { text: 'Closed', urgent: false, past: true };
  if (days === 0) return { text: 'Today', urgent: true, past: false };
  if (days <= URGENT_DAYS) return { text: `Closes in ${days} day${days === 1 ? '' : 's'}`, urgent: true, past: false };
  return { text: `${days} days left`, urgent: false, past: false };
}

/**
 * Sort key for "deadline, soonest first, closed last":
 * open exact deadlines → partial dates ("2027-02") → no deadline → closed / no intake.
 */
export function deadlineSortKey(firm: Firm, today: IsoDay): [number, string] {
  const status = deriveStatus(firm, today);
  if (status === 'Closed' || status === 'No 2027 intake') return [3, firm.deadline ?? '9999'];
  if (isIsoDate(firm.deadline)) return [0, firm.deadline];
  const approx = approxSortDay(firm.deadline);
  if (approx) return [1, approx];
  return [2, '9999'];
}
