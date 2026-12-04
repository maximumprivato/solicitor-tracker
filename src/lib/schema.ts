import { z } from 'zod';

/** Only https URLs are ever rendered; anything else fails validation loudly. */
const httpsUrl = z
  .string()
  .refine((u) => u.startsWith('https://'), { message: 'URL must start with https://' });

/**
 * Dates in the data are usually YYYY-MM-DD but a few are partial ("2027-02") or
 * free text ("March (annual)"). They are accepted as strings; only full ISO
 * dates are used for countdowns and derived status (see lib/dates.ts).
 */
const dateish = z.string().min(1).nullable();

export const SCHEMES = ['Yes', 'Other', 'Unconfirmed', 'No'] as const;
export const STATUSES = ['Open', 'Opening soon', 'Unknown', 'Closed', 'No 2027 intake'] as const;

export const PrepSchema = z.object({
  status_note: z.string().default(''),
  process: z.array(z.string()).default([]),
  tests: z.string().default(''),
  requirements: z.string().default(''),
  salary: z.string().default(''),
  questions: z.array(z.string()).default([]),
  why_firm: z.array(z.string()).default([]),
  recent: z.array(z.object({ text: z.string(), url: httpsUrl })).default([]),
  events: z.array(z.object({ name: z.string(), date: z.string(), url: httpsUrl })).default([]),
  tips: z.string().default(''),
  links: z.array(z.object({ label: z.string(), url: httpsUrl })).default([]),
});

export const FirmSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'id must be a lowercase slug'),
  name: z.string().min(1),
  pepGbp: z.number().nullable(),
  scheme: z.enum(SCHEMES),
  status2027: z.enum(STATUSES).nullable(),
  officesText: z.string().nullable(),
  cities: z.array(z.string()),
  places: z.string().nullable(),
  salaryText: z.string().nullable(),
  salaryYear1Gbp: z.number().nullable(),
  opens: dateish,
  deadline: dateish,
  trainingProvider: z.string().nullable(),
  notes: z.string().nullable(),
  applyUrl: httpsUrl.nullable(),
  prep: PrepSchema.nullable(),
});

export const FirmsFileSchema = z
  .object({
    generatedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    source: z.string(),
    stages: z.array(z.string()).length(7, 'There must be exactly 7 stages'),
    firms: z.array(FirmSchema).min(1),
  })
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    for (const f of file.firms) {
      if (seen.has(f.id)) ctx.addIssue({ code: 'custom', message: `Duplicate firm id "${f.id}"` });
      seen.add(f.id);
    }
  });

export type Scheme = (typeof SCHEMES)[number];
export type Status = (typeof STATUSES)[number];
export type Prep = z.infer<typeof PrepSchema>;
export type Firm = z.infer<typeof FirmSchema>;
export type FirmsFile = z.infer<typeof FirmsFileSchema>;

/** Parse and throw a readable error listing every problem with its path. */
export function parseFirmsFile(raw: unknown): FirmsFile {
  const result = FirmsFileSchema.safeParse(raw);
  if (!result.success) {
    const lines = result.error.issues.slice(0, 25).map((i) => {
      const path = i.path
        .map((p) => (typeof p === 'number' ? `[${p}]` : `.${String(p)}`))
        .join('');
      return `  • data/firms.json${path}: ${i.message}`;
    });
    throw new Error(
      `data/firms.json failed validation (${result.error.issues.length} problem(s)):\n${lines.join('\n')}`,
    );
  }
  return result.data;
}
