import { createMiddleware } from '@tanstack/react-start';
import { supabase, isSupabaseConfigured } from './client';

// Must be registered as a global `functionMiddleware` in `src/start.ts`; otherwise
// the browser never attaches the bearer token to serverFn RPCs.
export const attachSupabaseAuth = createMiddleware({ type: 'function' }).client(
  async ({ next }) => {
    // If Supabase is not configured, do not block or touch auth session
    if (!isSupabaseConfigured()) {
      return next();
    }

    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      return next({
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      // In case of any network or session storage error, proceed cleanly without breaking the request
      return next();
    }
  },
);
