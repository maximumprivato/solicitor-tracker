import { z } from 'zod';
import { OUTCOMES, type ExportFile } from './types';

const iso = z.string().min(10);

const AppSchema = z.object({
  firmId: z.string().min(1),
  favourite: z.boolean().default(false),
  stages: z.array(z.boolean()).default([]),
  outcome: z.enum(OUTCOMES).nullable().default(null),
  notes: z.string().default(''),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable().default(null),
  myDeadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null),
  drafts: z.record(z.string(), z.string()).default({}),
  updatedAt: iso,
});

const ItemSchema = z.object({
  id: z.string().min(1),
  firmId: z.string().min(1),
  label: z.string().min(1),
  done: z.boolean().default(false),
  position: z.number().int().default(0),
  createdAt: iso,
  updatedAt: iso,
});

const ProfileSchema = z.object({
  displayName: z.string().default(''),
  homeTown: z.string().default('Southend-on-Sea'),
  predictedGrades: z.string().default(''),
  defaultView: z.enum(['table', 'cards']).default('table'),
  reminderDays: z.number().int().min(1).max(60).default(7),
  nearbyCities: z.array(z.string()).default([]),
  theme: z.enum(['system', 'light', 'dark']).default('system'),
  remindersOptIn: z.boolean().default(false),
  icsToken: z.string().nullable().default(null),
  updatedAt: iso,
});

export const ExportFileSchema = z.object({
  app: z.literal('solicitor-apprenticeship-tracker'),
  version: z.literal(1),
  exportedAt: z.string(),
  applications: z.array(AppSchema),
  checklist: z.array(ItemSchema),
  profile: ProfileSchema,
});

/** Validates an uploaded backup; returns a readable error instead of throwing. */
export function parseExportFile(text: string): { ok: true; file: ExportFile } | { ok: false; error: string } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  const r = ExportFileSchema.safeParse(json);
  if (!r.success) {
    const first = r.error.issues[0];
    return { ok: false, error: `That doesn't look like a backup from this app (${first.path.join('.') || 'file'}: ${first.message}).` };
  }
  return { ok: true, file: r.data };
}
