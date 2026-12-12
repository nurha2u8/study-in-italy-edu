export const STAGING_NAME = "study-in-italy-edu-staging";
export const STAGING_ACCOUNT = "d4f65d04256c1dc768db7bf65d381451";
export const STAGING_D1 = "21a82282-8514-4a56-bff9-0525b067be77";
export const STAGING_SUPABASE = "https://ajzjvsdeqhzbrjmlzexm.supabase.co";
export const STAGING_ORIGIN = `https://${STAGING_NAME}.nurha2u8.workers.dev`;

// This policy is imported only by the separate staging entry, never production.
export function stagingFetch(transport) {
  return async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    if (url.origin !== STAGING_SUPABASE || url.username || url.password) {
      throw new Error("Staging outbound request denied");
    }
    // A permitted origin must not redirect a credentialed request elsewhere.
    return transport(input, { ...init, redirect: "error" });
  };
}

export function stagingRequestBlocked(pathname) {
  return (
    /^\/api\/seat-alerts\/(register|cron|hook-check)\/?$/.test(pathname) ||
    pathname.startsWith("/api/eligibility/lead") ||
    pathname === "/api/bot" ||
    /\/notifications\/outbox\/(dispatch|requeue)/.test(pathname) ||
    pathname.startsWith("/api/portal/admin/google-drive/oauth/") ||
    pathname === "/api/deadlines/sync"
  );
}

export function assertStagingEnvironment(env) {
  if (
    env?.ENVIRONMENT !== "staging" ||
    env?.SUPABASE_URL !== STAGING_SUPABASE ||
    env?.STAGING_D1_ID !== STAGING_D1 ||
    !env.DB ||
    !/^[a-f0-9]{40}$/.test(env.STAGING_SOURCE_COMMIT ?? "")
  ) {
    throw new Error("Staging isolation configuration invalid");
  }
  const forbidden = Object.keys(env).filter((key) =>
    /^(WACRM|WHATSAPP|META|PHONE_NUMBER_ID|WABA_ID|GOOGLE|AI_|OPENAI|OPENROUTER|AGENTROUTER)/.test(key),
  );
  if (forbidden.length) throw new Error("Staging provider credentials must be absent");
}

export function stagingResponse(response) {
  const headers = new Headers(response.headers);
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  headers.set("X-Study-Environment", "staging");
  headers.set("Cache-Control", "no-store");
  const csp = headers.get("Content-Security-Policy");
  if (csp) {
    headers.set(
      "Content-Security-Policy",
      csp
        .replace(/connect-src[^;]*(?:;|$)/, `connect-src 'self' ${STAGING_SUPABASE} wss://ajzjvsdeqhzbrjmlzexm.supabase.co;`)
        .replace(/form-action[^;]*(?:;|$)/, "form-action 'self';"),
    );
  }
  return new Response(response.body, { status: response.status, headers });
}
