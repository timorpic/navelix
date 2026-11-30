import { localizedJson } from "@/lib/localized-json";
import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { checkCSRF } from "@/lib/csrf";
import { getTelegramConfigStatus, getTelegramSettings, saveTelegramSettings } from "@/lib/user-notifications";
import { sendTelegramMessage } from "@/lib/telegram";
import { readJsonBody, SMALL_JSON_BODY_LIMIT } from "@/lib/request-body";

/**
 * Telegram 通知配置的 HTTP 处理器。
 *
 * 用户路径与后台兼容路径共享同一实现，但各自用不同路由模板包裹日志，
 * 避免后台请求被记录成用户路径。
 */

export async function GETHandler(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return localizedJson({ error: "未登录" }, { status: 401 });
  return localizedJson({ status: getTelegramConfigStatus(user.id), chatId: getTelegramSettings(user.id).chat_id });
}

export async function PUTHandler(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return localizedJson({ error: "未登录" }, { status: 401 });
  const csrf = checkCSRF(req);
  if (!csrf.success) return localizedJson({ error: csrf.error }, { status: csrf.status || 403 });
  const parsed = await readJsonBody(req, SMALL_JSON_BODY_LIMIT);
  if (!parsed.ok) return localizedJson({ error: parsed.error.message }, { status: parsed.error.status });
  try {
    saveTelegramSettings(user.id, parsed.value);
    return localizedJson({ success: true, status: getTelegramConfigStatus(user.id), chatId: getTelegramSettings(user.id).chat_id });
  } catch (error) {
    return localizedJson({ error: error instanceof Error ? error.message : "保存失败" }, { status: 400 });
  }
}

export async function POSTHandler(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return localizedJson({ error: "未登录" }, { status: 401 });
  const csrf = checkCSRF(req);
  if (!csrf.success) return localizedJson({ error: csrf.error }, { status: csrf.status || 403 });
  const ok = await sendTelegramMessage(user.id, "🔔 Navelix Telegram 通知测试：通知配置已生效。");
  return localizedJson(ok ? { success: true } : { error: "发送失败，请检查 Token、Chat ID 和总开关" }, { status: ok ? 200 : 400 });
}
