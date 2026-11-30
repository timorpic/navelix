/**
 * 环境开关的唯一解析入口。
 *
 * 同一环境变量在多个模块重复比较字符串会形成隐性契约：新增可接受值或改变
 * 默认值时必须逐处同步。调用方只使用具名函数，不再直接读取这些变量。
 */

/** 是否信任反向代理提供的 X-Forwarded-* / X-Real-IP 头。 */
export function trustProxyEnabled(): boolean {
  return process.env.TRUST_PROXY === "true" || process.env.TRUST_PROXY === "1";
}

/** 是否为 Cookie 启用 Secure；局域网 HTTP 部署默认关闭。 */
export function secureCookiesEnabled(): boolean {
  return process.env.NAVELIX_COOKIE_SECURE === "true";
}
