/**
 * 首次建表与历史升级共用的 DDL 常量。
 *
 * 这些表既由 `db/schema.ts` 在新建库时创建，也由 `migrations/schema.ts` 在旧库
 * 升级时补齐。常量放在 db 层，迁移层单向引用，避免初始 Schema 反向依赖迁移层。
 */

export const API_TOKENS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS api_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      token_prefix TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      last_used_at INTEGER
    );`;

export const CATEGORY_SUBSCRIPTIONS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS user_category_subscriptions (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category_id TEXT NOT NULL,
      owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, category_id, owner_id)
    );`;

/**
 * 工作区高频查询的索引。
 *
 * projects / user_todos / user_links / user_categories 的主键是复合 `(id, user_id)`，
 * 前缀为 id —— 所有 `WHERE user_id = ?` 的查询都无法走主键。这些索引服务：
 * 项目列表与 revision 快照、首页统计与 AI 每日计划、里程碑同步、分类页与级联删除。
 */
export const WORKSPACE_INDEXES_SQL = `
    CREATE INDEX IF NOT EXISTS idx_projects_user_sort
      ON projects(user_id, sort_order);

    CREATE INDEX IF NOT EXISTS idx_user_todos_user_done_created
      ON user_todos(user_id, done, created_at);

    CREATE INDEX IF NOT EXISTS idx_user_todos_user_project
      ON user_todos(user_id, project_id);

    CREATE INDEX IF NOT EXISTS idx_user_links_user_category
      ON user_links(user_id, category);

    CREATE INDEX IF NOT EXISTS idx_user_categories_user
      ON user_categories(user_id);`;
