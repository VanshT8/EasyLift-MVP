import { describe, expect, it } from "vitest";
import { comparisonInsight, monthlyPrice, weekAnalytics } from "./analytics";
import { EQUIPMENT } from "./config";
import { hourlyForecast, hourlyGymForecast } from "./forecast";
import { nextSevenDays } from "./time";

// 2026-03-09 is a Monday.
const WEEK = nextSevenDays("2026-03-09");

describe("weekAnalytics", () => {
  const a = weekAnalytics(WEEK);

  it("covers every equipment category, sorted by demand", () => {
    expect(a.equipment.map((e) => e.id).sort()).toEqual(EQUIPMENT.map((e) => e.id).sort());
    for (let i = 1; i < a.equipment.length; i++) {
      expect(a.equipment[i - 1].average).toBeGreaterThanOrEqual(a.equipment[i].average);
    }
  });

  it("matches the hourly forecast it summarizes", () => {
    const all = WEEK.flatMap((d) => hourlyGymForecast(d).map((p) => p.utilization));
    expect(a.gymAverage).toBeCloseTo(all.reduce((s, u) => s + u, 0) / all.length, 10);
    const top = a.equipment[0];
    const peak = Math.max(...WEEK.flatMap((d) => hourlyForecast([top.id], d).map((p) => p.utilization)));
    expect(top.peak.utilization).toBeCloseTo(peak, 10);
    expect(a.peakHour.utilization).toBe(Math.max(...a.hourProfile.map((h) => h.utilization)));
  });

  it("produces three insights that name the top and bottom equipment", () => {
    expect(a.insights).toHaveLength(3);
    expect(a.insights[0].body).toContain(a.equipment[0].name);
    expect(a.insights[1].body).toContain(a.equipment[a.equipment.length - 1].name);
    expect(a.insights[2].kind).toBe("maintenance");
  });
});

describe("comparisonInsight", () => {
  it("calls out an hour where equipment and gym levels disagree", () => {
    const date = WEEK[0];
    const text = comparisonInsight(hourlyForecast(["squat-rack"], date), hourlyGymForecast(date), "squat racks");
    expect(text).toMatch(/squat racks/);
  });

  it("returns null without overlapping hours", () => {
    expect(comparisonInsight([], hourlyGymForecast(WEEK[0]), "x")).toBeNull();
  });
});

describe("pricing", () => {
  it("is $500 base plus $1 per active member", () => {
    expect(monthlyPrice(500)).toBe(1000);
    expect(monthlyPrice(500) * 12).toBe(12000);
    expect(monthlyPrice(0)).toBe(500);
  });
});
