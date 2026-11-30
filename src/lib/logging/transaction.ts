import { db } from "../db.ts";
import { runInTransaction } from "../db/transaction.ts";

/** SAVEPOINT composes with existing domain transactions and rolls audit and writes back together. */
export function auditedTransaction<T>(task: () => T): T {
  return runInTransaction(db, "logged_operation", task);
}
