"use client";

import {
  EMPTY_FOCUS_STATS,
  FOCUS_TRACKER_KEY,
  addFocusSeconds,
  computeFocusStats,
  type FocusStatsData,
} from "../focus-stats.ts";

/**
 * 专注计时的浏览器侧单例。
 *
 * 同一页面可能同时挂载看板、专注卡片与日程概览。若每个消费者各自启动
 * 5 秒定时器，本地历史会被重复累加。此模块只保留一个定时器与一份快照，
 * 所有消费者通过 `useSyncExternalStore` 共享。
 */

const TICK_MS = 5000;
const listeners = new Set<() => void>();
let snapshot: FocusStatsData = EMPTY_FOCUS_STATS;
let timer: ReturnType<typeof setInterval> | null = null;
let visibilityHandler: (() => void) | null = null;
let tabVisible = true;

function readHistory(): Record<string, number> {
  try {
    const raw = localStorage.getItem(FOCUS_TRACKER_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed as Record<string, number> : {};
  } catch {
    return {};
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

function refresh(): void {
  snapshot = computeFocusStats(readHistory());
  emit();
}

function tick(): void {
  if (!tabVisible) return;
  try {
    const history = addFocusSeconds(readHistory(), TICK_MS / 1000);
    localStorage.setItem(FOCUS_TRACKER_KEY, JSON.stringify(history));
  } catch {
    // 存储不可用时仍刷新一次，保持界面与可读历史一致。
  }
  refresh();
}

function start(): void {
  if (timer) return;
  tabVisible = typeof document === "undefined" ? true : !document.hidden;
  visibilityHandler = () => {
    tabVisible = !document.hidden;
  };
  document.addEventListener("visibilitychange", visibilityHandler);
  timer = setInterval(tick, TICK_MS);
  refresh();
}

function stop(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (visibilityHandler) {
    document.removeEventListener("visibilitychange", visibilityHandler);
    visibilityHandler = null;
  }
}

export function subscribeFocusTracker(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stop();
  };
}

export function getFocusSnapshot(): FocusStatsData {
  return snapshot;
}

export function getFocusServerSnapshot(): FocusStatsData {
  return EMPTY_FOCUS_STATS;
}
