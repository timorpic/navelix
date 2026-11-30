/**
 * 会话常量。
 *
 * 放在 auth 边界内，避免 Cookie 选项等纯配置导入 `db.ts` 时顺带打开数据库、
 * 执行建表与迁移。数据库类型模块继续重导出这些常量以保持既有导入路径。
 */

export const SESSION_COOKIE = "navelix_session";

/** 连续活跃时，每次续期后的最大空闲时长。 */
export const SESSION_IDLE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** 从首次登录起的硬上限；到期后必须重新验证身份。 */
export const SESSION_MAX_TTL_MS = 30 * 24 * 60 * 60 * 1000;
