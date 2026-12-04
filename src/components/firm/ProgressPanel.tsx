'use client';

import { useEffect } from 'react';
import type { Firm } from '@/lib/schema';
import { STAGES } from '@/lib/firms';
import { isIsoDate } from '@/lib/dates';
import { useApp, useStore } from '@/lib/store/provider';
import { OUTCOMES, type Outcome, type Priority } from '@/lib/store/types';
import { cn } from '@/lib/utils';
import { useStageToggle } from '../AppliedCheckbox';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Checklist } from './Checklist';
import { AutosaveTextarea } from './NotesEditor';
import { StarButton } from '../StarButton';

export function ProgressPanel({ firm, today, focus }: { firm: Firm; today: string; focus?: string | null }) {
  const store = useStore();
  const app = useApp(firm.id);
  const toggle = useStageToggle(firm.id, firm.name);

  useEffect(() => {
    if (focus === 'checklist') document.getElementById('checklist')?.scrollIntoView({ block: 'start' });
  }, [focus]);

  const deadlineIso = isIsoDate(firm.deadline) ? firm.deadline : undefined;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center gap-2 rounded-lg bg-soft px-2">
        <StarButton firmId={firm.id} firmName={firm.name} />
        <span className="text-[15px]">{app.favourite ? 'On your shortlist' : 'Star to add to your shortlist'}</span>
      </div>

      <fieldset>
        <legend className="mb-2 font-display text-xl font-extrabold uppercase">Stages</legend>
        <ol className="flex flex-col">
          {STAGES.map((label, i) => (
            <li key={label} className="flex items-center border-t border-line">
              <Checkbox
                id={`stage-${i}`}
                checked={app.stages[i]}
                onCheckedChange={(v) => toggle(i, v === true, `"${label}"`)}
                data-testid={`stage-${i}`}
                className="-ml-2.5"
              />
              <label htmlFor={`stage-${i}`} className={cn('flex min-h-11 flex-1 cursor-pointer items-center gap-3', app.stages[i] && 'font-semibold')}>
                <span className="tnum w-5 text-sm text-muted">{i + 1}</span>
                {label}
              </label>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[13px] text-muted">Ticking a later stage ticks the earlier ones too.</p>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium" id="outcome-label">
            Outcome
          </label>
          <Select value={app.outcome ?? 'none'} onValueChange={(v) => store.setOutcome(firm.id, v === 'none' ? null : (v as Outcome))}>
            <SelectTrigger aria-labelledby="outcome-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No outcome yet</SelectItem>
              {OUTCOMES.map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" id="priority-label">
            Priority
          </label>
          <Select value={app.priority ? String(app.priority) : 'none'} onValueChange={(v) => store.setPriority(firm.id, v === 'none' ? null : (Number(v) as Priority))}>
            <SelectTrigger aria-labelledby="priority-label">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Not set</SelectItem>
              <SelectItem value="1">1 · Top</SelectItem>
              <SelectItem value="2">2 · Medium</SelectItem>
              <SelectItem value="3">3 · Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <label htmlFor="my-deadline" className="mb-1 block text-sm font-medium">
            My target date
          </label>
          <Input id="my-deadline" type="date" value={app.myDeadline ?? ''} max={deadlineIso} onChange={(e) => store.setMyDeadline(firm.id, e.target.value || null)} />
          {app.myDeadline && deadlineIso && app.myDeadline > deadlineIso && <p className="mt-1 text-[13px] text-danger">This is after the real deadline.</p>}
        </div>
      </div>

      <AutosaveTextarea id={`notes-${firm.id}`} label="Notes" value={app.notes} updatedAt={app.notes ? app.updatedAt : null} onCommit={(t) => store.setNotes(firm.id, t)} placeholder="Anything to remember: contacts, what you wrote, how it went…" />

      <Checklist firm={firm} today={today} />
    </div>
  );
}
