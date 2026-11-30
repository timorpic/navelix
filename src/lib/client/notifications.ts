"use client";

// 相对时间格式化统一由 lib/date-utils.ts 提供（保持此导出以兼容既有导入）
export { formatRelativeTime } from "../date-utils.ts";

export interface NotificationItem {
  id: string;
  title: string;
  content: string;
  source?: string;
  createdAt: number;
  read: boolean;
}

/**
 * 后台操作或业务模块触发时写入一条通知，声明来源模块：
 * @param title 通知标题
 * @param content 详细内容
 * @param source 来源标识：'api' (API推送) | 'calendar' (日历日程) | 'project' (项目管理) | 'dashboard' (数据看板) | 'system' (系统设置)
 */
export async function pushNotification(
  title: string,
  content: string,
  source: "api" | "calendar" | "project" | "system" | string = "system",
) {
  try {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content, source }),
    });
  } catch {
    // 通知失败不影响操作本身
  }
}

export interface NotificationListResult {
  notifications: NotificationItem[];
  unreadCount: number;
}

/** 读取当前用户的通知列表与未读数。 */
export async function listNotifications(): Promise<NotificationListResult> {
  const response = await fetch("/api/notifications");
  if (!response.ok) throw new Error("Load notifications failed");
  const data = await response.json();
  return {
    notifications: Array.isArray(data?.notifications) ? data.notifications : [],
    unreadCount: Number.isInteger(data?.unreadCount) ? data.unreadCount : 0,
  };
}

/** 将当前用户全部通知标记为已读。 */
export async function markAllNotificationsRead(): Promise<void> {
  const response = await fetch("/api/notifications/read", { method: "POST" });
  if (!response.ok) throw new Error("Mark notifications read failed");
}

export async function deleteNotificationRecords(id?: string): Promise<void> {
  const response = await fetch(id === undefined ? "/api/notifications" : `/api/notifications/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!response.ok) throw new Error("Delete notification failed");
}
