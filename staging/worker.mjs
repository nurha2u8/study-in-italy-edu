import application from "../.output/server/index.mjs";
import {
  assertStagingEnvironment,
  stagingFetch,
  stagingRequestBlocked,
  stagingResponse,
} from "./policy.mjs";

globalThis.fetch = stagingFetch(globalThis.fetch.bind(globalThis));

export default {
  async fetch(request, env, context) {
    try {
      assertStagingEnvironment(env);
    } catch {
      return new Response("Staging isolation configuration invalid", { status: 503 });
    }
    const path = new URL(request.url).pathname;
    if (path === "/__staging/health" && request.method === "GET") {
      return stagingResponse(Response.json({
        environment: "staging",
        commit: env.STAGING_SOURCE_COMMIT,
        database: "isolated-d1",
        supabaseProject: "ajzjvsdeqhzbrjmlzexm",
        whatsappDispatch: "disabled",
        cron: "absent",
        missingSecrets: ["PORTAL_AUTH_SECRET", "SUPABASE_SERVICE_ROLE_KEY"]
          .filter((name) => !env[name]),
        googleDriveLiveTest: "blocked: independent test-folder secrets required",
      }));
    }
    if (stagingRequestBlocked(path)) {
      return stagingResponse(Response.json({ error: "STAGING_EXTERNAL_INTEGRATION_DISABLED" }, { status: 503 }));
    }
    return stagingResponse(await application.fetch(request, env, context));
  },
  // Deliberately no scheduled handler. No Cron configuration is created.
};
