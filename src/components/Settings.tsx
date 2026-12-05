'use client';

import { useRef, useState } from 'react';
import { Download, LogIn, LogOut, RefreshCw, Upload } from 'lucide-react';
import { ALL_CITIES, DEFAULT_NEARBY_CITIES } from '@/lib/firms';
import { deleteAccount, signOut } from '@/lib/auth';
import { parsePredicted } from '@/lib/grades';
import { parseExportFile } from '@/lib/store/export-schema';
import { useProgress, useStore } from '@/lib/store/provider';
import type { DefaultView, Theme } from '@/lib/store/types';
import { supabaseConfigured } from '@/lib/supabase/client';
import { todayLondon } from '@/lib/dates';
import { uuid } from '@/lib/utils';
import { Chip } from './FilterBar';
import { SetPasswordForm } from './SetPasswordForm';
import { PageTitle, Section } from './Section';
import { AuthDialog } from './shell/AuthDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './ui/alert-dialog';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input, Label } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from './ui/sonner';

function Field({ id, label, hint, children }: { id?: string; label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-[13px] text-muted">{hint}</p>}
    </div>
  );
}

export function Settings() {
  const store = useStore();
  const state = useProgress();
  const { profile } = state;
  const fileRef = useRef<HTMLInputElement>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const predicted = parsePredicted(profile.predictedGrades);

  const exportJson = () => {
    const data = JSON.stringify(store.exportData(), null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `apprenticeship-tracker-backup-${todayLondon()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importJson = async (file: File) => {
    const parsed = parseExportFile(await file.text());
    if (!parsed.ok) return toast.error(parsed.error);
    const r = store.importFile(parsed.file);
    toast.success(`Imported: ${r.apps} firm${r.apps === 1 ? '' : 's'} and ${r.items} to-do${r.items === 1 ? '' : 's'} updated. Newer changes were kept.`);
  };

  const nearby = new Set(profile.nearbyCities);
  const toggleCity = (c: string) => {
    const next = nearby.has(c) ? profile.nearbyCities.filter((x) => x !== c) : [...profile.nearbyCities, c];
    store.updateProfile({ nearbyCities: next });
  };

  if (!state.hydrated) return <PageTitle>Settings</PageTitle>;

  return (
    <div className="flex max-w-[760px] flex-col gap-10">
      <PageTitle>Settings</PageTitle>

      <Section title="Account" id="account">
        {state.mode === 'account' ? (
          <div className="flex flex-col gap-4">
            <p>
              Signed in as <strong>{state.email ?? 'your account'}</strong>. Your progress syncs across devices.
            </p>
            {state.syncError && (
              <div role="alert" className="rounded-lg border-l-[3px] border-danger bg-danger-tint p-3 text-[15px]">
                <p className="font-semibold text-danger">Syncing isn&apos;t working yet. Your changes are safe on this device.</p>
                <p className="mt-1 break-words">
                  Server said: <code className="text-[13px]">{state.syncError}</code>
                </p>
              </div>
            )}
            <SetPasswordForm />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => void signOut()}>
                <LogOut aria-hidden />
                Sign out
              </Button>
              <AlertDialog onOpenChange={() => setConfirmText('')}>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" className="text-danger">
                    Delete account
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                  <AlertDialogDescription>This permanently deletes your account and all synced progress, notes and to-dos. Export a backup first if you might want them. Type DELETE to confirm.</AlertDialogDescription>
                  <Input aria-label="Type DELETE to confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      disabled={confirmText !== 'DELETE'}
                      onClick={async () => {
                        const { error } = await deleteAccount();
                        if (error) toast.error(`Could not delete: ${error}`);
                        else toast.success('Account deleted');
                      }}
                    >
                      Delete for ever
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-3">
            <p>You&apos;re using the tracker without an account. Everything is saved on this device only.</p>
            {supabaseConfigured ? (
              <Button variant="primary" onClick={() => setAuthOpen(true)}>
                <LogIn aria-hidden />
                Sign in to sync
              </Button>
            ) : (
              <p className="text-[15px] text-muted">Sign-in isn&apos;t set up on this copy of the app yet (see the README).</p>
            )}
            <AuthDialog open={authOpen} onOpenChange={setAuthOpen} />
          </div>
        )}
      </Section>

      <Section title="About you" id="profile">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="display-name" label="Display name" hint="Used in the dashboard greeting.">
            <Input id="display-name" value={profile.displayName} maxLength={60} onChange={(e) => store.updateProfile({ displayName: e.target.value })} autoComplete="given-name" />
          </Field>
          <Field id="home-town" label="Home town">
            <Input id="home-town" value={profile.homeTown} maxLength={80} onChange={(e) => store.updateProfile({ homeTown: e.target.value })} />
          </Field>
          <div id="grades" className="scroll-mt-24 sm:col-span-2">
            <Field
              id="predicted"
              label="Predicted A-level grades"
              hint={
                profile.predictedGrades ? (
                  predicted ? (
                    <>
                      Read as <strong>{predicted.grades}</strong>, best three = {predicted.points} UCAS points. Used for the traffic light on each firm&apos;s requirements.
                    </>
                  ) : (
                    'Couldn’t read that. Use letters like A*AB or AAB.'
                  )
                ) : (
                  'For example A*AB. Used for the traffic light on each firm’s requirements.'
                )
              }
            >
              <Input id="predicted" value={profile.predictedGrades} maxLength={20} onChange={(e) => store.updateProfile({ predictedGrades: e.target.value.toUpperCase() })} placeholder="e.g. A*AB" className="max-w-[200px]" />
            </Field>
          </div>
        </div>
      </Section>

      <Section title="Display" id="display">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Theme">
            <Select value={profile.theme} onValueChange={(v) => store.updateProfile({ theme: v as Theme })}>
              <SelectTrigger aria-label="Theme">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="system">Match my device</SelectItem>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Firms page layout" hint="Phones always use cards.">
            <Select value={profile.defaultView} onValueChange={(v) => store.updateProfile({ defaultView: v as DefaultView })}>
              <SelectTrigger aria-label="Firms page layout">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="table">Table</SelectItem>
                <SelectItem value="cards">Cards</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </Section>

      <Section title="Within about an hour" id="nearby">
        <p className="mb-3 text-[15px] text-muted">Cities counted by the &ldquo;Within ~1 hour of {profile.homeTown || 'home'}&rdquo; location filter.</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Nearby cities">
          {ALL_CITIES.map((c) => (
            <Chip key={c} pressed={nearby.has(c)} onClick={() => toggleCity(c)}>
              {c}
            </Chip>
          ))}
        </div>
        <Button variant="link" className="mt-2 h-auto whitespace-normal text-left" onClick={() => store.updateProfile({ nearbyCities: [...DEFAULT_NEARBY_CITIES] })}>
          Reset to London, Chelmsford, Tunbridge Wells, Guildford
        </Button>
      </Section>

      <Section title="Reminders" id="reminders">
        <div className="flex flex-col gap-4">
          <Field id="reminder-days" label="Remind me this many days before a favourite's deadline" hint="Used for email reminders, if you turn them on below.">
            <Input
              id="reminder-days"
              type="number"
              inputMode="numeric"
              min={1}
              max={60}
              value={profile.reminderDays}
              onChange={(e) => {
                const n = Math.round(Number(e.target.value));
                if (n >= 1 && n <= 60) store.updateProfile({ reminderDays: n });
              }}
              className="max-w-[120px]"
            />
          </Field>
          <div className="flex items-start">
            <Checkbox id="reminders-opt-in" checked={profile.remindersOptIn} disabled={state.mode !== 'account'} onCheckedChange={(v) => store.updateProfile({ remindersOptIn: v === true })} className="-ml-2.5" />
            <label htmlFor="reminders-opt-in" className="flex min-h-11 flex-col justify-center">
              <span>Email me deadline reminders</span>
              <span className="text-[13px] text-muted">{state.mode === 'account' ? 'A short email each morning when a favourite closes soon. Only sent if email reminders are set up on the server.' : 'Sign in to turn on email reminders.'}</span>
            </label>
          </div>
          {state.mode === 'account' && (
            <div>
              <Button
                variant="outline"
                onClick={() => {
                  store.updateProfile({ icsToken: uuid() });
                  toast.success('New calendar link made. The old link stops working.');
                }}
              >
                <RefreshCw aria-hidden />
                Replace my calendar subscription link
              </Button>
              <p className="mt-1 text-[13px] text-muted">Use this if you shared the link by mistake. You&apos;ll need to subscribe again with the new one.</p>
            </div>
          )}
        </div>
      </Section>

      <Section title="Your data" id="data">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportJson}>
              <Download aria-hidden />
              Export JSON backup
            </Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload aria-hidden />
              Import JSON backup
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Choose a backup file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importJson(f);
                e.target.value = '';
              }}
            />
          </div>
          <p className="text-[13px] text-muted">Importing merges with what&apos;s here: for each firm, whichever was changed most recently wins.</p>
          <div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" className="text-danger">
                  Reset all progress
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle>Reset all progress?</AlertDialogTitle>
                <AlertDialogDescription>
                  This clears every favourite, stage, note, draft and to-do{state.mode === 'account' ? ' on all your devices' : ' on this device'}. Your settings stay. This can&apos;t be undone, so export a backup first.
                </AlertDialogDescription>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      store.resetProgress();
                      toast.success('Progress reset');
                    }}
                  >
                    Reset everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </Section>
    </div>
  );
}
