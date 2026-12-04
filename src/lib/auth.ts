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
