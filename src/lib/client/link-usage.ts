"use client";

import {
  LINK_USAGE_EVENT,
  LINK_USAGE_KEY,
  parseLinkUsage,
  removeLinkUsageEntry,
  type LinkUsageMap,
} from "../link-usage.ts";

/**
 * 链接访问记录的浏览器适配层。
 *
 * 所有读取、写入、单条删除、清空与订阅都经由此模块；组件不再各自解析
 * localStorage，也不会漏掉变更事件。
 */

export { LINK_USAGE_EVENT } from "../link-usage.ts";

export function readLinkUsage(): LinkUsageMap {
  if (typeof window === "undefined") return {};
  try {
    return parseLinkUsage(localStorage.getItem(LINK_USAGE_KEY));
  } catch {
    return {};
  }
}

export function writeLinkUsage(usage: LinkUsageMap): void {
  localStorage.setItem(LINK_USAGE_KEY, JSON.stringify(usage));
  window.dispatchEvent(new Event(LINK_USAGE_EVENT));
}

export function removeLinkUsage(linkId: string): void {
  writeLinkUsage(removeLinkUsageEntry(readLinkUsage(), linkId));
}

/** 批量移除，只写入并派发一次变更事件。 */
export function removeLinkUsageMany(linkIds: readonly string[]): void {
  if (linkIds.length === 0) return;
  const usage = readLinkUsage();
  for (const id of linkIds) delete usage[id];
  writeLinkUsage(usage);
}

export function clearLinkUsage(): void {
  localStorage.removeItem(LINK_USAGE_KEY);
  window.dispatchEvent(new Event(LINK_USAGE_EVENT));
}

export function recordLinkUsage(linkId: string): void {
  try {
    const usageMap = readLinkUsage();
    const existing = usageMap[linkId] || { count: 0, lastUsed: 0 };
    usageMap[linkId] = { count: existing.count + 1, lastUsed: Date.now() };
    writeLinkUsage(usageMap);
  } catch (error) {
    console.warn("[Navelix] link-usage 记录失败", error);
  }
}

/** 订阅本页写入、跨标签页 storage 变化。 */
export function subscribeLinkUsage(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === LINK_USAGE_KEY) listener();
  };
  window.addEventListener(LINK_USAGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(LINK_USAGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
