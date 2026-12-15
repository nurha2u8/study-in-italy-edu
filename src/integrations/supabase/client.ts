// Supabase Client Integration with Graceful Offline Fallback
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { brokeredPreviewStorage } from './previewAuthStorage';

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

// The public URL can be reachable only from the browser, so server requests go to the runtime URL of the same backend.
function serverSupabaseUrl(publicUrl: string, supabaseKey: string): string | undefined {
  if (typeof window !== 'undefined' || typeof process === 'undefined') return undefined;
  const serverUrl = process.env['SUPABASE_URL']?.replace(/\/+$/, '');
  if (!serverUrl || serverUrl === publicUrl || process.env['SUPABASE_PUBLISHABLE_KEY'] !== supabaseKey) return undefined;
  return serverUrl;
}

function createSupabaseFetch(supabaseUrl: string, supabaseKey: string): typeof fetch {
  const publicUrl = supabaseUrl.replace(/\/+$/, '');
  const serverUrl = serverSupabaseUrl(publicUrl, supabaseKey);
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (isNewSupabaseApiKey(supabaseKey) && headers.get('Authorization') === `Bearer ${supabaseKey}`) {
      headers.delete('Authorization');
    }

    headers.set('apikey', supabaseKey);
    if (serverUrl) {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith(`${publicUrl}/`)) {
        const target = serverUrl + url.slice(publicUrl.length);
        const request = typeof input === 'string' || input instanceof URL ? target : new Request(target, input);
        return fetch(request, { ...init, headers });
      }
    }
    return fetch(input, { ...init, headers });
  };
}

const DEFAULT_SUPABASE_URL = "https://khmmjhnwqgnvaqzngriy.supabase.co";
const DEFAULT_SUPABASE_KEY = "sb_publishable_O2aftWEcZlE1eERl3_Pn6w_HRmpMv1M";

export function getSupabaseCredentials(): { url: string | undefined; key: string | undefined } {
  // Separate staging builds must never fall back to a historical public backend.
  if (import.meta.env?.['VITE_STAGING_ISOLATION'] === 'true') {
    return {
      url: import.meta.env?.['VITE_SUPABASE_URL'],
      key: import.meta.env?.['VITE_SUPABASE_PUBLISHABLE_KEY'] || undefined,
    };
  }
  const url =
    (typeof import.meta !== 'undefined' && import.meta.env?.['VITE_SUPABASE_URL']) ||
    (typeof process !== 'undefined' ? process.env['SUPABASE_URL'] || process.env['VITE_SUPABASE_URL'] : undefined) ||
    DEFAULT_SUPABASE_URL;
  const key =
    (typeof import.meta !== 'undefined' && import.meta.env?.['VITE_SUPABASE_PUBLISHABLE_KEY']) ||
    (typeof process !== 'undefined'
      ? process.env['SUPABASE_PUBLISHABLE_KEY'] || process.env['VITE_SUPABASE_PUBLISHABLE_KEY']
      : undefined) ||
    DEFAULT_SUPABASE_KEY;
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabaseCredentials();
  return Boolean(url && key && url.trim().length > 0 && key.trim().length > 0);
}

// Chainable dummy query builder for offline/unconfigured environments so the UI never crashes
function createDummyQueryBuilder(): any {
  const dummyResult = Promise.resolve({ data: [], error: null, count: 0 });
  const builder: any = {
    select: () => builder,
    insert: () => builder,
    update: () => builder,
    delete: () => builder,
    upsert: () => builder,
    eq: () => builder,
    neq: () => builder,
    gt: () => builder,
    gte: () => builder,
    lt: () => builder,
    lte: () => builder,
    like: () => builder,
    ilike: () => builder,
    is: () => builder,
    in: () => builder,
    contains: () => builder,
    order: () => builder,
    limit: () => builder,
    range: () => builder,
    single: () => Promise.resolve({ data: null, error: null }),
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
    then: (onfulfilled?: any, onrejected?: any) => dummyResult.then(onfulfilled, onrejected),
    catch: (onrejected?: any) => dummyResult.catch(onrejected),
    finally: (onfinally?: any) => dummyResult.finally(onfinally),
  };
  return builder;
}

function createOfflineMockClient(): any {
  return {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signInWithPassword: async () => ({
        data: { user: null, session: null },
        error: new Error("Supabase is running in local offline mode (no remote credentials configured)."),
      }),
      signOut: async () => ({ error: null }),
    },
    from: () => createDummyQueryBuilder(),
    rpc: async () => ({ data: null, error: null }),
  };
}

let warnedMissing = false;

function createSupabaseClient() {
  const { url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY } = getSupabaseCredentials();

  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    if (!warnedMissing && typeof console !== 'undefined') {
      console.warn(
        `[Supabase] SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY not configured. Running in safe local offline mode.`
      );
      warnedMissing = true;
    }
    return createOfflineMockClient();
  }

  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: {
      fetch: createSupabaseFetch(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY),
    },
    auth: {
      storage: brokeredPreviewStorage(),
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";
export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
