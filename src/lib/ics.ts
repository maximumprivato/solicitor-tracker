import type { Firm } from './schema';
import { addDays, isIsoDate, type IsoDay } from './dates';

export interface IcsEvent {
  uid: string;
  date: IsoDay;
  summary: string;
  description?: string;
  url?: string | null;
}

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\;');
}

/** RFC 5545 line folding at 75 octets. */
function fold(line: string): string {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    parts.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  parts.push(rest);
  return parts.join('\r\n');
}

const compact = (d: IsoDay) => d.replace(/-/g, '');

export function buildIcs(events: IcsEvent[], calName = 'Solicitor apprenticeship deadlines'): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Apprentice Tracker//Solicitor Apprenticeship Tracker//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(calName)}`,
    'X-WR-TIMEZONE:Europe/London',
  ];
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(e.date, 1))}`,
      `SUMMARY:${esc(e.summary)}`,
    );
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`);
    if (e.url && e.url.startsWith('https://')) lines.push(`URL:${e.url}`);
    lines.push('TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Deadlines, openings, prep events and personal targets for the given firms. */
export function firmEvents(
  firms: Firm[],
  targets: Record<string, string | null | undefined> = {},
): IcsEvent[] {
  const out: IcsEvent[] = [];
  for (const f of firms) {
    if (isIsoDate(f.deadline))
      out.push({ uid: `deadline-${f.id}@apprentice-tracker`, date: f.deadline, summary: `Deadline: ${f.name}`, description: 'Solicitor apprenticeship application deadline. Verify the time on the firm site.', url: f.applyUrl });
    if (isIsoDate(f.opens))
      out.push({ uid: `opens-${f.id}@apprentice-tracker`, date: f.opens, summary: `Opens: ${f.name}`, url: f.applyUrl });
    f.prep?.events.forEach((e, i) => {
      if (isIsoDate(e.date)) out.push({ uid: `event-${f.id}-${i}@apprentice-tracker`, date: e.date, summary: `${f.name}: ${e.name}`, url: e.url });
    });
    const t = targets[f.id];
    if (isIsoDate(t)) out.push({ uid: `target-${f.id}@apprentice-tracker`, date: t, summary: `My target: ${f.name}`, description: 'Personal target date to finish this application.' });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
