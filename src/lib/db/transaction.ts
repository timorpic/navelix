import type { DatabaseSync } from "node:sqlite";

/**
 * 统一事务入口。
 *
 * 顶层使用 `BEGIN IMMEDIATE` 取得写锁；已在事务内时降级为 SAVEPOINT，
 * 使领域函数既能独占事务，也能被 revision 校验或批量写入包裹。
 * 名称由调用方以静态标识符传入，不来自请求数据。
 */
export function runInTransaction<T>(db: DatabaseSync, name: string, task: () => T): T {
  const nested = db.isTransaction;
  db.exec(nested ? `SAVEPOINT ${name}` : "BEGIN IMMEDIATE");
  try {
    const result = task();
    db.exec(nested ? `RELEASE ${name}` : "COMMIT");
    return result;
  } catch (error) {
    try {
      db.exec(nested ? `ROLLBACK TO ${name}; RELEASE ${name}` : "ROLLBACK");
    } catch {
      // 保留原始错误；连接层会负责后续恢复。
    }
    throw error;
  }
}
