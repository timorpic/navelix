/**
 * 用户维度业务表的唯一清单。
 *
 * 物理快照恢复与账号级联删除都依赖完整表集合；新增用户表时在此登记，
 * 两个调用方自动保持一致。
 */

export const USER_DATA_TABLES = [
  "user_configs",
  "user_notification_settings",
  "user_categories",
  "user_links",
  "user_category_subscriptions",
  "projects",
  "user_todos",
  "api_tokens",
  "notifications",
  "telegram_deliveries",
] as const;

/** 通过 users 外键 `ON DELETE CASCADE` 自动清理，不需要显式 DELETE。 */
const AUTO_CASCADE_TABLES: ReadonlySet<string> = new Set([
  "user_category_subscriptions",
  "telegram_deliveries",
]);

/** 物理快照恢复覆盖的业务表（含 users 与 system_settings）。 */
export const RESTORE_TABLES = ["users", ...USER_DATA_TABLES, "system_settings"] as const;

/** 删除用户时需要显式清理的子表（sessions + 非自动级联的业务表）。 */
export const EXPLICIT_CASCADE_TABLES: readonly string[] = [
  "sessions",
  ...USER_DATA_TABLES.filter(table => !AUTO_CASCADE_TABLES.has(table)),
];
