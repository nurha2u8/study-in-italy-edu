// @vitest-environment node
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { describe, expect, it, vi } from "vitest";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { takeBlockedNetworkAttempts } from "../../scripts/test-isolation.mjs";

const preload = new URL("../../scripts/test-preload.mjs", import.meta.url).href;
const guard = new URL("../../scripts/test-isolation.mjs", import.meta.url).href;

function probe(source: string, settings: Partial<NodeJS.ProcessEnv> = {}) {
  const result = spawnSync(
    process.execPath,
    ["--import", preload, "--input-type=module", "--eval", source],
    {
      env: { ...process.env, ...settings },
      encoding: "utf8",
      timeout: 15000,
      cwd: fileURLToPath(new URL("../../", import.meta.url)),
    },
  );
  expect(result.error).toBeUndefined();
  expect(result.status, result.stderr).toBe(0);
  return result.stdout.trim();
}

describe("permanent test isolation", () => {
  it("removes inherited provider credentials and activation settings before child code runs", () => {
    expect(
      probe(
        `
      import assert from 'node:assert/strict';
      assert.equal(process.env.NODE_ENV, 'test');
      for (const key of ['WHATSAPP_TOKEN','PHONE_NUMBER_ID','WABA_ID','WACRM_API_KEY','WACRM_API_URL','STAFF_NOTIFICATION_CONFIG','NOTIFICATIONS_ENABLED','META_APP_SECRET','SUPABASE_SERVICE_ROLE_KEY','DATABASE_URL','HTTPS_PROXY']) assert.equal(process.env[key], undefined, key);
      console.log('scrubbed');
    `,
        {
          NODE_ENV: "production",
          WHATSAPP_TOKEN: "synthetic-inherited-token",
          PHONE_NUMBER_ID: "synthetic-phone",
          WABA_ID: "synthetic-account",
          WACRM_API_KEY: "synthetic-inherited-key",
          WACRM_API_URL: "https://wp.alii.uk",
          STAFF_NOTIFICATION_CONFIG: "synthetic-enabled",
          NOTIFICATIONS_ENABLED: "true",
          META_APP_SECRET: "synthetic-secret",
          SUPABASE_SERVICE_ROLE_KEY: "synthetic-key",
          DATABASE_URL: "synthetic-not-a-connection",
          HTTPS_PROXY: "http://synthetic.invalid",
        },
      ),
    ).toBe("scrubbed");
  });

  it("rejects unmocked provider fetch before the original transport is invoked, even with late credentials", () => {
    expect(
      probe(
        `
      import assert from 'node:assert/strict';
      const { installTestIsolation } = await import(${JSON.stringify(guard)});
      let transmitted = 0;
      globalThis.fetch = async () => { transmitted++; return new Response('{}'); };
      installTestIsolation();
      process.env.WHATSAPP_TOKEN = 'synthetic-late-token';
      process.env.PHONE_NUMBER_ID = 'synthetic-late-phone';
      for (const url of ['https://graph.facebook.com/v22.0/synthetic/messages', 'https://wp.alii.uk/api/v1/notifications/staff-document', 'https://api.twilio.com/messages', 'https://unknown-notifications.invalid/send']) {
        await assert.rejects(fetch(url), { code: 'ERR_TEST_NETWORK_BLOCKED' });
      }
      assert.equal(transmitted, 0);
      console.log('blocked-before-fetch');
    `,
        { TEST_ALLOW_EXTERNAL_NETWORK: "", TEST_EXTERNAL_HOSTS: "" },
      ),
    ).toBe("blocked-before-fetch");
  });

  it("blocks native HTTP, HTTPS, HTTP2, TLS, sockets and WebSocket before DNS/network transmission", () => {
    expect(
      probe(
        `
      import assert from 'node:assert/strict';
      import dns from 'node:dns';
      import http from 'node:http';
      import https from 'node:https';
      import http2 from 'node:http2';
      import net from 'node:net';
      import tls from 'node:tls';
      let dnsCalls = 0;
      dns.lookup = () => { dnsCalls++; throw Error('DNS must not be reached'); };
      const blocked = { code: 'ERR_TEST_NETWORK_BLOCKED' };
      assert.throws(() => http.request('http://wp.alii.uk/api/v1/messages'), blocked);
      assert.throws(() => https.get('https://graph.facebook.com/v22.0/synthetic/messages'), blocked);
      assert.throws(() => https.request({hostname:'api.twilio.com',path:'/messages'}), blocked);
      assert.throws(() => http2.connect('https://graph.facebook.com'), blocked);
      assert.throws(() => net.connect({host:'graph.facebook.com',port:443}), blocked);
      assert.throws(() => net.connect(443, 'wp.alii.uk'), blocked);
      assert.throws(() => new net.Socket().connect('443 ', 'graph.facebook.com'), blocked);
      assert.throws(() => tls.connect({host:'graph.facebook.com',port:443}), blocked);
      assert.throws(() => new WebSocket('wss://wp.alii.uk'), blocked);
      assert.equal(dnsCalls, 0);
      console.log('blocked-before-dns');
    `,
        { TEST_ALLOW_EXTERNAL_NETWORK: "", TEST_EXTERNAL_HOSTS: "" },
      ),
    ).toBe("blocked-before-dns");
  });

  it("requires BOTH explicit opt-in and an exact allowlist; live providers remain forbidden", () => {
    const source = `
      import assert from 'node:assert/strict';
      const { installTestIsolation } = await import(${JSON.stringify(guard)});
      let transmitted = 0;
      globalThis.fetch = async () => { transmitted++; return new Response('synthetic'); };
      installTestIsolation();
      if (process.env.TEST_ALLOW_EXTERNAL_NETWORK === '1') {
        assert.equal(await (await fetch('https://reviewed-fixture.invalid')).text(), 'synthetic');
      } else {
        await assert.rejects(fetch('https://reviewed-fixture.invalid'), {code:'ERR_TEST_NETWORK_BLOCKED'});
      }
      for (const url of ['https://graph.facebook.com', 'https://wp.alii.uk', 'https://api.twilio.com', 'https://unlisted.invalid']) await assert.rejects(fetch(url), {code:'ERR_TEST_NETWORK_BLOCKED'});
      assert.equal(transmitted, process.env.TEST_ALLOW_EXTERNAL_NETWORK === '1' ? 1 : 0);
      console.log('allowlist-verified');
    `;
    for (const optIn of ["", "1"])
      expect(
        probe(source, {
          TEST_ALLOW_EXTERNAL_NETWORK: optIn,
          TEST_EXTERNAL_HOSTS:
            "reviewed-fixture.invalid,graph.facebook.com,wp.alii.uk,api.twilio.com",
        }),
      ).toBe("allowlist-verified");
  });

  it("supports explicit fetch mocks and restores the guarded default afterward", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("{}"));
    try {
      expect((await fetch("https://graph.facebook.com/synthetic")).ok).toBe(true);
      expect(spy).toHaveBeenCalledOnce();
    } finally {
      spy.mockRestore();
    }
    await expect(fetch("https://graph.facebook.com/synthetic")).rejects.toMatchObject({
      code: "ERR_TEST_NETWORK_BLOCKED",
    });
    expect(takeBlockedNetworkAttempts()).toBe(1);
  });

  it("propagates isolation and sanitization into ordinary Node grandchildren", () => {
    expect(
      probe(`
      import assert from 'node:assert/strict';
      import { spawnSync } from 'node:child_process';
      const result = spawnSync(process.execPath, ['--input-type=module','--eval',
        "import assert from 'node:assert/strict'; assert.equal(process.env.WHATSAPP_TOKEN,undefined); await assert.rejects(fetch('https://graph.facebook.com'),{code:'ERR_TEST_NETWORK_BLOCKED'}); console.log('grandchild-safe');"],
        {env:{...process.env,WHATSAPP_TOKEN:'synthetic-late-token'},encoding:'utf8'});
      assert.equal(result.status,0,result.stderr);
      console.log(result.stdout.trim());
    `),
    ).toBe("grandchild-safe");
  });

  it("preserves genuine IPC and validated local fixture sockets while rejecting numeric port strings", () => {
    expect(
      probe(
        `
      import assert from 'node:assert/strict';
      import net from 'node:net';
      const { installTestIsolation } = await import(${JSON.stringify(guard)});
      let connections = 0;
      net.Socket.prototype.connect = function () { connections++; return this; };
      installTestIsolation();
      new net.Socket().connect('synthetic-local.pipe');
      new net.Socket().connect({host:'127.0.0.2',port:5432});
      assert.throws(() => new net.Socket().connect('443 ', 'graph.facebook.com'), {code:'ERR_TEST_NETWORK_BLOCKED'});
      assert.equal(connections, 2);
      console.log('ipc-and-loopback-only');
    `,
        { TEST_ALLOW_EXTERNAL_NETWORK: "", TEST_EXTERNAL_HOSTS: "" },
      ),
    ).toBe("ipc-and-loopback-only");
  });

  it("fails the file when teardown catches an unmocked request", () => {
    const directory = mkdtempSync(join(tmpdir(), "test-isolation-teardown-"));
    try {
      const fixture = join(directory, "caught.test.mjs");
      const config = join(directory, "vitest.config.mjs");
      const setup = fileURLToPath(new URL("./setup.ts", import.meta.url));
      const entry = fileURLToPath(new URL("../../node_modules/vitest/vitest.mjs", import.meta.url));
      const api = new URL("../../node_modules/vitest/dist/index.js", import.meta.url).href;
      writeFileSync(
        fixture,
        "import { it, afterAll } from " +
          JSON.stringify(api) +
          ';\nit("synthetic", () => {}); afterAll(async () => { try { await fetch("https://graph.facebook.com/synthetic"); } catch {} });\n',
      );
      writeFileSync(
        config,
        "export default " +
          JSON.stringify({
            test: {
              root: directory,
              include: ["caught.test.mjs"],
              setupFiles: [setup],
              environment: "node",
              sequence: { hooks: "stack" },
              execArgv: ["--import", preload],
            },
          }),
      );
      const result = spawnSync(
        process.execPath,
        [entry, "run", "--config", config, "--maxWorkers=1"],
        {
          env: { ...process.env, TEST_ALLOW_EXTERNAL_NETWORK: "", TEST_EXTERNAL_HOSTS: "" },
          encoding: "utf8",
          timeout: 30000,
        },
      );
      expect(result.error).toBeUndefined();
      expect(result.status).toBe(1);
      expect(result.stdout + result.stderr).toContain("Unmocked network attempt detected");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 40000);
});
