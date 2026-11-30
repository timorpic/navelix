import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { setupDom, teardownDom } from "./helpers/tsx-loader.ts";
import { LINK_USAGE_EVENT, LINK_USAGE_KEY } from "../link-usage.ts";
import {
  clearLinkUsage,
  readLinkUsage,
  recordLinkUsage,
  removeLinkUsageMany,
} from "../client/link-usage.ts";

before(async () => {
  await setupDom();
  Object.defineProperty(globalThis, "localStorage", {
    value: window.localStorage,
    configurable: true,
  });
});
after(() => {
  delete (globalThis as unknown as Record<string, unknown>).localStorage;
  teardownDom();
});
beforeEach(() => localStorage.clear());

function countEvents(action: () => void): number {
  let events = 0;
  const listener = () => { events++; };
  window.addEventListener(LINK_USAGE_EVENT, listener);
  try { action(); } finally { window.removeEventListener(LINK_USAGE_EVENT, listener); }
  return events;
}

describe("link usage browser adapter", () => {
  it("records a click and notifies once", () => {
    const events = countEvents(() => recordLinkUsage("l1"));
    assert.equal(events, 1);
    assert.equal(readLinkUsage().l1.count, 1);
  });

  it("removes a batch with a single change event", () => {
    localStorage.setItem(LINK_USAGE_KEY, JSON.stringify({
      a: { count: 1, lastUsed: 1 },
      b: { count: 2, lastUsed: 2 },
      c: { count: 3, lastUsed: 3 },
    }));
    const events = countEvents(() => removeLinkUsageMany(["a", "b"]));
    assert.equal(events, 1);
    assert.deepEqual(readLinkUsage(), { c: { count: 3, lastUsed: 3 } });
  });

  it("clears all records with a single change event", () => {
    localStorage.setItem(LINK_USAGE_KEY, JSON.stringify({ a: { count: 1, lastUsed: 1 } }));
    const events = countEvents(() => clearLinkUsage());
    assert.equal(events, 1);
    assert.deepEqual(readLinkUsage(), {});
  });
});
