'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Info, PenLine } from 'lucide-react';
import type { Firm } from '@/lib/schema';
import { checkGrades, type Light } from '@/lib/grades';
import { displayDateish, isIsoDate } from '@/lib/dates';
import { wordLimit } from '@/lib/words';
import { useApp, useProgress, useStore } from '@/lib/store/provider';
import { cn } from '@/lib/utils';
import { ExternalLink } from '../ExternalLink';
import { Button } from '../ui/button';
import { toast } from '../ui/sonner';
import { AutosaveTextarea } from './NotesEditor';

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line pt-4">
      <h3 className="mb-2 font-display text-xl font-extrabold uppercase">{title}</h3>
      {children}
    </section>
  );
}

const LIGHT_STYLE: Record<Light, { dot: string; text: string; word: string }> = {
  green: { dot: 'bg-success', text: 'text-success', word: 'Green' },
  amber: { dot: 'bg-warning', text: 'text-warning-text', word: 'Amber' },
  red: { dot: 'bg-danger', text: 'text-danger', word: 'Red' },
};

function Requirements({ text }: { text: string }) {
  const { profile } = useProgress();
  const check = checkGrades(text, profile.predictedGrades);
  return (
    <Block title="Requirements">
      <p>{text}</p>
      {check ? (
        <p className={cn('mt-2 flex items-center gap-2 text-[15px] font-semibold', LIGHT_STYLE[check.light].text)} data-testid="grade-check">
          <span className={cn('inline-block h-3 w-3 rounded-full', LIGHT_STYLE[check.light].dot)} aria-hidden />
          {LIGHT_STYLE[check.light].word}: {check.label}
          <span className="font-normal text-muted">
            (you: {check.predicted.grades}, {check.predicted.points} pts · needs {check.requirement.grades ?? 'UCAS'} {check.requirement.points} pts)
          </span>
        </p>
      ) : !profile.predictedGrades ? (
        <p className="mt-2 text-[13px] text-muted">
          <Link href="/settings#grades" className="underline underline-offset-2">
            Add your predicted grades
          </Link>{' '}
          to see how you compare.
        </p>
      ) : null}
    </Block>
  );
}

function Question({ firm, index, question }: { firm: Firm; index: number; question: string }) {
  const store = useStore();
  const app = useApp(firm.id);
  const key = `q${index}`;
  const draft = app.drafts[key] ?? '';
  const [open, setOpen] = useState(draft.length > 0);
  const limit = wordLimit(question);
  return (
    <li className="border-t border-line py-3 first:border-t-0">
      <p className="font-medium">{question}</p>
      {open ? (
        <div className="mt-2">
          <AutosaveTextarea
            id={`draft-${firm.id}-${index}`}
            label="Your draft"
            value={draft}
            updatedAt={draft ? app.updatedAt : null}
            limit={limit}
            rows={8}
            onCommit={(t) => store.setDraft(firm.id, key, t)}
          />
        </div>
      ) : (
        <Button variant="outline" size="sm" className="mt-2" onClick={() => setOpen(true)}>
          <PenLine aria-hidden />
          Draft answer{limit ? ` (${limit} words)` : ''}
        </Button>
      )}
    </li>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Copy this point"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          toast.error('Could not copy. Select the text and copy it instead.');
        }
      }}
    >
      {done ? <Check aria-hidden className="text-success" /> : <Copy aria-hidden />}
    </Button>
  );
}

export function PrepPanel({ firm, today }: { firm: Firm; today: string }) {
  const p = firm.prep;
  if (!p) {
    return <p className="rounded-lg bg-soft p-4">No application research for this firm yet. The Overview tab has everything that is known.</p>;
  }
  return (
    <div className="flex flex-col gap-6">
      {p.status_note && (
        <div className="flex gap-3 rounded-lg border-l-[3px] border-ink bg-soft p-4" role="note">
          <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <p>{p.status_note}</p>
        </div>
      )}

      {p.process.length > 0 && (
        <Block title={`Process · ${p.process.length} step${p.process.length === 1 ? '' : 's'}`}>
          <ol className="flex flex-col">
            {p.process.map((step, i) => (
              <li key={i} className="relative flex gap-3 pb-3 last:pb-0">
                <span className="tnum z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-bg">{i + 1}</span>
                {i < p.process.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-28px)] w-0.5 bg-line" aria-hidden />}
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </Block>
      )}

      {p.tests && (
        <Block title="Tests">
          <p>{p.tests}</p>
        </Block>
      )}

      {p.requirements && <Requirements text={p.requirements} />}

      {p.salary && (
        <Block title="Pay">
          <p>{p.salary}</p>
        </Block>
      )}

      {p.questions.length > 0 && (
        <Block title="Application questions">
          <ul>
            {p.questions.map((q, i) => (
              <Question key={i} firm={firm} index={i} question={q} />
            ))}
          </ul>
        </Block>
      )}

      {p.why_firm.length > 0 && (
        <Block title={`Why ${firm.name}?`}>
          <ul className="flex flex-col">
            {p.why_firm.map((w, i) => (
              <li key={i} className="flex items-start gap-1 border-t border-line py-1 first:border-t-0">
                <span className="flex-1 py-2.5">{w}</span>
                <CopyButton text={w} />
              </li>
            ))}
          </ul>
        </Block>
      )}

      {p.recent.length > 0 && (
        <Block title="Recent news">
          <ul className="flex flex-col gap-2">
            {p.recent.map((r) => (
              <li key={r.url + r.text}>
                <ExternalLink href={r.url}>{r.text}</ExternalLink>
              </li>
            ))}
          </ul>
        </Block>
      )}

      {p.events.length > 0 && (
        <Block title="Events">
          <ul className="flex flex-col">
            {p.events.map((e) => {
              const past = isIsoDate(e.date) && e.date < today;
              return (
                <li key={e.name + e.date} className="border-t border-line py-2.5 first:border-t-0">
                  <div className="tnum text-sm text-muted">
                    {isIsoDate(e.date) ? displayDateish(e.date) : e.date}
                    {past && ' · Past'}
                  </div>
                  <ExternalLink href={e.url}>{e.name}</ExternalLink>
                </li>
              );
            })}
          </ul>
        </Block>
      )}

      {p.tips && (
        <Block title="Tips">
          <p>{p.tips}</p>
        </Block>
      )}

      {p.links.length > 0 && (
        <Block title="Links">
          <ul className="flex flex-col gap-2">
            {p.links.map((l) => (
              <li key={l.url}>
                <ExternalLink href={l.url}>{l.label}</ExternalLink>
              </li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  );
}
