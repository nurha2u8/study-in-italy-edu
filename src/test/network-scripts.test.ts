// @vitest-environment node
import { expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

it("refuses standalone external image tests without opt-in before any requests", () => {
  for (const script of ["test_all_images.mjs", "test_candidate_images.mjs", "test_img_urls.mjs"]) {
    const result = spawnSync(process.execPath, [fileURLToPath(new URL(`../../scripts/${script}`, import.meta.url))], {
      env: { ...process.env, TEST_ALLOW_EXTERNAL_NETWORK: "", TEST_EXTERNAL_HOSTS: "" },
      encoding: "utf8",
      timeout: 10000,
    });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Image network tests require explicit");
    expect(result.stdout).toBe("");
  }
});
