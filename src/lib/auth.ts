'use client';

import { getSupabase } from './supabase/client';

function callbackUrl(): string {
  return `${window.location.origin}/auth/callback`;
}

export async function signInWithEmail(email: string): Promise<{ error: string | null }> {
  const sb = await getSupabase();
  if (!sb) return { error: 'Accounts are not set up on this deployment yet.' };
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: callbackUrl(), shouldCreateUser: true } });
  return { error: error?.message ?? null };
}

/**
 * Sign in with the code from the email instead of the link. Needed for the
 * iPhone home-screen app: links in emails open in Safari, which keeps a
 * separate sign-in from the home-screen app.
 */
export async function verifyEmailCode(email: string, code: string): Promise<{ error: string | null }> {
  const sb = await getSupabase();
  if (!sb) return { error: 'Accounts are not set up on this deployment yet.' };
  const { error } = await sb.auth.verifyOtp({ email, token: code, type: 'email' });
  if (!error) return { error: null };
  if (/expired|invalid/i.test(error.message)) return { error: 'That code is wrong or has expired. Check the newest email, or send a new one.' };
  return { error: error.message };
}

/** Email + password sign-in: used in the iPhone home-screen app, where email links open in Safari instead. */
export async function signInWithPassword(email: string, password: string): Promise<{ error: string | null }> {
  const sb = await getSupabase();
  if (!sb) return { error: 'Accounts are not set up on this deployment yet.' };
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (!error) return { error: null };
  if (/invalid login credentials/i.test(error.message)) {
    return { error: 'Wrong email or password. No password yet? Sign in with an email link in Safari or on your laptop, then set one in Settings → Account.' };
  }
  return { error: error.message };
}

/** Set or change the signed-in user's password. */
export async function setPassword(password: string): Promise<{ error: string | null }> {
  const sb = await getSupabase();
  if (!sb) return { error: 'Not signed in.' };
  const { error } = await sb.auth.updateUser({ password });
  if (!error) return { error: null };
  if (/reauthenticat/i.test(error.message)) return { error: 'For security, sign out and sign in again with an email link, then set the password straight away.' };
  if (/same/i.test(error.message)) return { error: 'That is already your password.' };
  return { error: error.message };
}

export async function signInWithGoogle(): Promise<{ error: string | null }> {
  const sb = await getSupabase();
  if (!sb) return { error: 'Accounts are not set up on this deployment yet.' };
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl() } });
  return { error: error?.message ?? null };
}

export async function signOut(): Promise<void> {
  const sb = await getSupabase();
  await sb?.auth.signOut();
}

/** Permanently deletes the signed-in user (and, via ON DELETE CASCADE, all their rows). */
export async function deleteAccount(): Promise<{ error: string | null }> {
  const sb = await getSupabase();
  if (!sb) return { error: 'Not signed in.' };
  const { error } = await sb.rpc('delete_my_account');
  if (error) return { error: error.message };
  await sb.auth.signOut();
  return { error: null };
}
