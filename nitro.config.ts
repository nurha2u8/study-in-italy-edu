import { defineConfig } from "nitro";

// Nitro reads this file next to the options @lovable.dev/vite-tanstack-config passes inline;
// it adds only what that wrapper does not expose. The preset and output stay the wrapper's.
export default defineConfig({
  // Cloudflare Cron Triggers reach the app only through Nitro's `cloudflare:scheduled` hook.
  // This plugin runs the six-hour deadline sync there, without loading the SSR bundle.
  plugins: ["./src/nitro/scheduled-deadline-sync.ts"],
});
