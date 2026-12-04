'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase/client';

/**
 * Magic-link and Google sign-in land here. supabase-js reads the tokens from the
 * URL (implicit flow) and stores the session; then we go to the dashboard.
 */
export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    const err = hash.get('error_description') ?? query.get('error_description');
    if (err) {
      setError(err);
      return;
    }
    let done = false;
    void getSupabase().then(async (sb) => {
      if (!sb) return router.replace('/');
      const { data } = sb.auth.onAuthStateChange((_e, session) => {
        if (session && !done) {
          done = true;
          router.replace('/');
        }
      });
      const { data: s } = await sb.auth.getSession();
      if (s.session && !done) {
        done = true;
        router.replace('/');
      }
      setTimeout(() => {
        data.subscription.unsubscribe();
        if (!done) setError('That sign-in link has expired or was already used. Please request a new one.');
      }, 8000);
    });
  }, [router]);

  return (
    <div className="section-rule max-w-lg">
      <h1 className="text-[34px] font-extrabold uppercase leading-none">{error ? 'Sign-in failed' : 'Signing you in…'}</h1>
      {error && (
        <p role="alert" className="mt-3 text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
