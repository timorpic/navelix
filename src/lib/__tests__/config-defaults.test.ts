import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { USER_CONFIG_COLUMNS, defaultUserConfig } from "../user-config-columns.ts";

/**
 * 列元数据同时驱动建表 DDL 与读取兜底。两者不一致时，新库/新行会拿到
 * 与 `defaultUserConfig()` 不同的值，且只有真实使用才能发现。
 *
 * `language` 是已知历史特例：SQL 默认保留 `zh`，读取时规范为 `zh-CN`。
 */
const LEGACY_DEFAULTS = new Set(["language"]);

function sqlDefault(def: string): string | number | undefined {
  const match = def.match(/DEFAULT\s+(?:'([^']*)'|(-?\d+(?:\.\d+)?))/);
  if (!match) return undefined;
  return match[1] !== undefined ? match[1] : Number(match[2]);
}

function normalized(value: boolean | string | number): string | number {
  return typeof value === "boolean" ? (value ? 1 : 0) : value;
}

describe("user config defaults", () => {
  it("keeps SQL defaults aligned with configDefault", () => {
    for (const column of USER_CONFIG_COLUMNS) {
      if (column.configDefault === undefined || LEGACY_DEFAULTS.has(column.column)) continue;
      assert.equal(
        String(sqlDefault(column.def)),
        String(normalized(column.configDefault)),
        `${column.column} 的 SQL 默认值与 configDefault 不一致`,
      );
    }
  });

  it("builds the read fallback from the same metadata", () => {
    const defaults = defaultUserConfig();
    for (const column of USER_CONFIG_COLUMNS) {
      if (!column.configKey || column.configDefault === undefined) continue;
      assert.deepEqual(defaults[column.configKey], column.configDefault, `${column.column} 的读取兜底不一致`);
    }
  });
});
