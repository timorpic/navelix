/**
 * 链接访问记录的共享契约。
 *
 * 该结构同时被纯计算（活动流、看板指标）、浏览器适配层与后台导入导出使用。
 * 键与类型只在此定义，避免各模块各自声明后发生漂移。
 */

/** 链接 id -> 点击次数与最近点击时间。 */
export type LinkUsageMap = Record<string, { count: number; lastUsed: number }>;

/** 浏览器 localStorage 中的链接访问记录键。 */
export const LINK_USAGE_KEY = "navelix.link.usage";
