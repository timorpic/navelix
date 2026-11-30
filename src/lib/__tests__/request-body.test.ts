import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readJsonBody, readLimitedJson, RequestBodyError } from "../request-body.ts";

describe("readJsonBody", () => {
  it("returns parsed JSON within the limit", async () => {
    const result = await readJsonBody(new Request("http://localhost", { method: "POST", body: '{"ok":true}' }), 32);
    assert.deepEqual(result, { ok: true, value: { ok: true } });
  });

  it("uses the fallback for empty or invalid JSON but keeps 413", async () => {
    assert.deepEqual(await readJsonBody(new Request("http://localhost", { method: "POST", body: "bad" }), 32, null), { ok: true, value: null });
    assert.deepEqual(await readJsonBody(new Request("http://localhost", { method: "POST" }), 32, {}), { ok: true, value: {} });
    const tooLarge = await readJsonBody(new Request("http://localhost", { method: "POST", body: JSON.stringify({ value: "x".repeat(40) }) }), 32, null);
    assert.equal(tooLarge.ok, false);
    if (!tooLarge.ok) assert.equal(tooLarge.error.status, 413);
  });

  it("returns 400 without a fallback", async () => {
    const result = await readJsonBody(new Request("http://localhost", { method: "POST", body: "bad" }), 32);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.error.status, 400);
  });
});

it("bounds both declared and actual JSON body sizes", async () => {
  assert.deepEqual(await readLimitedJson(new Request("http://localhost", { method: "POST", body: '{"ok":true}' }), 32), { ok: true });
  for (const req of [
    new Request("http://localhost", { method: "POST", body: "{}", headers: { "Content-Length": "100" } }),
    new Request("http://localhost", { method: "POST", body: JSON.stringify({ value: "x".repeat(40) }) }),
  ]) await assert.rejects(readLimitedJson(req, 32), (error: unknown) => error instanceof RequestBodyError && error.status === 413);
  await assert.rejects(readLimitedJson(new Request("http://localhost", { method: "POST", body: "bad" }), 32), (error: unknown) => error instanceof RequestBodyError && error.status === 400);
});
