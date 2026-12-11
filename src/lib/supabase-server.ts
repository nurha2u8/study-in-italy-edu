import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { getServerEnv } from "./server-env";

export class SupabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupabaseConfigError";
  }
}

export interface SupabaseServerConfig {
  url: string;
  serviceRoleKey: string;
}

function isOpaqueSupabaseKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseWorkerFetch(apiKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    if (isOpaqueSupabaseKey(apiKey) && headers.get("Authorization") === `Bearer ${apiKey}`) {
      headers.delete("Authorization");
    }

    headers.set("apikey", apiKey);
    return fetch(input, { ...init, headers });
  };
}

/**
 * Resolves server-only Supabase configuration from Worker env or process env.
 * Fails closed when SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing or invalid.
 */
export function resolveSupabaseServerConfig(
  env?: Record<string, unknown>,
): SupabaseServerConfig {
  if (typeof window !== "undefined") {
    throw new SupabaseConfigError("Supabase server client cannot be used in browser context.");
  }

  const rawUrl =
    (env && typeof env["SUPABASE_URL"] === "string" ? env["SUPABASE_URL"] : undefined) ??
    getServerEnv("SUPABASE_URL") ??
    "";
  const rawServiceKey =
    (env && typeof env["SUPABASE_SERVICE_ROLE_KEY"] === "string"
      ? env["SUPABASE_SERVICE_ROLE_KEY"]
      : undefined) ??
    getServerEnv("SUPABASE_SERVICE_ROLE_KEY") ??
    "";

  const url = rawUrl.trim().replace(/\/+$/, "");
  const serviceRoleKey = rawServiceKey.trim();

  if (!url) {
    throw new SupabaseConfigError("SUPABASE_URL is not configured.");
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new SupabaseConfigError("SUPABASE_URL is not a valid URL.");
  }
  if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost" && parsedUrl.hostname !== "127.0.0.1") {
    throw new SupabaseConfigError("SUPABASE_URL must use HTTPS.");
  }
  if (!serviceRoleKey) {
    throw new SupabaseConfigError("SUPABASE_SERVICE_ROLE_KEY is not configured.");
  }
  if (serviceRoleKey.startsWith("sb_publishable_")) {
    throw new SupabaseConfigError("SUPABASE_SERVICE_ROLE_KEY must not be a publishable key.");
  }

  return { url, serviceRoleKey };
}

/**
 * Request-scoped server-only Supabase client using service-role credentials.
 * Bypasses RLS: every caller MUST enforce student ownership and staff roles explicitly.
 */
export function createSupabaseServerClient(
  env?: Record<string, unknown>,
): SupabaseClient<Database> {
  const { url, serviceRoleKey } = resolveSupabaseServerConfig(env);

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: createSupabaseWorkerFetch(serviceRoleKey),
    },
  });
}
