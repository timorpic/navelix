"use client";

import { useSyncExternalStore } from "react";
import type { FocusStatsData } from "@/lib/focus-stats";
import {
  getFocusServerSnapshot,
  getFocusSnapshot,
  subscribeFocusTracker,
} from "@/lib/client/focus-tracker-store";

export type { FocusStatsData } from "@/lib/focus-stats";

/**
 * 订阅页面内唯一的专注计时快照。
 *
 * 计时与持久化由 `focus-tracker-store` 单例负责；本 Hook 只建立订阅，
 * 多个消费者共享同一份快照，不会重复累加本地历史。
 */
export function useFocusTracker(): FocusStatsData {
  return useSyncExternalStore(subscribeFocusTracker, getFocusSnapshot, getFocusServerSnapshot);
}
