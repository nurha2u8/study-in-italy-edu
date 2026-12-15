// Test tooling only. Never import this module from application runtime code.
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";
import { syncBuiltinESMExports } from "node:module";

const providerSetting =
  /^(?:WACRM(?:_|$)|WHATSAPP(?:_|$)|META(?:_|$)|FACEBOOK(?:_|$)|TWILIO(?:_|$)|VONAGE(?:_|$)|NEXMO(?:_|$)|MESSAGEBIRD(?:_|$)|BREVO(?:_|$)|SENDGRID(?:_|$)|RESEND(?:_|$)|SMTP(?:_|$)|TELEGRAM_|SLACK_|DISCORD_|WA_|SUPABASE(?:_|$)|NEXT_PUBLIC_SUPABASE(?:_|$)|SEAT_ALERTS_SUPABASE(?:_|$)|STAFF_NOTIFICATIONS?(?:_|$)|NOTIFICATIONS?(?:_|$)|ENABLE_.*NOTIFICATION|DOCUMENT_NOTIFICATION|VITE_SUPABASE|NEXT_PUBLIC_WACRM|GOOGLE(?:_|$)|GDRIVE(?:_|$)|DRIVE(?:_|$)|CLOUDFLARE(?:_|$)|CF_|AWS_|AI_|OPENAI_|OPENROUTER_|AGENTROUTER_|LOVABLE_|VERIFY_TOKEN$|PHONE_NUMBER_ID$|WABA_ID$|APP_SECRET$|ENCRYPTION_KEY$|CRON_SECRET$|AUTOMATION_CRON_SECRET$|ADMIN_TOKEN$|DATABASE_URL$|DIRECT_URL$|PG(?:HOST|PORT|USER|PASSWORD|DATABASE|SERVICE|PASSFILE)$|(?:HTTP|HTTPS|ALL)_PROXY$|NEXT_PUBLIC_SITE_URL$)/i;
const liveHosts = [
  "facebook.com",
  "facebook.net",
  "fb.com",
  "fbcdn.net",
  "whatsapp.com",
  "whatsapp.net",
  "wp.alii.uk",
  "onrender.com",
  "twilio.com",
  "vonage.com",
  "nexmo.com",
  "messagebird.com",
  "sendgrid.com",
  "resend.com",
  "brevo.com",
  "telegram.org",
  "slack.com",
  "discord.com",
  "supabase.co",
  "supabase.com",
];

export function sanitizeTestEnvironment(source) {
  return Object.fromEntries(Object.entries(source).filter(([key]) => !providerSetting.test(key)));
}

let blockedAttempts = 0;
export function takeBlockedNetworkAttempts() {
  const attempts = blockedAttempts;
  blockedAttempts = 0;
  return attempts;
}

function blocked() {
  blockedAttempts++;
  // Do not include URLs, request bodies, tokens, phone numbers or query strings.
  const error = new Error(
    "Test network isolation: use an explicit mock (external access is disabled by default)",
  );
  error.code = "ERR_TEST_NETWORK_BLOCKED";
  return error;
}

function hostname(value) {
  return String(value)
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "");
}

function isLive(host) {
  return liveHosts.some((domain) => host === domain || host.endsWith("." + domain));
}

export function installTestIsolation() {
  process.env.NODE_ENV = "test";
  for (const key of Object.keys(process.env))
    if (providerSetting.test(key)) delete process.env[key];
  const optedIn = process.env.TEST_ALLOW_EXTERNAL_NETWORK === "1";
  // Exact hostnames only, no wildcard or implicit production fallback.
  const allowed = new Set(
    (process.env.TEST_EXTERNAL_HOSTS || "")
      .split(",")
      .map((host) => hostname(host.trim()))
      .filter(Boolean),
  );
  const permit = (host, socket = false) => {
    host = hostname(host);
    if (isLive(host)) throw blocked();
    if (
      socket &&
      (["localhost", "::1"].includes(host) || (net.isIPv4(host) && host.startsWith("127.")))
    )
      return;
    if (optedIn && allowed.has(host)) return;
    throw blocked();
  };
  const requestHost = (input, options) => {
    if (typeof input === "string" || input instanceof URL) return new URL(input).hostname;
    const target = input || options || {};
    return target.hostname || target.host || "localhost";
  };
  for (const transport of [http, https]) {
    for (const method of ["request", "get"]) {
      const original = transport[method];
      transport[method] = function (...args) {
        permit(requestHost(args[0], args[1]));
        // URL + options can override the URL hostname.
        if (args[1] && typeof args[1] === "object" && (args[1].hostname || args[1].host))
          permit(requestHost(args[1]));
        return original.apply(this, args);
      };
    }
  }
  const connect = net.Socket.prototype.connect;
  net.Socket.prototype.connect = function (...args) {
    const values = Array.isArray(args[0]) ? args[0] : args;
    const target = values[0];
    // Node IPC pipes are required by Vitest. Never interpret a TCP port as a pipe.
    if (typeof target === "string" && !(Number(target) >= 0)) return connect.apply(this, args);
    if (target && typeof target === "object" && target.path) return connect.apply(this, args);
    permit(
      target && typeof target === "object"
        ? target.host || "localhost"
        : typeof values[1] === "string"
          ? values[1]
          : "localhost",
      true,
    );
    return connect.apply(this, args);
  };
  const secureConnect = tls.connect;
  tls.connect = function (...args) {
    const options = args.find((arg) => arg && typeof arg === "object");
    permit(
      options?.host || options?.servername || (typeof args[1] === "string" ? args[1] : "localhost"),
      true,
    );
    return secureConnect.apply(this, args);
  };
  const fetch = globalThis.fetch;
  globalThis.fetch = async function (input, ...args) {
    permit(new URL(typeof input === "object" && "url" in input ? input.url : input).hostname);
    return fetch.call(this, input, ...args);
  };
  if (globalThis.WebSocket) {
    const WebSocket = globalThis.WebSocket;
    globalThis.WebSocket = class extends WebSocket {
      constructor(url, ...args) {
        permit(new URL(url).hostname);
        super(url, ...args);
      }
    };
  }
  if (globalThis.XMLHttpRequest) {
    const open = globalThis.XMLHttpRequest.prototype.open;
    globalThis.XMLHttpRequest.prototype.open = function (method, url, ...args) {
      permit(new URL(url, "http://localhost").hostname);
      return open.call(this, method, url, ...args);
    };
  }
  syncBuiltinESMExports();
}
