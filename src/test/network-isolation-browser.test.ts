import { expect, it } from "vitest";
import { takeBlockedNetworkAttempts } from "../../scripts/test-isolation.mjs";

it("blocks jsdom XMLHttpRequest before open can initiate provider traffic", () => {
  expect(() => new XMLHttpRequest().open("POST", "https://graph.facebook.com/synthetic")).toThrow(
    "Test network isolation",
  );
  expect(takeBlockedNetworkAttempts()).toBe(1);
});

it("blocks jsdom WebSocket before constructing a provider connection", () => {
  expect(() => new WebSocket("wss://wp.alii.uk/synthetic")).toThrow("Test network isolation");
  expect(takeBlockedNetworkAttempts()).toBe(1);
});
