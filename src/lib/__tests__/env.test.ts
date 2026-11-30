import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { secureCookiesEnabled, trustProxyEnabled } from "../env.ts";

const original = {
  trustProxy: process.env.TRUST_PROXY,
  secureCookies: process.env.NAVELIX_COOKIE_SECURE,
};

afterEach(() => {
  if (original.trustProxy === undefined) delete process.env.TRUST_PROXY;
  else process.env.TRUST_PROXY = original.trustProxy;
  if (original.secureCookies === undefined) delete process.env.NAVELIX_COOKIE_SECURE;
  else process.env.NAVELIX_COOKIE_SECURE = original.secureCookies;
});

describe("environment flags", () => {
  it("treats TRUST_PROXY=true and 1 as enabled", () => {
    process.env.TRUST_PROXY = "true";
    assert.equal(trustProxyEnabled(), true);
    process.env.TRUST_PROXY = "1";
    assert.equal(trustProxyEnabled(), true);
  });

  it("treats other TRUST_PROXY values as disabled", () => {
    process.env.TRUST_PROXY = "yes";
    assert.equal(trustProxyEnabled(), false);
    delete process.env.TRUST_PROXY;
    assert.equal(trustProxyEnabled(), false);
  });

  it("enables secure cookies only for the exact true value", () => {
    process.env.NAVELIX_COOKIE_SECURE = "true";
    assert.equal(secureCookiesEnabled(), true);
    process.env.NAVELIX_COOKIE_SECURE = "1";
    assert.equal(secureCookiesEnabled(), false);
    delete process.env.NAVELIX_COOKIE_SECURE;
    assert.equal(secureCookiesEnabled(), false);
  });
});
