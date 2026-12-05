'use client';

import { useEffect, useState } from 'react';
import { KeyRound, Mail } from 'lucide-react';
import { signInWithEmail, signInWithGoogle, signInWithPassword, verifyEmailCode } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/supabase/client';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input, Label } from '../ui/input';

type Mode = 'link' | 'password';

/** Google sign-in needs setting up in Google Cloud first, so it's hidden unless switched on. */
const googleEnabled = process.env.NEXT_PUBLIC_ENABLE_GOOGLE === '1';

/** True inside an app added to the home screen (links in emails open elsewhere there). */
function isHomeScreenApp(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}

function ErrorText({ error }: { error: string | null }) {
  return error ? (
    <p role="alert" className="text-[15px] text-danger">
      {error}
    </p>
  ) : null;
}

export function AuthDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [mode, setMode] = useState<Mode>('link');
  const [email, setEmail] = useState('');
  const [password, setPasswordValue] = useState('');
  const [sent, setSent] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [homeScreen, setHomeScreen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const standalone = isHomeScreenApp();
    setHomeScreen(standalone);
    setMode(standalone ? 'password' : 'link');
  }, [open]);

  const reset = () => {
    setSent(false);
    setShowCode(false);
    setCode('');
    setPasswordValue('');
    setError(null);
  };

  const run = async (fn: () => Promise<{ error: string | null }>, onOk: () => void) => {
    setBusy(true);
    setError(null);
    const { error } = await fn();
    setBusy(false);
    if (error) setError(error);
    else onOk();
  };

  const switchMode = (m: Mode) => {
    reset();
    setMode(m);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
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
        ) : mode === 'password' ? (
          <div className="flex flex-col gap-4">
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => signInWithPassword(email.trim(), password), () => onOpenChange(false));
              }}
            >
              <div className="flex flex-col gap-1">
                <Label htmlFor="auth-email-pw">Email</Label>
                <Input id="auth-email-pw" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="auth-password">Password</Label>
                <Input id="auth-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPasswordValue(e.target.value)} />
              </div>
              <Button type="submit" variant="primary" disabled={busy || !email.includes('@') || password.length === 0}>
                <KeyRound aria-hidden />
                {busy ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
            <ErrorText error={error} />
            <p className="text-[13px] text-muted">
              No password yet? Sign in with an email link in Safari or on your laptop first, then set one in <strong>Settings → Account</strong>.
            </p>
            <button type="button" className="self-start text-sm underline underline-offset-2" onClick={() => switchMode('link')}>
              Email me a sign-in link instead
            </button>
          </div>
        ) : sent ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-lg bg-soft p-4">
              <p className="font-semibold">Check your inbox</p>
              <p className="mt-1 text-[15px]">We sent a sign-in link to {email}. Open it and you&apos;ll be signed in in the browser it opens in.</p>
            </div>
            {showCode ? (
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(() => verifyEmailCode(email.trim(), code.trim()), () => onOpenChange(false));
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
            ) : (
              <button type="button" className="self-start text-sm underline underline-offset-2" onClick={() => setShowCode(true)}>
                The email has a code? Enter it here
              </button>
            )}
            <ErrorText error={error} />
            <button type="button" className="self-start text-sm underline underline-offset-2" onClick={reset}>
              Use a different email or send again
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {homeScreen && (
              <p className="rounded-lg bg-soft p-3 text-[15px]">
                In the home-screen app, sign in with a password: email links open in Safari instead of here.
              </p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void run(() => signInWithEmail(email.trim()), () => setSent(true));
              }}
              className="flex flex-col gap-2"
            >
              <Label htmlFor="auth-email">Email</Label>
              <Input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              <Button type="submit" variant="primary" disabled={busy || !email.includes('@')}>
                <Mail aria-hidden />
                {busy ? 'Sending…' : 'Email me a sign-in link'}
              </Button>
            </form>
            <ErrorText error={error} />
            <div className="flex items-center gap-3 text-sm text-muted">
              <span className="h-px flex-1 bg-line" />
              or
              <span className="h-px flex-1 bg-line" />
            </div>
            <Button variant="outline" onClick={() => switchMode('password')}>
              <KeyRound aria-hidden />
              Sign in with a password
            </Button>
            {googleEnabled && (
              <Button variant="outline" onClick={() => void run(signInWithGoogle, () => undefined)}>
                Continue with Google
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
