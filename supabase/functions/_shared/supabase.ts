// Supabase clients for Edge Functions.
// SUPABASE_URL plus SUPABASE_SERVICE_ROLE_KEY plus SUPABASE_ANON_KEY are
// provided by Supabase itself inside every Edge Function.
// The service role key must never reach the frontend. Never log any key.

import { createClient } from "jsr:@supabase/supabase-js@2";

// deno-lint-ignore no-explicit-any
export type ServiceClient = any;

// Full power client for trusted server work only.
export function getServiceClient(): ServiceClient {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) {
    throw new Error("Supabase server settings are missing.");
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Reads the signed in user from the Authorization header.
// Returns null when nobody is signed in or the token is not valid.
export async function getUser(
  req: Request,
): Promise<{ id: string; email?: string } | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return null;

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !anonKey) return null;

  const client = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? undefined };
}

// True only when the profile row says this user is admin.
export async function isAdmin(
  service: ServiceClient,
  userId: string,
): Promise<boolean> {
  const { data, error } = await service
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return false;
  return data.role === "admin";
}
