import raw from '@data/firms.json';
import type { Firm, FirmsFile } from './schema';

/**
 * The JSON is validated with zod at build time (scripts/validate-data.ts runs
 * before `next build` and `next dev`, and in the unit tests), so the client
 * bundle does not ship zod or re-parse the file on every page load.
 */
const data = raw as unknown as FirmsFile;

export const FIRMS: readonly Firm[] = data.firms;
export const STAGES: readonly string[] = data.stages;
export const DATA_GENERATED_ON = data.generatedOn;
export const DATA_SOURCE = data.source;

const byId = new Map(FIRMS.map((f) => [f.id, f]));
export function getFirm(id: string): Firm | undefined {
  return byId.get(id);
}

export const ALL_CITIES: readonly string[] = Array.from(new Set(FIRMS.flatMap((f) => f.cities))).sort();

export const DEFAULT_NEARBY_CITIES = ['London', 'Chelmsford', 'Tunbridge Wells', 'Guildford'];
