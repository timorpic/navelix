/**
 * 配置对象中的明文密钥剔除规则。
 *
 * 浏览器缓存与个人数据导出共用同一范围，避免某个出口遗漏历史 snake_case
 * 字段或通知凭据。
 */
export function stripConfigSecrets<T>(config: T): T {
  const safe = { ...(config as Record<string, unknown>) };
  delete safe.aiApiKey;
  delete safe.weatherApiKey;
  delete safe.ai_api_key;
  delete safe.weather_api_key;
  delete safe.botToken;
  delete safe.telegram_bot_token;
  return safe as T;
}
