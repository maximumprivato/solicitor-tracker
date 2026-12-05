'use client';

import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { setPassword } from '@/lib/auth';
import { Button } from './ui/button';
import { Input, Label } from './ui/input';
import { toast } from './ui/sonner';

const MIN = 8;

/** Lets a signed-in user add a password, for signing in to the iPhone home-screen app. */
export function SetPasswordForm() {
  const [pw, setPw] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mismatch = again.length > 0 && pw !== again;

  return (
    <form
      className="flex flex-col gap-3 rounded-lg bg-soft p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const { error } = await setPassword(pw);
        setBusy(false);
        if (error) setError(error);
        else {
          setPw('');
          setAgain('');
          toast.success('Password saved. Use it to sign in to the home-screen app.');
        }
      }}
    >
      <div>
        <p className="font-semibold">Password (for the iPhone home-screen app)</p>
        <p className="text-[13px] text-muted">On iPhone, email links open in Safari, not the home-screen app. Set a password here, then sign in to the app with your email and this password.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="new-password">New password</Label>
          <Input id="new-password" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={MIN} />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="new-password-again">Type it again</Label>
          <Input id="new-password-again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} aria-invalid={mismatch} />
        </div>
      </div>
      <p className="text-[13px] text-muted" aria-live="polite">
        {mismatch ? <span className="text-danger">The two passwords don&apos;t match.</span> : `At least ${MIN} characters.`}
      </p>
      {error && (
        <p role="alert" className="text-[15px] text-danger">
          {error}
        </p>
      )}
      <Button type="submit" variant="ink" className="self-start" disabled={busy || pw.length < MIN || pw !== again}>
        <KeyRound aria-hidden />
        {busy ? 'Saving…' : 'Save password'}
      </Button>
    </form>
  );
}
