import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabaseCredentials } from "./client";

afterEach(() => vi.unstubAllEnvs());

describe("isolated staging browser database configuration", () => {
  it("has no historical key fallback when a staging publishable key is absent", () => {
    vi.stubEnv("VITE_STAGING_ISOLATION", "true");
    vi.stubEnv("VITE_SUPABASE_URL", "https://ajzjvsdeqhzbrjmlzexm.supabase.co");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
    expect(getSupabaseCredentials()).toEqual({
      url: "https://ajzjvsdeqhzbrjmlzexm.supabase.co",
      key: undefined,
    });
  });

  it("uses the explicit staging public configuration without server credentials", () => {
    vi.stubEnv("VITE_STAGING_ISOLATION", "true");
    vi.stubEnv("VITE_SUPABASE_URL", "https://ajzjvsdeqhzbrjmlzexm.supabase.co");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_synthetic_fixture");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "synthetic-server-secret");
    expect(getSupabaseCredentials().key).toBe("sb_publishable_synthetic_fixture");
  });

  it("retains normal explicit public configuration outside the isolated build", () => {
    vi.stubEnv("VITE_STAGING_ISOLATION", "false");
    vi.stubEnv("VITE_SUPABASE_URL", "https://public.example.invalid");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "public-test-key");
    expect(getSupabaseCredentials()).toEqual({ url: "https://public.example.invalid", key: "public-test-key" });
  });
});
