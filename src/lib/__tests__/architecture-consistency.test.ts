import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

/**
 * 共享契约与依赖方向的防回归检查。
 *
 * 只做源码文本检查，不执行应用模块，避免初始化真实存储。新增共享契约时，
 * 在此登记唯一权威模块；发现重复定义即失败。
 */

const root = path.resolve("src");
const files = fs
  .readdirSync(root, { recursive: true })
  .filter((name): name is string => typeof name === "string" && /\.(ts|tsx)$/.test(name))
  .filter(name => !/(^|\/)(__tests__|[^/]+\.test\.)/.test(name))
  .map(name => path.join(root, name));

const read = (file: string) => fs.readFileSync(file, "utf8");
const relative = (file: string) => path.relative(root, file).replaceAll(path.sep, "/");

function filesMatching(pattern: RegExp): string[] {
  return files.filter(file => pattern.test(read(file))).map(relative);
}

function definedString(owner: string, name: string): string {
  const match = read(path.join(root, owner)).match(new RegExp(`export\\s+const\\s+${name}\\s*=\\s*"([^"]+)"`));
  assert.ok(match, `${owner} 应定义 ${name}`);
  return match[1];
}

function filesContainingQuoted(value: string): string[] {
  return files.filter(file => read(file).includes(`"${value}"`) || read(file).includes(`'${value}'`)).map(relative);
}

describe("shared contracts have a single definition", () => {
  const definitions: Array<[string, RegExp, string]> = [
    ["ConfigInput", /export\s+type\s+ConfigInput\b/, "lib/user-config-columns.ts"],
    ["LinkUsageMap", /export\s+type\s+LinkUsageMap\b/, "lib/link-usage.ts"],
    ["LicensePayload", /export\s+interface\s+LicensePayload\b/, "lib/license-types.ts"],
    ["SESSION_COOKIE", /export\s+const\s+SESSION_COOKIE\b/, "lib/auth/session-constants.ts"],
    ["API_TOKENS_TABLE_SQL", /export\s+const\s+API_TOKENS_TABLE_SQL\b/, "lib/db/ddl.ts"],
    ["LINK_USAGE_KEY", /export\s+const\s+LINK_USAGE_KEY\b/, "lib/link-usage.ts"],
    ["FOCUS_TRACKER_KEY", /export\s+const\s+FOCUS_TRACKER_KEY\b/, "lib/focus-stats.ts"],
    ["WORKSPACE_UPDATED_EVENT", /export\s+const\s+WORKSPACE_UPDATED_EVENT\b/, "lib/client/events.ts"],
    ["getStatusType", /export\s+function\s+getStatusType\b/, "lib/link-status.ts"],
    ["normalizePriority", /export\s+function\s+normalizePriority\b/, "lib/todos-projects.ts"],
  ];

  for (const [name, pattern, owner] of definitions) {
    it(`defines ${name} only in ${owner}`, () => {
      assert.deepEqual(filesMatching(pattern), [owner]);
    });
  }

  it("defines the link usage storage key only in lib/link-usage.ts", () => {
    assert.deepEqual(
      filesContainingQuoted(definedString("lib/link-usage.ts", "LINK_USAGE_KEY")),
      ["lib/link-usage.ts"],
    );
  });

  it("defines the focus tracker storage key only in lib/focus-stats.ts", () => {
    assert.deepEqual(
      filesContainingQuoted(definedString("lib/focus-stats.ts", "FOCUS_TRACKER_KEY")),
      ["lib/focus-stats.ts"],
    );
  });

  it("defines the workspace update event only in lib/client/events.ts", () => {
    assert.deepEqual(
      filesContainingQuoted(definedString("lib/client/events.ts", "WORKSPACE_UPDATED_EVENT")),
      ["lib/client/events.ts"],
    );
  });

  it("keeps license feature keys in the zero-dependency contract", () => {
    assert.deepEqual(filesMatching(/["']link_status_monitor["']/), ["lib/license-types.ts"]);
    assert.deepEqual(filesMatching(/link_latency_probe/), []);
  });
});

describe("environment flags are parsed in one place", () => {
  it("reads TRUST_PROXY and NAVELIX_COOKIE_SECURE only in lib/env.ts", () => {
    assert.deepEqual(filesMatching(/process\.env\.(TRUST_PROXY|NAVELIX_COOKIE_SECURE)\b/), ["lib/env.ts"]);
  });
});

describe("shared UI surfaces stay in one place", () => {
  it("keeps the base card surface in components/card.tsx", () => {
    const surface = "bg-white dark:bg-slate-800/90 rounded-2xl p-6 border border-gray-100 dark:border-slate-700 shadow-2xs space-y-4 transition-colors";
    const hits = files.filter(file => read(file).includes(surface)).map(relative);
    assert.deepEqual(hits, ["components/card.tsx"]);
  });

  it("keeps the shared field input surface in components/field.tsx", () => {
    const surface = "w-full px-3 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200/80 dark:border-slate-700 rounded-xl text-xs text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00C776]/40";
    const hits = files.filter(file => read(file).includes(surface)).map(relative);
    assert.deepEqual(hits, ["components/field.tsx"]);
  });
});

describe("API and client data access stay behind shared entry points", () => {
  const logRoutes = new Set([
    "app/api/admin/logs/cleanup-preview/route.ts",
    "app/api/admin/logs/cleanup/route.ts",
    "app/api/admin/logs/export/route.ts",
    "app/api/admin/logs/[id]/route.ts",
    "app/api/admin/logs/route.ts",
    "app/api/admin/logs/settings/route.ts",
    "app/api/admin/logs/stats/route.ts",
    "app/api/logs/frontend/route.ts",
  ]);

  it("wraps every API route with request logging except log endpoints", () => {
    const missing = files
      .filter(file => /^app\/api\/.+\/route\.ts$/.test(relative(file)))
      .filter(file => !read(file).includes("withRequestLogging") && !logRoutes.has(relative(file)))
      .map(relative);
    assert.deepEqual(missing, []);
  });

  it("reads API request bodies through the shared body reader", () => {
    const hits = files
      .filter(file => relative(file).startsWith("app/api/"))
      .filter(file => /\b(?:req|request)\.json\(\)/.test(read(file)))
      .map(relative);
    assert.deepEqual(hits, []);
  });

  it("keeps notification and current-user reads behind lib/client adapters", () => {
    const hits = files
      .filter(file => {
        const name = relative(file);
        return name.startsWith("components/") || name.startsWith("hooks/") || name.startsWith("app/(app)/");
      })
      .filter(file => /fetch\(\s*["'`]\/(api\/notifications|api\/auth\/me)/.test(read(file)))
      .map(relative);
    assert.deepEqual(hits, []);
  });
});

describe("low-level modules keep their dependency direction", () => {
  it("does not import the migration layer from the initial schema", () => {
    const schema = read(path.join(root, "lib/db/schema.ts"));
    assert.ok(!/from\s+"\.\.\/migrations\//.test(schema), "db/schema.ts 不得反向依赖 migrations/");
  });

  it("does not import the database barrel from cookie options", () => {
    const cookie = read(path.join(root, "lib/auth/cookie.ts"));
    assert.ok(!/from\s+"\.\.\/db(?:\.ts)?"/.test(cookie), "auth/cookie.ts 不得导入 db.ts");
  });

  it("keeps zero-dependency shared contracts import-free", () => {
    for (const file of ["lib/env.ts", "lib/link-usage.ts", "lib/license-types.ts", "lib/auth/session-constants.ts", "lib/db/ddl.ts"]) {
      assert.ok(!/^\s*import\s/m.test(read(path.join(root, file))), `${file} 应保持零依赖`);
    }
  });
});
