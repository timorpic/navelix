import { withRequestLogging } from "@/lib/logging/request";
import { localizedJson } from "@/lib/localized-json";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { readJsonBody, SMALL_JSON_BODY_LIMIT } from "@/lib/request-body";

async function POSTHandler(req: NextRequest) {
  const adminUser = await requireAdmin(req);
  if (!adminUser) {
    return localizedJson({ error: "无权访问，仅管理员可执行清理操作" }, { status: 403 });
  }

  const parsed = await readJsonBody(req, SMALL_JSON_BODY_LIMIT, {});
  if (!parsed.ok) return localizedJson({ error: parsed.error.message }, { status: parsed.error.status });
  const body = parsed.value as Record<string, unknown>;
  const target = typeof body.target === "string" ? body.target : "all";

  let purgedCount = 0;

  if (target === "notifications" || target === "all") {
    const res = db.prepare("DELETE FROM notifications WHERE read = 1 OR created_at < ?").run(Date.now() - 7 * 24 * 60 * 60 * 1000);
    purgedCount += Number(res.changes || 0);
  }

  if (target === "vacuum" || target === "all") {
    try {
      db.exec("VACUUM;");
    } catch {}
  }

  return localizedJson({
    success: true,
    message: `清理维护已完成，共释放/清理了 ${purgedCount} 条历史操作记录`,
    purgedCount,
  });
}

export const POST = withRequestLogging("/api/admin/cache-purge", POSTHandler);
