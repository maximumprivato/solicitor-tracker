export const STAGE_COUNT = 7;
export const APPLIED_INDEX = 1; // "Application sent"
export const OFFER_INDEX = 6;

export function emptyStages(): boolean[] {
  return Array.from({ length: STAGE_COUNT }, () => false);
}

/**
 * Tick or untick one stage.
 * Ticking a stage auto-ticks every earlier one.
 * Unticking a stage leaves the earlier ones alone; later stages are also
 * unticked so the pipeline never shows a later stage without this one.
 */
export function setStage(stages: readonly boolean[], index: number, value: boolean): boolean[] {
  const next = normaliseStages(stages);
  if (index < 0 || index >= STAGE_COUNT) return next;
  if (value) {
    for (let i = 0; i <= index; i++) next[i] = true;
  } else {
    for (let i = index; i < STAGE_COUNT; i++) next[i] = false;
  }
  return next;
}

/** Board drag: set stages up to and including `index` (−1 clears all). */
export function setStagesTo(index: number): boolean[] {
  return Array.from({ length: STAGE_COUNT }, (_, i) => i <= index);
}

export function normaliseStages(stages: readonly boolean[] | null | undefined): boolean[] {
  return Array.from({ length: STAGE_COUNT }, (_, i) => Boolean(stages?.[i]));
}

/** Highest ticked stage index, or −1 when none. */
export function highestStage(stages: readonly boolean[]): number {
  for (let i = STAGE_COUNT - 1; i >= 0; i--) if (stages[i]) return i;
  return -1;
}

export function stagesDone(stages: readonly boolean[]): number {
  return stages.filter(Boolean).length;
}

export function isApplied(stages: readonly boolean[]): boolean {
  return Boolean(stages[APPLIED_INDEX]);
}

/** Would unticking `index` also clear later ticked stages? (used for undo toast) */
export function clearsLaterStages(stages: readonly boolean[], index: number): boolean {
  return stages.slice(index + 1).some(Boolean);
}
