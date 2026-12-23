/**
 * Derived views of the simulated forecast: the Home comparison insight and the
 * gym-manager week summary. Everything is computed from demoForecast, so the
 * numbers in the text always match the charts they sit under.
 */
import { EQUIPMENT, GYM_HOURS, LEVEL_LABEL, levelForUtilization } from "./config";
import { type ForecastFn, type SlotPoint, demoForecast, hourlyForecast, hourlyGymForecast } from "./forecast";
import { formatTime, longWeekday, weekday } from "./time";
import type { CrowdLevel, DateKey, EquipmentConfig, EquipmentId, Minutes } from "./types";

const pct = (u: number) => `${Math.round(u * 100)}%`;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

// ---- Home: equipment vs whole-gym comparison ------------------------------

const GYM_PHRASE: Record<CrowdLevel, string> = { quiet: "quiet", moderate: "moderately busy", busy: "busy" };
const EQUIPMENT_PHRASE: Record<CrowdLevel, string> = {
  quiet: "relatively quiet",
  moderate: "moderately busy",
  busy: "in high demand",
};

/**
 * One-sentence comparison between an equipment series and the whole-gym series
 * for the same date. Prefers the hour where the two crowd levels disagree most,
 * because that is where a general crowd tracker would mislead.
 */
export function comparisonInsight(
  series: SlotPoint[],
  gym: SlotPoint[],
  subject: string,
  verb: "is" | "are" = "are",
): string | null {
  const gymByStart = new Map(gym.map((p) => [p.start, p]));
  const pairs = series.flatMap((s) => {
    const g = gymByStart.get(s.start);
    return g ? [{ s, g, diff: s.utilization - g.utilization }] : [];
  });
  if (pairs.length === 0) return null;

  const disagree = pairs.filter((p) => p.s.level !== p.g.level);
  if (disagree.length > 0) {
    const { s, g, diff } = disagree.reduce((a, b) => (Math.abs(b.diff) > Math.abs(a.diff) ? b : a));
    const time = formatTime(s.start);
    const gymText = `The gym is expected to be ${GYM_PHRASE[g.level]} at ${time} (${pct(g.utilization)})`;
    return diff > 0
      ? `${gymText}, but ${subject} ${verb} expected to be ${EQUIPMENT_PHRASE[s.level]} (${pct(s.utilization)}).`
      : `${gymText}, but ${subject} ${verb} expected to be ${EQUIPMENT_PHRASE[s.level]} (${pct(s.utilization)}) — a good window for your workout.`;
  }

  const cap = subject.charAt(0).toUpperCase() + subject.slice(1);
  const widest = pairs.reduce((a, b) => (Math.abs(b.diff) > Math.abs(a.diff) ? b : a));
  if (Math.abs(widest.diff) >= 0.06) {
    const { s, g, diff } = widest;
    return `At ${formatTime(s.start)}, ${subject} ${verb} expected to be ${pct(s.utilization)} in use versus ${pct(
      g.utilization,
    )} for the whole gym — ${diff > 0 ? "more contested" : "less contested"} than the overall crowd suggests.`;
  }
  const peak = series.reduce((a, b) => (b.utilization > a.utilization ? b : a));
  return `${cap} closely ${verb === "is" ? "tracks" : "track"} the overall gym crowd, peaking around ${formatTime(peak.start)} (${pct(peak.utilization)}).`;
}

// ---- Manager dashboard -----------------------------------------------------

export interface EquipmentDemand {
  id: EquipmentId;
  name: string;
  singular: string;
  total: number;
  /** Mean hourly utilization over every open hour in the week. */
  average: number;
  /** Highest single-hour utilization in the week. */
  peak: { date: DateKey; start: Minutes; utilization: number };
  /** Mean utilization 5–8 PM on weekdays. */
  eveningAverage: number;
  /** Open hours in the week at or above the "busy" threshold. */
  busyHours: number;
  level: CrowdLevel;
}

export interface HourProfile {
  start: Minutes;
  utilization: number;
  /** How many of the week's days the gym is open at this hour. */
  days: number;
}

export type InsightKind = "expand" | "hold" | "maintenance";

export interface Insight {
  kind: InsightKind;
  title: string;
  body: string;
}

export interface WeekAnalytics {
  dates: DateKey[];
  gymAverage: number;
  /** Whole-gym utilization by hour of day, averaged over the days open at that hour. */
  hourProfile: HourProfile[];
  peakHour: HourProfile;
  quietHour: HourProfile;
  /** Sorted by average utilization, highest first. */
  equipment: EquipmentDemand[];
  insights: Insight[];
}

const EVENING = { from: 17 * 60, to: 20 * 60 };
const BUSY = 0.75;
const isWeekday = (date: DateKey) => {
  const d = weekday(date);
  return d >= 1 && d <= 5;
};

function equipmentDemand(e: EquipmentConfig, dates: DateKey[], forecast: ForecastFn): EquipmentDemand {
  const all: { date: DateKey; point: SlotPoint }[] = dates.flatMap((date) =>
    hourlyForecast([e.id], date, forecast).map((point) => ({ date, point })),
  );
  const evening = all.filter(
    ({ date, point }) => isWeekday(date) && point.start >= EVENING.from && point.start < EVENING.to,
  );
  const top = all.reduce((a, b) => (b.point.utilization > a.point.utilization ? b : a));
  const average = mean(all.map((x) => x.point.utilization));
  return {
    id: e.id,
    name: e.name,
    singular: e.singular,
    total: e.total,
    average,
    peak: { date: top.date, start: top.point.start, utilization: top.point.utilization },
    eveningAverage: mean(evening.map((x) => x.point.utilization)),
    busyHours: all.filter((x) => x.point.utilization >= BUSY).length,
    level: levelForUtilization(average),
  };
}

function hourProfile(dates: DateKey[], forecast: ForecastFn): HourProfile[] {
  const byHour = new Map<Minutes, number[]>();
  for (const date of dates) {
    for (const p of hourlyGymForecast(date, forecast)) {
      byHour.set(p.start, [...(byHour.get(p.start) ?? []), p.utilization]);
    }
  }
  return [...byHour.entries()]
    .sort(([a], [b]) => a - b)
    .map(([start, us]) => ({ start, utilization: mean(us), days: us.length }));
}

const hourRange = (start: Minutes) => `${formatTime(start)}–${formatTime(start + 60)}`;

function buildInsights(equipment: EquipmentDemand[], quietHour: HourProfile): Insight[] {
  const top = equipment[0];
  const bottom = equipment[equipment.length - 1];
  const insights: Insight[] = [];

  if (top.busyHours >= 3) {
    insights.push({
      kind: "expand",
      title: `Consider adding another ${top.singular}`,
      body: `${top.name} have the highest demand: ${pct(top.eveningAverage)} average use 5–8 PM on weekdays, busy (75%+) for ${
        top.busyHours
      } hours this week, peaking at ${pct(top.peak.utilization)} on ${longWeekday(top.peak.date)} at ${formatTime(
        top.peak.start,
      )}. One more unit would ease evening waits.`,
    });
  } else {
    insights.push({
      kind: "hold",
      title: `Monitor ${top.name.toLowerCase()}`,
      body: `${top.name} are the most in-demand equipment (${pct(top.average)} average, ${pct(top.eveningAverage)} on weekday evenings) but stay below busy levels for most of the week.`,
    });
  }

  insights.push({
    kind: "hold",
    title: `No need for more ${bottom.name.toLowerCase()}`,
    body: `${bottom.name} average just ${pct(bottom.average)} utilization across ${bottom.total} units${
      bottom.busyHours === 0 ? " and never reach busy levels" : `, busy for only ${bottom.busyHours} hours`
    } this week. Additional purchases are likely unnecessary.`,
  });

  insights.push({
    kind: "maintenance",
    title: `Schedule maintenance around ${formatTime(quietHour.start)}`,
    body: `${hourRange(quietHour.start)} is the quietest regular hour, averaging ${pct(quietHour.utilization)} gym-wide (${LEVEL_LABEL[
      levelForUtilization(quietHour.utilization)
    ].toLowerCase()}). Servicing equipment then disrupts the fewest members.`,
  });

  return insights;
}

/** Week-level summary for the manager preview over the given dates (normally the next 7 days). */
export function weekAnalytics(dates: DateKey[], forecast: ForecastFn = demoForecast): WeekAnalytics {
  const equipment = EQUIPMENT.map((e) => equipmentDemand(e, dates, forecast)).sort((a, b) => b.average - a.average);
  const profile = hourProfile(dates, forecast);
  const gymAverage = mean(dates.flatMap((d) => hourlyGymForecast(d, forecast).map((p) => p.utilization)));
  const peakHour = profile.reduce((a, b) => (b.utilization > a.utilization ? b : a));
  // "Regular" hours: open on most days, so a maintenance slot is usable week-round.
  const minDays = Math.ceil(Math.min(dates.length, Object.keys(GYM_HOURS).length) * 0.7);
  const regular = profile.filter((h) => h.days >= minDays);
  const quietHour = (regular.length ? regular : profile).reduce((a, b) => (b.utilization < a.utilization ? b : a));
  return {
    dates,
    gymAverage,
    hourProfile: profile,
    peakHour,
    quietHour,
    equipment,
    insights: buildInsights(equipment, quietHour),
  };
}

// ---- Pricing ---------------------------------------------------------------

export const PRICING = { baseMonthly: 500, perMemberMonthly: 1 } as const;

export function monthlyPrice(activeMembers: number): number {
  return PRICING.baseMonthly + PRICING.perMemberMonthly * Math.max(0, Math.round(activeMembers));
}
