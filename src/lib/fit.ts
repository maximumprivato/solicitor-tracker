import type { Firm } from './schema';

export interface Fit {
  score: number; // 0..3 distinct keyword groups matched
  label: 'Strong' | 'Some' | 'Low' | 'Unknown';
  matched: string[];
}

const GROUPS: { label: string; re: RegExp }[] = [
  { label: 'M&A', re: /\bM&A\b|mergers?\b|acquisitions?\b|takeovers?\b/i },
  { label: 'Private equity', re: /private equity|\bPE\b|private capital/i },
  { label: 'Corporate', re: /\bcorporate\b/i },
];

/** M&A / private equity fit from keywords in the firm's "why this firm" points. */
export function maPeFit(firm: Firm): Fit {
  const points = firm.prep?.why_firm ?? [];
  if (points.length === 0) return { score: 0, label: 'Unknown', matched: [] };
  const text = points.join(' \n ');
  const matched = GROUPS.filter((g) => g.re.test(text)).map((g) => g.label);
  const score = matched.length;
  return { score, label: score >= 2 ? 'Strong' : score === 1 ? 'Some' : 'Low', matched };
}
