import { withRequestLogging } from "@/lib/logging/request";
import { localizedJson } from "@/lib/localized-json";
import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  countUnread,
  createNotification,
  deleteAllNotifications,
  listNotifications,
} from "@/lib/notification-store";
import { readJsonBody, SMALL_JSON_BODY_LIMIT } from "@/lib/request-body";

// GET /api/notifications - 当前用户的操作记录（最新在前）
async function GETHandler(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return localizedJson({ error: "未登录" }, { status: 401 });
  }

  return localizedJson({
    notifications: listNotifications(user.id),
    unreadCount: countUnread(user.id),
  });
}

// POST /api/notifications - 记录一条当前用户的操作通知，携带声明来源（source / tag）
async function POSTHandler(req: NextRequest) {
  const user = await getSessionUser(req);
  if (!user) {
    return localizedJson({ error: "未登录" }, { status: 401 });
  }

  const parsed = await readJsonBody(req, SMALL_JSON_BODY_LIMIT, null);
  if (!parsed.ok) return localizedJson({ error: parsed.error.message }, { status: parsed.error.status });
  const body = parsed.value as Parameters<typeof createNotification>[1] | null;
  if (!String(body?.title ?? "").trim()) {
    return localizedJson({ error: "通知标题不能为空" }, { status: 400 });
  }

  return localizedJson(
    { notification: createNotification(user.id, body as Parameters<typeof createNotification>[1]) },
    { status: 201 },
  );
}

// DELETE /api/notifications - 清空当前用户全部操作记录
async function DELETEHandler() {
  const user = await getSessionUser();
  if (!user) {
    return localizedJson({ error: "未登录" }, { status: 401 });
  }

  deleteAllNotifications(user.id);
  return localizedJson({ ok: true });
}

export const GET = withRequestLogging("/api/notifications", GETHandler);
export const POST = withRequestLogging("/api/notifications", POSTHandler);
export const DELETE = withRequestLogging("/api/notifications", DELETEHandler);
