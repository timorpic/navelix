import { withRequestLogging } from "@/lib/logging/request";
import { localizedJson } from "@/lib/localized-json";
import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { checkCSRF } from "@/lib/csrf";
import { sendUserTelegramNotification } from "@/lib/telegram";
import { readJsonBody, SMALL_JSON_BODY_LIMIT } from "@/lib/request-body";

/** Browser export completion; no caller-supplied message, channel or recipient accepted. */
async function POSTHandler(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) return localizedJson({ error: "未登录" }, { status: 401 });
  const csrf = checkCSRF(req);
  if (!csrf.success) return localizedJson({ error: csrf.error }, { status: csrf.status || 403 });
  try {
    const parsed = await readJsonBody(req, SMALL_JSON_BODY_LIMIT);
    if (!parsed.ok) return localizedJson({ error: parsed.error.message }, { status: parsed.error.status });
    const input: unknown = parsed.value;
    if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(key => key !== "action") || !("action" in input) || input.action !== "export") {
      return localizedJson({ error: "无效操作" }, { status: 400 });
    }
    await sendUserTelegramNotification(user.id, "📦 Navelix：个人 JSON 导出文件已生成。", "dataTransfer");
    return localizedJson({ success: true });
  } catch {
    return localizedJson({ error: "无效请求" }, { status: 400 });
  }
}

export const POST = withRequestLogging("/api/user/telegram/data-transfer", POSTHandler);
