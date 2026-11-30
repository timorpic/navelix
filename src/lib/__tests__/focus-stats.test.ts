import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { addFocusSeconds, computeFocusStats, toLocalDateStr } from "../focus-stats.ts";

const now = new Date(2026, 11, 2, 12, 0, 0);
const today = toLocalDateStr(now);
const yesterdayDate = new Date(now);
yesterdayDate.setDate(yesterdayDate.getDate() - 1);
const yesterday = toLocalDateStr(yesterdayDate);
const lastWeekDate = new Date(now);
lastWeekDate.setDate(lastWeekDate.getDate() - 7);
const lastWeekSameDay = toLocalDateStr(lastWeekDate);

describe("focus stats", () => {
  it("aggregates this week, today and the weekly trend from local history", () => {
    const stats = computeFocusStats({ [today]: 3600, [yesterday]: 1800, [lastWeekSameDay]: 3600 }, now);
    const todayIndex = (now.getDay() + 6) % 7;
    assert.equal(stats.weeklyData[todayIndex], 1);
    assert.equal(stats.totalHours, 1.5);
    assert.equal(stats.todayMinutes, 60);
    assert.equal(stats.weeklyChange, 50);
    assert.equal(stats.isPositive, true);
  });

  it("returns a stable empty shape without history", () => {
    const stats = computeFocusStats({}, now);
    assert.equal(stats.totalHours, 0);
    assert.equal(stats.todayMinutes, 0);
    assert.deepEqual(stats.weeklyData, [0, 0, 0, 0, 0, 0, 0]);
  });

  it("adds seconds for the current local date without mutating the input", () => {
    const history = { [today]: 10 };
    const next = addFocusSeconds(history, 5, now);
    assert.equal(next[today], 15);
    assert.equal(history[today], 10);
  });
});
