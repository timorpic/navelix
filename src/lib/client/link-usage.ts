"use client";

import { LINK_USAGE_KEY, type LinkUsageMap } from "../link-usage.ts";

export function recordLinkUsage(linkId: string) {
  try {
    const raw = localStorage.getItem(LINK_USAGE_KEY);
    const usageMap: LinkUsageMap = raw
      ? JSON.parse(raw)
      : {};
    const existing = usageMap[linkId] || { count: 0, lastUsed: 0 };
    usageMap[linkId] = {
      count: existing.count + 1,
      lastUsed: Date.now(),
    };
    localStorage.setItem(LINK_USAGE_KEY, JSON.stringify(usageMap));
    window.dispatchEvent(new Event("navelix-link-clicked"));
  } catch (e) {
    console.warn("[Navelix] link-usage 记录失败", e);
  }
}
