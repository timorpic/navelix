import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { db } from "../db.ts";
import {
  EXPLICIT_CASCADE_TABLES,
  RESTORE_TABLES,
  USER_DATA_TABLES,
} from "../db/tables.ts";

function tableExists(name: string): boolean {
  return db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !== undefined;
}

function columns(name: string): string[] {
  return (db.prepare(`PRAGMA table_info(${name})`).all() as { name: string }[]).map(row => row.name);
}

describe("user data table inventory", () => {
  it("covers every restored table in the live schema", () => {
    for (const table of RESTORE_TABLES) {
      assert.ok(tableExists(table), `missing table: ${table}`);
    }
  });

  it("keeps every user data table scoped by user_id", () => {
    for (const table of USER_DATA_TABLES) {
      assert.ok(columns(table).includes("user_id"), `${table} must expose user_id`);
    }
  });

  it("restores all user data tables and excludes auto-cascade tables from explicit deletes", () => {
    for (const table of USER_DATA_TABLES) {
      assert.ok((RESTORE_TABLES as readonly string[]).includes(table), `${table} missing from restore list`);
    }
    assert.ok(!EXPLICIT_CASCADE_TABLES.includes("user_category_subscriptions"));
    assert.ok(!EXPLICIT_CASCADE_TABLES.includes("telegram_deliveries"));
  });
});
