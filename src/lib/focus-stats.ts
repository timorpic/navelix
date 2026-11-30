/**
 * 专注计时的纯计算与本地存储契约。
 *
 * 计时状态由浏览器本地历史按日期累计；本模块只负责日期归一、周聚合与
 * 指标计算，不接触 React、定时器或 DOM，便于单测覆盖。
 */

export const FOCUS_TRACKER_KEY = "navelix.focus.tracker.v1";

export interface FocusStatsData {
  totalHours: number;
  weeklyChange: number;
  dailyAverage: number;
  isPositive: boolean;
  /** 周一到周日，单位小时。 */
  weeklyData: number[];
  todayMinutes: number;
}

export const EMPTY_FOCUS_STATS: FocusStatsData = Object.freeze({
  totalHours: 0,
  weeklyChange: 0,
  dailyAverage: 0,
  isPositive: true,
  weeklyData: [0, 0, 0, 0, 0, 0, 0],
  todayMinutes: 0,
});

function getDayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function toLocalDateStr(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonday(date: Date): Date {
  const monday = new Date(date);
  const day = monday.getDay();
  const diff = monday.getDate() - day + (day === 0 ? -6 : 1);
  monday.setDate(diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function weekHours(history: Record<string, number>, monday: Date): number[] {
  const data = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(date.getDate() + i);
    const seconds = history[toLocalDateStr(date)] || 0;
    data[i] = parseFloat((seconds / 3600).toFixed(1));
  }
  return data;
}

/** 按本地日期聚合本周、上周与今日指标。 */
export function computeFocusStats(history: Record<string, number>, now = new Date()): FocusStatsData {
  const thisMonday = getMonday(now);
  const lastMonday = new Date(thisMonday);
  lastMonday.setDate(lastMonday.getDate() - 7);

  const weeklyData = weekHours(history, thisMonday);
  const lastWeekData = weekHours(history, lastMonday);

  const totalHours = parseFloat(weeklyData.reduce((sum, hours) => sum + hours, 0).toFixed(1));
  const lastWeekTotalHours = parseFloat(lastWeekData.reduce((sum, hours) => sum + hours, 0).toFixed(1));

  let weeklyChange = 0;
  let isPositive = true;
  if (lastWeekTotalHours > 0) {
    const diff = ((totalHours - lastWeekTotalHours) / lastWeekTotalHours) * 100;
    weeklyChange = parseFloat(Math.abs(diff).toFixed(1));
    isPositive = diff >= 0;
  } else if (totalHours > 0) {
    weeklyChange = 100;
    isPositive = true;
  }

  const daysPassedSoFar = getDayIndex(now) + 1;
  const dailyAverage = parseFloat((totalHours / daysPassedSoFar).toFixed(1));
  const todayMinutes = Math.floor((history[toLocalDateStr(now)] || 0) / 60);

  return { totalHours, weeklyChange, dailyAverage, isPositive, weeklyData, todayMinutes };
}

/** 在本地历史中累加一次可见时长。 */
export function addFocusSeconds(
  history: Record<string, number>,
  seconds: number,
  now = new Date(),
): Record<string, number> {
  const dateStr = toLocalDateStr(now);
  return { ...history, [dateStr]: (history[dateStr] || 0) + seconds };
}
