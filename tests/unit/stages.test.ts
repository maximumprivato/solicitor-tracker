import { describe, expect, it } from 'vitest';
import { setStage, setStagesTo, highestStage, isApplied, emptyStages, clearsLaterStages } from '@/lib/stages';

const t = (s: string) => s.split('').map((c) => c === '1');

describe('stage auto-tick', () => {
  it('ticking a later stage ticks every earlier one', () => {
    expect(setStage(emptyStages(), 4, true)).toEqual(t('1111100'));
  });
  it('ticking stage 0 only ticks stage 0', () => {
    expect(setStage(emptyStages(), 0, true)).toEqual(t('1000000'));
  });
  it('unticking leaves earlier stages alone', () => {
    expect(setStage(t('1111000'), 3, false)).toEqual(t('1110000'));
  });
  it('unticking also clears later stages so the pipeline stays consistent', () => {
    expect(setStage(t('1111100'), 1, false)).toEqual(t('1000000'));
    expect(clearsLaterStages(t('1111100'), 1)).toBe(true);
    expect(clearsLaterStages(t('1100000'), 1)).toBe(false);
  });
  it('does not mutate its input', () => {
    const s = emptyStages();
    setStage(s, 3, true);
    expect(s).toEqual(emptyStages());
  });
  it('board drop sets stages up to the column', () => {
    expect(setStagesTo(2)).toEqual(t('1110000'));
    expect(setStagesTo(-1)).toEqual(t('0000000'));
  });
  it('applied means "Application sent" is ticked', () => {
    expect(isApplied(t('1100000'))).toBe(true);
    expect(isApplied(t('1000000'))).toBe(false);
    expect(highestStage(t('1110000'))).toBe(2);
    expect(highestStage(emptyStages())).toBe(-1);
  });
});
