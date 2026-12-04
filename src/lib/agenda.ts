import type { Firm } from './schema';
import { isIsoDate, type IsoDay } from './dates';

export type AgendaKind = 'deadline' | 'opens' | 'event' | 'target';

export interface AgendaItem {
  date: IsoDay;
  kind: AgendaKind;
  firm: Firm;
  label: string;
  url?: string;
}

export const KIND_LABEL: Record<AgendaKind, string> = {
  deadline: 'Deadline',
  opens: 'Opens',
  event: 'Event',
  target: 'My target',
};

const KIND_ORDER: Record<AgendaKind, number> = { deadline: 0, target: 1, opens: 2, event: 3 };

/**
 * Dated things for a set of firms between `from` and `to` inclusive. Only exact
 * ISO dates appear: partial or free-text dates ("March (annual)") can't be placed.
 */
export function agendaItems(firms: readonly Firm[], targets: (firmId: string) => string | null | undefined, from: IsoDay, to: IsoDay): AgendaItem[] {
  const out: AgendaItem[] = [];
  const inRange = (d: string | null | undefined): d is IsoDay => isIsoDate(d) && d >= from && d <= to;
  for (const firm of firms) {
    if (inRange(firm.deadline)) out.push({ date: firm.deadline, kind: 'deadline', firm, label: `${firm.name} closes` });
    if (inRange(firm.opens)) out.push({ date: firm.opens, kind: 'opens', firm, label: `${firm.name} opens` });
    const t = targets(firm.id);
    if (inRange(t)) out.push({ date: t, kind: 'target', firm, label: `My target: ${firm.name}` });
    for (const e of firm.prep?.events ?? []) {
      if (inRange(e.date)) out.push({ date: e.date, kind: 'event', firm, label: e.name, url: e.url });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.firm.name.localeCompare(b.firm.name));
}
