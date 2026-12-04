import { describe, expect, it } from 'vitest';
import { FIRMS, getFirm } from '@/lib/firms';
import { agendaItems } from '@/lib/agenda';
import { parseExportFile } from '@/lib/store/export-schema';
import { defaultProfile, emptyRecord } from '@/lib/store/defaults';

describe('agendaItems', () => {
  it('lists only exact dates inside the range, sorted', () => {
    const items = agendaItems(FIRMS, () => null, '2026-12-01', '2026-12-07');
    expect(items.length).toBeGreaterThan(0);
    for (const i of items) {
      expect(i.date >= '2026-12-01' && i.date <= '2026-12-07').toBe(true);
      expect(i.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(items.map((i) => i.date)).toEqual([...items.map((i) => i.date)].sort());
    expect(items.some((i) => i.kind === 'deadline' && i.firm.id === 'bristows')).toBe(true);
  });

  it('includes personal target dates', () => {
    const weil = getFirm('weil-gotshal-manges')!;
    const items = agendaItems([weil], () => '2026-12-08', '2026-12-08', '2026-12-08');
    expect(items).toEqual([expect.objectContaining({ kind: 'target', date: '2026-12-08' })]);
  });

  it('never places free-text or partial dates', () => {
    const bclp = FIRMS.find((f) => f.deadline === 'March (annual)')!;
    expect(agendaItems([bclp], () => null, '2000-01-01', '2100-01-01').filter((i) => i.kind !== 'event')).toEqual([]);
  });
});

describe('parseExportFile', () => {
  const file = {
    app: 'solicitor-apprenticeship-tracker',
    version: 1,
    exportedAt: '2026-12-04T10:00:00.000Z',
    applications: [{ ...emptyRecord('white-case'), favourite: true, updatedAt: '2026-12-04T10:00:00.000Z' }],
    checklist: [],
    profile: { ...defaultProfile(), updatedAt: '2026-12-04T10:00:00.000Z' },
  };

  it('accepts a backup made by the app', () => {
    const r = parseExportFile(JSON.stringify(file));
    expect(r.ok).toBe(true);
  });

  it('rejects other JSON with a readable message', () => {
    const r = parseExportFile(JSON.stringify({ hello: 'world' }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/backup from this app/);
    expect(parseExportFile('not json').ok).toBe(false);
  });
});
