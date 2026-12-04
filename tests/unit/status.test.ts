import { describe, expect, it } from 'vitest';
import { deriveStatus, daysLeft, deadlineLabel } from '@/lib/status';
import { todayLondon, daysBetween, isIsoDate, addDays, weekdayMon0 } from '@/lib/dates';
import { getFirm } from '@/lib/firms';

describe('deriveStatus', () => {
  it('marks a passed deadline as Closed', () => {
    expect(deriveStatus({ status2027: 'Open', opens: '2026-10-12', deadline: '2027-01-06' }, '2027-01-07')).toBe('Closed');
  });
  it('keeps Open on the deadline day itself', () => {
    expect(deriveStatus({ status2027: 'Open', opens: null, deadline: '2027-01-06' }, '2027-01-06')).toBe('Open');
  });
  it('never overrides "No 2027 intake"', () => {
    expect(deriveStatus({ status2027: 'No 2027 intake', opens: null, deadline: '2026-01-01' }, '2027-01-07')).toBe('No 2027 intake');
  });
  it('opens an "Opening soon" scheme on its opening day', () => {
    expect(deriveStatus({ status2027: 'Opening soon', opens: '2027-01-04', deadline: null }, '2027-01-04')).toBe('Open');
    expect(deriveStatus({ status2027: 'Opening soon', opens: '2027-01-04', deadline: null }, '2027-01-03')).toBe('Opening soon');
  });
  it('ignores partial or free-text dates', () => {
    expect(deriveStatus({ status2027: 'Opening soon', opens: '2027-02', deadline: null }, '2027-03-01')).toBe('Opening soon');
    expect(deriveStatus({ status2027: 'Open', opens: null, deadline: 'March (annual)' }, '2027-12-01')).toBe('Open');
  });
  it('acceptance: with the clock at 2027-01-07, Slaughter and May is Closed and DLA Piper is Open', () => {
    const today = '2027-01-07';
    expect(deriveStatus(getFirm('slaughter-and-may')!, today)).toBe('Closed');
    expect(deriveStatus(getFirm('dla-piper')!, today)).toBe('Open');
  });
  it('passes null through (shown as Unknown)', () => {
    expect(deriveStatus({ status2027: null, opens: null, deadline: null }, '2027-01-07')).toBeNull();
  });
});

describe('daysLeft and labels', () => {
  it('counts whole days', () => {
    expect(daysLeft('2026-12-06', '2026-12-04')).toBe(2);
    expect(daysLeft('2026-12-04', '2026-12-04')).toBe(0);
    expect(daysLeft('2026-12-01', '2026-12-04')).toBe(-3);
    expect(daysLeft(null, '2026-12-04')).toBeNull();
    expect(daysLeft('2027-02', '2026-12-04')).toBeNull();
  });
  it('is unaffected by the BST change (29 Mar 2027)', () => {
    expect(daysBetween('2027-03-27', '2027-04-03')).toBe(7);
    expect(daysBetween('2026-10-24', '2026-10-31')).toBe(7);
  });
  it('labels today, urgent and later', () => {
    expect(deadlineLabel(0)).toEqual({ text: 'Today', urgent: true, past: false });
    expect(deadlineLabel(1)?.text).toBe('Closes in 1 day');
    expect(deadlineLabel(14)).toEqual({ text: 'Closes in 14 days', urgent: true, past: false });
    expect(deadlineLabel(15)?.urgent).toBe(false);
    expect(deadlineLabel(-1)?.text).toBe('Closed');
  });
});

describe('todayLondon', () => {
  it('uses UK time, not UTC, around midnight', () => {
    // 23:30 UTC on 30 June = 00:30 BST on 1 July
    expect(todayLondon(new Date('2027-06-30T23:30:00Z'))).toBe('2027-07-01');
    // 23:30 UTC on 6 Jan = 23:30 GMT on 6 Jan (no offset in winter)
    expect(todayLondon(new Date('2027-01-06T23:30:00Z'))).toBe('2027-01-06');
    expect(todayLondon(new Date('2027-01-07T00:00:00Z'))).toBe('2027-01-07');
  });
});

describe('date helpers', () => {
  it('validates ISO days', () => {
    expect(isIsoDate('2027-02-29')).toBe(false);
    expect(isIsoDate('2028-02-29')).toBe(true);
    expect(isIsoDate('2027-02')).toBe(false);
  });
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
  });
  it('knows weekdays', () => {
    expect(weekdayMon0('2026-12-04')).toBe(4); // Friday
    expect(weekdayMon0('2027-01-04')).toBe(0); // Monday
  });
});
