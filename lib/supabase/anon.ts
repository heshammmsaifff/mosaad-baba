import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Cookie-free anonymous client for request-independent contexts
 * (sitemap, webhooks) where next/headers cookies are unavailable.
 * Only sees data allowed by public RLS policies.
 */
export function createAnonClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
