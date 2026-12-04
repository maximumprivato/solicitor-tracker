'use client';

import { useState } from 'react';
import { Mail } from 'lucide-react';
import { signInWithEmail, signInWithGoogle } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/supabase/client';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input, Label } from '../ui/input';

export function AuthDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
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
          <div className="rounded-lg bg-soft p-4">
            <p className="font-semibold">Check your inbox</p>
            <p className="mt-1 text-[15px]">We sent a sign-in link to {email}. Open it on this device or any other: you&apos;ll be signed in there.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <form onSubmit={submit} className="flex flex-col gap-2">
              <Label htmlFor="auth-email">Email</Label>
              <Input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              <Button type="submit" variant="primary" disabled={busy || !email.includes('@')}>
                <Mail aria-hidden />
                {busy ? 'Sending…' : 'Email me a sign-in link'}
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
