'use client';

import { useProgress, useStore } from '@/lib/store/provider';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { toast } from '../ui/sonner';

/** Shown once after the first sign-in on a device that has guest progress. */
export function ImportGuestDialog() {
  const store = useStore();
  const { pendingImport } = useProgress();
  if (!pendingImport) return null;
  const favs = Object.values(pendingImport.applications).filter((a) => a.favourite).length;
  const started = Object.values(pendingImport.applications).filter((a) => a.stages.some(Boolean)).length;
  const todos = Object.keys(pendingImport.checklist).length;
  return (
    <Dialog open onOpenChange={(o) => !o && store.declineGuestImport()}>
      <DialogContent hideClose>
        <DialogHeader>
          <DialogTitle>Import progress from this device?</DialogTitle>
          <DialogDescription>
            Before signing in you saved {favs} favourite{favs === 1 ? '' : 's'}, progress on {started} firm{started === 1 ? '' : 's'} and {todos} to-do{todos === 1 ? '' : 's'} here. Importing merges them into your account; where both have the same firm, the most recent change wins.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => store.declineGuestImport()}>
            Not now
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              const r = store.acceptGuestImport();
              toast.success(`Imported ${r.apps} firm${r.apps === 1 ? '' : 's'} and ${r.items} to-do${r.items === 1 ? '' : 's'}`);
            }}
          >
            Import progress
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
