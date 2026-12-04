'use client';

import { useApp, useStore } from '@/lib/store/provider';
import { APPLIED_INDEX, clearsLaterStages, isApplied } from '@/lib/stages';
import { Checkbox } from './ui/checkbox';
import { toast } from './ui/sonner';

export function useStageToggle(firmId: string, firmName: string) {
  const store = useStore();
  return (index: number, value: boolean, label: string) => {
    const before = store.getApp(firmId).stages;
    const clears = !value && clearsLaterStages(before, index);
    store.setStage(firmId, index, value);
    if (clears) {
      toast(`Unticked ${label} and later stages for ${firmName}`, {
        action: { label: 'Undo', onClick: () => store.restoreStages(firmId, before) },
        duration: 6000,
      });
    }
  };
}

export function AppliedCheckbox({ firmId, firmName }: { firmId: string; firmName: string }) {
  const { stages } = useApp(firmId);
  const toggle = useStageToggle(firmId, firmName);
  const applied = isApplied(stages);
  return (
    <Checkbox
      checked={applied}
      onClick={(e) => e.stopPropagation()}
      onCheckedChange={(v) => toggle(APPLIED_INDEX, v === true, '"Application sent"')}
      aria-label={`Applied to ${firmName}`}
      data-testid={`applied-${firmId}`}
    />
  );
}
