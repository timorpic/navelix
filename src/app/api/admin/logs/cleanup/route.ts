import { requireAdmin } from "@/lib/auth";
import { localizedJson } from "@/lib/localized-json";
import { executeCleanup } from "@/lib/logging/management";
import type { NextRequest } from "next/server";
import { readJsonBody, SMALL_JSON_BODY_LIMIT } from "@/lib/request-body";
export async function POST(req: NextRequest) {
  const user = await requireAdmin(req);
  if (!user) return localizedJson({ error: "需要管理员权限" }, { status: 403 });
  const parsed = await readJsonBody(req, SMALL_JSON_BODY_LIMIT);
  if (!parsed.ok) return localizedJson({ error: parsed.error.message }, { status: parsed.error.status });
  const body = parsed.value as { token?: unknown };
  try { return localizedJson(executeCleanup(user.id, String(body.token ?? ""))); }
  catch { return localizedJson({ error: "清理预览已失效，请重新预览" }, { status: 400 }); }
}
