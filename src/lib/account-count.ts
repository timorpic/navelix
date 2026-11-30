import { db } from "./db.ts";

/**
 * 当前占用授权席位的账号数。
 *
 * 停用账号不占席位；注册、管理员创建/启用与授权切换必须使用同一口径。
 * 单独成模块以避免 `license.ts` 与 `license-seat-store.ts` 互相导入。
 */
export function enabledAccountCount(): number {
  return (db.prepare("SELECT COUNT(*) AS count FROM users WHERE disabled = 0").get() as { count: number }).count;
}
