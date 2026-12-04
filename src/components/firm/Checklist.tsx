'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, Wand2 } from 'lucide-react';
import type { Firm } from '@/lib/schema';
import { suggestedChecklist } from '@/lib/checklist-seed';
import { useProgress, useStore } from '@/lib/store/provider';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { toast } from '../ui/sonner';

export function Checklist({ firm, today }: { firm: Firm; today: string }) {
  const store = useStore();
  const { checklist } = useProgress();
  const items = useMemo(
    () => Object.values(checklist).filter((i) => i.firmId === firm.id).sort((a, b) => a.position - b.position || a.createdAt.localeCompare(b.createdAt)),
    [checklist, firm.id],
  );
  const [label, setLabel] = useState('');
  const suggestions = suggestedChecklist(firm, today);
  const done = items.filter((i) => i.done).length;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    store.addItem(firm.id, label);
    setLabel('');
  };

  return (
    <div id="checklist" className="scroll-mt-24">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-xl font-extrabold uppercase">To-do</h3>
        {items.length > 0 && (
          <span className="tnum text-sm text-muted">
            {done}/{items.length} done
          </span>
        )}
      </div>

      {items.length === 0 && (
        <div className="mb-3 rounded-lg bg-soft p-4 text-[15px]">
          <p>No to-dos yet. Add your own below{suggestions.length ? ', or start from the research for this firm.' : '.'}</p>
          {suggestions.length > 0 && (
            <Button variant="outline" size="sm" className="mt-3" onClick={() => store.seedChecklist(firm.id, suggestions)}>
              <Wand2 aria-hidden />
              Add {suggestions.length} suggested to-do{suggestions.length === 1 ? '' : 's'}
            </Button>
          )}
        </div>
      )}

      <ul className="flex flex-col" aria-label="To-do list">
        {items.map((item, i) => (
          <li key={item.id} className="flex items-center gap-1 border-t border-line">
            <Checkbox id={`todo-${item.id}`} checked={item.done} onCheckedChange={(v) => store.updateItem(item.id, { done: v === true })} className="-ml-2.5" />
            <label htmlFor={`todo-${item.id}`} className={`min-w-0 flex-1 cursor-pointer py-2 text-[15px] ${item.done ? 'text-muted line-through' : ''}`}>
              {item.label}
            </label>
            <Button variant="ghost" size="icon" aria-label={`Move "${item.label}" up`} disabled={i === 0} onClick={() => store.moveItem(item.id, -1)}>
              <ArrowUp aria-hidden />
            </Button>
            <Button variant="ghost" size="icon" aria-label={`Move "${item.label}" down`} disabled={i === items.length - 1} onClick={() => store.moveItem(item.id, 1)}>
              <ArrowDown aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete "${item.label}"`}
              onClick={() => {
                const removed = store.deleteItem(item.id);
                if (removed) toast('To-do deleted', { action: { label: 'Undo', onClick: () => store.restoreItem(removed) }, duration: 5000 });
              }}
            >
              <Trash2 aria-hidden />
            </Button>
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="mt-3 flex gap-2">
        <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Add a to-do, e.g. Draft 500-word answer" aria-label="New to-do" maxLength={200} />
        <Button type="submit" variant="ink" disabled={!label.trim()}>
          <Plus aria-hidden />
          Add
        </Button>
      </form>
    </div>
  );
}
