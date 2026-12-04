import { describe, expect, it } from 'vitest';
import { supabaseOrigin } from '@/lib/supabase/url';

describe('supabaseOrigin', () => {
  it('keeps only the origin of whatever was pasted', () => {
    expect(supabaseOrigin('https://abc.supabase.co')).toBe('https://abc.supabase.co');
    expect(supabaseOrigin('https://abc.supabase.co/')).toBe('https://abc.supabase.co');
    expect(supabaseOrigin(' https://abc.supabase.co/rest/v1/ ')).toBe('https://abc.supabase.co');
    expect(supabaseOrigin('abc.supabase.co')).toBe('https://abc.supabase.co');
  });
  it('returns undefined for empty or broken values', () => {
    expect(supabaseOrigin(undefined)).toBeUndefined();
    expect(supabaseOrigin('')).toBeUndefined();
    expect(supabaseOrigin('http://')).toBeUndefined();
  });
});
