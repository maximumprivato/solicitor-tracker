import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parseFirmsFile } from '@/lib/schema';
import { FIRMS } from '@/lib/firms';
import { applyFilters, DEFAULT_FILTERS, parseFilters, filtersToParams, type Filters, type FilterContext } from '@/lib/filters';
import { maPeFit } from '@/lib/fit';
import { wordLimit, countWords } from '@/lib/words';
import { buildIcs, firmEvents } from '@/lib/ics';

const raw = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/firms.json'), 'utf8'));

const ctx: FilterContext = {
  today: '2026-12-04',
  nearbyCities: ['London', 'Chelmsford', 'Tunbridge Wells', 'Guildford'],
  progress: () => undefined,
};
const run = (patch: Partial<Filters>) => applyFilters(FIRMS, { ...DEFAULT_FILTERS, ...patch }, ctx).map((f) => f.name);

describe('data file', () => {
  it('validates with zod', () => {
    const data = parseFirmsFile(raw);
    expect(data.firms).toHaveLength(103);
    expect(data.firms.filter((f) => f.prep)).toHaveLength(57);
  });
  it('throws a clear error on bad data', () => {
    const bad = structuredClone(raw);
    bad.firms[0].applyUrl = 'http://insecure.example';
    expect(() => parseFirmsFile(bad)).toThrow(/firms\[0\]\.applyUrl: URL must start with https/);
  });
});

describe('filters', () => {
  it('default shows Yes + Other schemes', () => {
    const names = run({});
    expect(names).toContain('Kennedys');
    expect(names).not.toContain('Kirkland & Ellis');
  });
  it('Chelmsford returns Kennedys', () => {
    expect(run({ cities: ['Chelmsford'] })).toEqual(['Kennedys']);
  });
  it('min pay £32k without unknown pay returns the 8 top payers', () => {
    const names = run({ minPay: 32000, includeUnknownPay: false });
    expect(names.sort()).toEqual(
      ['A&O Shearman', 'Baker McKenzie', 'Freshfields', 'Gowling WLG', 'Linklaters', 'Simmons & Simmons', 'Weil Gotshal & Manges', 'White & Case'].sort(),
    );
  });
  it('combines filters', () => {
    const names = run({ minPay: 32000, includeUnknownPay: false, status: ['Open'], window: '60' });
    // Open, deadline within 60 days of 4 Dec (by 2 Feb), pay >= £32k
    expect(names).toEqual(['White & Case', 'Simmons & Simmons', 'Weil Gotshal & Manges', 'Freshfields']);
  });
  it('near-Southend toggle covers the configured cities', () => {
    const names = run({ near: true, scheme: ['Yes', 'Other', 'Unconfirmed', 'No'] });
    expect(names).toContain('Cripps');
    expect(names).toContain('Kennedys');
    expect(names).not.toContain('Walker Morris');
  });
  it('sorts by deadline with closed last', () => {
    const names = run({});
    expect(names[0]).toBe('Bates Wells'); // closes today
    expect(names.at(-1)).toBeDefined();
    const idxClosed = names.indexOf('Fladgate');
    const idxNoDeadline = names.indexOf('Baker McKenzie');
    expect(idxClosed).toBeGreaterThan(idxNoDeadline);
  });
  it('round-trips through the URL', () => {
    const f: Filters = { ...DEFAULT_FILTERS, q: 'law', cities: ['London', 'Chelmsford'], near: true, minPay: 32000, includeUnknownPay: false, status: ['Open', 'Opening soon'], window: '60', list: 'fav', sort: 'pay' };
    const params = filtersToParams(f);
    expect(parseFilters(params)).toEqual(f);
    expect(filtersToParams(DEFAULT_FILTERS).toString()).toBe('');
  });
});

describe('misc helpers', () => {
  it('scores M&A / PE fit from why_firm', () => {
    expect(maPeFit(FIRMS.find((f) => f.id === 'weil-gotshal-manges')!).label).toBe('Strong');
    expect(maPeFit(FIRMS.find((f) => f.id === 'kirkland-ellis')!).label).toBe('Unknown');
  });
  it('finds word limits', () => {
    expect(wordLimit('Why Slaughter and May? (500 words)')).toBe(500);
    expect(wordLimit('Incl. 200-word motivation answer')).toBe(200);
    expect(wordLimit('2-minute answer')).toBeNull();
    expect(countWords('  one two\nthree ')).toBe(3);
  });
  it('builds a valid ICS file', () => {
    const ics = buildIcs(firmEvents([FIRMS.find((f) => f.id === 'slaughter-and-may')!], { 'slaughter-and-may': '2026-12-20' }));
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270106');
    expect(ics).toContain('SUMMARY:My target: Slaughter and May');
    expect(ics.split('\r\n').every((l) => l.length <= 75)).toBe(true);
  });
});
