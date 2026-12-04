/** UCAS tariff points per A-level grade (2017+ tariff). */
const POINTS: Record<string, number> = { 'A*': 56, A: 48, B: 40, C: 32, D: 24, E: 16 };

export interface Requirement {
  /** e.g. "AAB" when the text states grades */
  grades: string | null;
  /** tariff points required, from grades or an explicit "120 UCAS points" */
  points: number;
  source: 'grades' | 'ucas';
}

/** Split "A*AB" → ["A*","A","B"]. Returns null for anything else. */
export function splitGrades(s: string): string[] | null {
  const cleaned = s.toUpperCase().replace(/[\s,/-]+/g, '');
  const out: string[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const c = cleaned[i];
    if (c === 'A' && cleaned[i + 1] === '*') {
      out.push('A*');
      i++;
    } else if ('ABCDE'.includes(c)) {
      out.push(c);
    } else {
      return null;
    }
  }
  return out.length >= 1 && out.length <= 5 ? out : null;
}

export function gradesToPoints(grades: string[]): number {
  return grades.reduce((sum, g) => sum + (POINTS[g] ?? 0), 0);
}

const GRADE_TRIPLE = /(?<![A-Za-z*])((?:A\*|[A-E]){3})(?![A-Za-z*])/;
const THREE_SAME = /\b(?:3|three)\s+([A-E])s\b/i;
const UCAS = /(\d{2,3})\s*(?:\+\s*)?(?:UCAS)/i;

/**
 * Parse simple entry requirements: "AAB at A level", "ABB (128 UCAS)",
 * "3 Cs at A-level", "120 UCAS points". Returns null if nothing parses.
 */
export function parseRequirement(text: string | null | undefined): Requirement | null {
  if (!text) return null;
  const triple = GRADE_TRIPLE.exec(text);
  if (triple) {
    const g = splitGrades(triple[1]);
    if (g && g.length === 3) return { grades: g.join(''), points: gradesToPoints(g), source: 'grades' };
  }
  const same = THREE_SAME.exec(text);
  if (same) {
    const g = [same[1].toUpperCase(), same[1].toUpperCase(), same[1].toUpperCase()];
    return { grades: g.join(''), points: gradesToPoints(g), source: 'grades' };
  }
  const ucas = UCAS.exec(text);
  if (ucas) {
    const points = Number(ucas[1]);
    if (points >= 40 && points <= 200) return { grades: null, points, source: 'ucas' };
  }
  return null;
}

/** Parse what the user typed as predicted grades, e.g. "A*AB" or "A, A, B". Best three count. */
export function parsePredicted(text: string | null | undefined): { grades: string; points: number } | null {
  if (!text) return null;
  const g = splitGrades(text);
  if (!g || g.length < 3) return null;
  const best = [...g].sort((a, b) => (POINTS[b] ?? 0) - (POINTS[a] ?? 0)).slice(0, 3);
  return { grades: g.join(''), points: gradesToPoints(best) };
}

export type Light = 'green' | 'amber' | 'red';

export interface GradeCheck {
  light: Light;
  label: string;
  requirement: Requirement;
  predicted: { grades: string; points: number };
}

/**
 * Green: predicted meets the requirement. Amber: within one grade (≤ 8 points) below.
 * Red: further below. Null when either side doesn't parse.
 */
export function checkGrades(requirementText: string | null | undefined, predictedText: string | null | undefined): GradeCheck | null {
  const requirement = parseRequirement(requirementText);
  const predicted = parsePredicted(predictedText);
  if (!requirement || !predicted) return null;
  const gap = requirement.points - predicted.points;
  if (gap <= 0) return { light: 'green', label: 'Meets requirement', requirement, predicted };
  if (gap <= 8) return { light: 'amber', label: 'Borderline: one grade short', requirement, predicted };
  return { light: 'red', label: 'Below requirement', requirement, predicted };
}
