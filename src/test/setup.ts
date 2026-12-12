import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach } from "vitest";
import { installTestIsolation, takeBlockedNetworkAttempts } from "../../scripts/test-isolation.mjs";

// Reinstall inside each Vitest realm, including jsdom's fetch/XHR/WebSocket.
installTestIsolation();
function assertNoBlockedRequests() {
  if (takeBlockedNetworkAttempts() !== 0)
    throw new Error("Unmocked network attempt detected: add an explicit test mock");
}
afterEach(assertNoBlockedRequests);
afterAll(assertNoBlockedRequests);

if (typeof window !== "undefined")
  Object.defineProperty(window, "scrollTo", {
    writable: true,
    value: () => {},
  });

if (typeof window !== "undefined")
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
    }),
  });
