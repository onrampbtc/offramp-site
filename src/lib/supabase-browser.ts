"use client";

// Browser-side Supabase client — the Gold Ledger's auth surface.
// Env-gated like the server helper: returns null until
// NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY exist, so the
// ledger UI can render an honest "not configured" state instead of crashing.
//
// Session lives in localStorage (supabase-js default); magic-link tokens in
// the URL fragment are picked up by detectSessionInUrl on /ledger.
//
// Sign-in options and their dashboard steps: docs/LOGIN-SETUP.md. The email
// link works on Supabase's built-in mailer (a few emails an hour). The
// 6-digit code and Google sign-in are built and flagged off until the owner
// has done those steps.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

export function supabaseBrowser(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && anonKey ? createClient(url, anonKey) : null;
  return client;
}
