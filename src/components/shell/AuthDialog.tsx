'use client';

import { useState } from 'react';
import { Mail } from 'lucide-react';
import { signInWithEmail, signInWithGoogle, verifyEmailCode } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/supabase/client';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input, Label } from '../ui/input';

export function AuthDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await signInWithEmail(email.trim());
    setBusy(false);
    if (error) setError(error);
    else setSent(true);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) {
          setSent(false);
          setCode('');
          setError(null);
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sign in to sync</DialogTitle>
          <DialogDescription>Your progress is saved to your account and appears on your phone and laptop.</DialogDescription>
        </DialogHeader>
        {!supabaseConfigured ? (
          <p className="rounded-lg bg-soft p-4 text-[15px]">
            Accounts aren&apos;t switched on for this copy of the app yet (no Supabase keys). Everything still works and is saved on this device. The README explains how to turn on sign-in.
          </p>
        ) : sent ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg bg-soft p-4">
              <p className="font-semibold">Check your inbox</p>
              <p className="mt-1 text-[15px]">
                We emailed {email}. Type the code from the email below to sign in here. (Tapping the link signs in whichever browser it opens in, which on iPhone is Safari, not the home-screen app.)
              </p>
            </div>
            <form
              className="flex flex-col gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                setError(null);
                const { error } = await verifyEmailCode(email.trim(), code.trim());
                setBusy(false);
                if (error) setError(error);
                else onOpenChange(false);
              }}
            >
              <Label htmlFor="auth-code">Code from the email</Label>
              <Input
                id="auth-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={10}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="tnum text-lg tracking-[0.3em]"
              />
              <Button type="submit" variant="primary" disabled={busy || code.length < 6}>
                {busy ? 'Checking…' : 'Sign in'}
              </Button>
            </form>
            <button type="button" className="self-start text-sm underline underline-offset-2" onClick={() => { setSent(false); setCode(''); setError(null); }}>
              Use a different email or send again
            </button>
            {error && (
              <p role="alert" className="text-[15px] text-danger">
                {error}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <form onSubmit={submit} className="flex flex-col gap-2">
              <Label htmlFor="auth-email">Email</Label>
              <Input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              <Button type="submit" variant="primary" disabled={busy || !email.includes('@')}>
                <Mail aria-hidden />
                {busy ? 'Sending…' : 'Email me a sign-in code'}
              </Button>
            </form>
            <div className="flex items-center gap-3 text-sm text-muted">
              <span className="h-px flex-1 bg-line" />
              or
              <span className="h-px flex-1 bg-line" />
            </div>
            <Button
              variant="outline"
              onClick={async () => {
                const { error } = await signInWithGoogle();
                if (error) setError(error);
              }}
            >
              Continue with Google
            </Button>
            {error && (
              <p role="alert" className="text-[15px] text-danger">
                {error}
              </p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
