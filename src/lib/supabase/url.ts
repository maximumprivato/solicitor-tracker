/**
 * The Supabase dashboard sometimes shows the project address with a path on the
 * end (e.g. "https://abc.supabase.co/rest/v1/"). supabase-js needs just the
 * origin, so anything after the host is dropped. Returns undefined if unusable.
 */
export function supabaseOrigin(raw: string | undefined): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  try {
    const u = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return u.origin;
  } catch {
    return undefined;
  }
}
