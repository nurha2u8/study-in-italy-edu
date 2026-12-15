import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { installTestIsolation } from "./scripts/test-isolation.mjs";

installTestIsolation();
const testPreload = new URL("./scripts/test-preload.mjs", import.meta.url).href;
process.env["NODE_OPTIONS"] =
  `${process.env["NODE_OPTIONS"] || ""} --import=${JSON.stringify(testPreload)}`;

export default defineConfig({
  plugins: [react()],
  test: {
    // Setup hooks are registered first and must inspect after user teardown.
    sequence: { hooks: "stack" },
    environment: "jsdom",
    globals: true,
    testTimeout: 15000,
    execArgv: ["--import", testPreload],
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
