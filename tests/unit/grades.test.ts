import { describe, expect, it } from 'vitest';
import { parseRequirement, parsePredicted, checkGrades } from '@/lib/grades';
import { FIRMS } from '@/lib/firms';

describe('grade parser', () => {
  it.each([
    ['AAB at A level (predicted or achieved)', 'AAB', 136],
    ['ABB at A-level; five GCSEs', 'ABB', 128],
    ['Three A-levels at BCC (predicted or achieved)', 'BCC', 104],
    ['three A-levels at C or above (CCC); equivalents', 'CCC', 96],
    ['Minimum CCC at A-level (or 98 UCAS points)', 'CCC', 96],
    ['3 Cs at A-level (achieved or predicted)', 'CCC', 96],
    ['ABB (128 UCAS) from top three A-levels', 'ABB', 128],
  ])('parses grades in %s', (text, grades, points) => {
    expect(parseRequirement(text)).toMatchObject({ grades, points, source: 'grades' });
  });

  it('parses UCAS points when no grades are given', () => {
    expect(parseRequirement('Three A-levels (equivalent to 120 UCAS points); five GCSEs')).toEqual({ grades: null, points: 120, source: 'ucas' });
    expect(parseRequirement('On track for 96 UCAS points (A-levels or equivalent)')).toMatchObject({ points: 96 });
  });

  it('returns null when nothing parses', () => {
    expect(parseRequirement('Excellent academic record (no grades published)')).toBeNull();
    expect(parseRequirement('')).toBeNull();
    expect(parseRequirement(null)).toBeNull();
    // Acronyms like LLB, SJT, BPP must not be mistaken for grades
    expect(parseRequirement('BPP LLB plus SJT')).toBeNull();
  });

  it('parses predicted grades in several formats and keeps the best three', () => {
    expect(parsePredicted('A*AB')).toEqual({ grades: 'A*AB', points: 144 });
    expect(parsePredicted('a, a, b')).toEqual({ grades: 'AAB', points: 136 });
    expect(parsePredicted('A*ABC')).toMatchObject({ points: 144 });
    expect(parsePredicted('AB')).toBeNull();
    expect(parsePredicted('great')).toBeNull();
  });

  it('gives a traffic light', () => {
    expect(checkGrades('AAB at A level', 'AAA')?.light).toBe('green');
    expect(checkGrades('AAB at A level', 'ABB')?.light).toBe('amber');
    expect(checkGrades('AAB at A level', 'BBC')?.light).toBe('red');
    expect(checkGrades('120 UCAS points', 'BBB')?.light).toBe('green');
    expect(checkGrades('Excellent record', 'AAA')).toBeNull();
  });

  it('parses most requirement texts in the seed data', () => {
    const texts = FIRMS.map((f) => f.prep?.requirements).filter((t): t is string => Boolean(t));
    const parsed = texts.filter((t) => parseRequirement(t));
    expect(parsed.length / texts.length).toBeGreaterThan(0.7);
  });
});
