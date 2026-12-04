import type { Firm } from './schema';
import { isIsoDate, type IsoDay } from './dates';
import { truncate } from './utils';

/** Suggested to-dos from the firm's prep research. */
export function suggestedChecklist(firm: Firm, today: IsoDay): string[] {
  const prep = firm.prep;
  if (!prep) return [];
  const out: string[] = [];
  for (const q of prep.questions) out.push(`Draft: ${truncate(q, 110)}`);
  if (prep.tests.trim()) out.push(`Practise: ${truncate(prep.tests.trim(), 110)}`);
  for (const e of prep.events) {
    const upcoming = isIsoDate(e.date) ? e.date >= today : !/any time/i.test(e.date);
    if (upcoming) out.push(`Book: ${truncate(e.name, 100)}${isIsoDate(e.date) ? ` (${e.date})` : ''}`);
  }
  return out;
}
