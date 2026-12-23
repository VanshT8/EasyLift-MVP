"use client";

import {
  Activity,
  Check,
  CircleCheck,
  Clock,
  FlaskConical,
  Info,
  type LucideIcon,
  TrendingDown,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { useId, useState } from "react";
import { type InsightKind, PRICING, monthlyPrice, weekAnalytics } from "@/lib/analytics";
import { GYM, LEVEL_LABEL, levelForUtilization } from "@/lib/config";
import { gymHours, hourlyGymForecast, summarizeSeries } from "@/lib/forecast";
import { formatAxisTime, formatRange, formatTime, longWeekday, nextSevenDays, shortWeekday, weekday } from "@/lib/time";
import type { CrowdLevel, DateKey } from "@/lib/types";
import { ChartLegend, ForecastBars } from "../charts/ForecastBars";
import { LEVEL_LEGEND, levelBars } from "../charts/levelBars";
import { EQUIPMENT_ICON } from "../icons";
import { Card, CardTitle, LEVEL_STYLES, LevelChip, PageHeader, UtilBar, cx } from "../ui";

const pct = (u: number) => `${Math.round(u * 100)}%`;
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function ManagerView({ today }: { today: DateKey }) {
  // The next seven days, listed Monday → Sunday so the picker reads like a week.
  const dates = nextSevenDays(today).sort((a, b) => ((weekday(a) + 6) % 7) - ((weekday(b) + 6) % 7));
  const analytics = weekAnalytics(dates);
  const top = analytics.equipment[0];
  const bottom = analytics.equipment[analytics.equipment.length - 1];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Gym manager dashboard"
        subtitle={
          <>
            What a gym operator gets with EasyLift · {GYM.name} <span className="text-subtle">(sample)</span>
          </>
        }
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-warn/12 px-2.5 py-1 text-xs font-semibold text-warn-ink ring-1 ring-inset ring-warn/30">
            <FlaskConical className="size-3.5" aria-hidden="true" />
            Simulated manager dashboard
          </span>
        }
      />

      <p className="flex items-start gap-2 rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm text-blue-100">
        <Info className="mt-0.5 size-4 shrink-0 text-brand-soft" aria-hidden="true" />
        <span>
          A preview built on the same simulated forecast members see, covering the next 7 days. No real gym data is
          used.
        </span>
      </p>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric
          icon={Activity}
          label="Average utilization"
          value={pct(analytics.gymAverage)}
          detail="All open hours this week"
          level={levelForUtilization(analytics.gymAverage)}
        />
        <Metric
          icon={Clock}
          label="Peak traffic hour"
          value={formatAxisTime(analytics.peakHour.start)}
          detail={`Averages ${pct(analytics.peakHour.utilization)} gym-wide`}
          level={levelForUtilization(analytics.peakHour.utilization)}
        />
        <Metric
          icon={TrendingUp}
          label="Most in-demand"
          value={top.name}
          detail={`${pct(top.average)} avg · ${pct(top.eveningAverage)} weekday evenings`}
        />
        <Metric
          icon={TrendingDown}
          label="Least utilized"
          value={bottom.name}
          detail={`${pct(bottom.average)} avg across ${bottom.total} units`}
        />
      </ul>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <PeakHoursCard dates={dates} today={today} />
        </div>
        <div className="lg:col-span-2">
          <EquipmentDemandCard equipment={analytics.equipment} />
        </div>
      </div>

      <InsightsCard insights={analytics.insights} />

      <PricingCard />
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
  detail,
  level,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  level?: CrowdLevel;
}) {
  return (
    <li className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <p className="flex items-center gap-2 text-xs font-medium text-muted">
        <Icon className="size-4 text-brand-soft" aria-hidden="true" />
        {label}
      </p>
      <p className="mt-2 text-lg font-bold leading-tight tracking-tight sm:text-2xl">{value}</p>
      <p className="mt-1 text-xs text-subtle">{detail}</p>
      {level && <LevelChip level={level} className="mt-2" />}
    </li>
  );
}

function PeakHoursCard({ dates, today }: { dates: DateKey[]; today: DateKey }) {
  const [selected, setSelected] = useState(today);
  // Fall back to today if the selection rolled out of the 7-day window (e.g. after midnight).
  const date = dates.includes(selected) ? selected : today;
  const setDate = setSelected;
  const points = hourlyGymForecast(date);
  const hours = gymHours(date);
  const peak = points.reduce((a, b) => (b.utilization > a.utilization ? b : a));

  return (
    <Card aria-labelledby="peak-title" className="h-full">
      <CardTitle id="peak-title" action={<span className="text-xs text-subtle">Whole gym · by hour</span>}>
        Peak hours
      </CardTitle>
      <div role="group" aria-label="Day of week" className="mb-4 grid grid-cols-7 gap-1 rounded-xl bg-surface-2 p-1">
        {dates.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={d === date}
            aria-label={longWeekday(d)}
            onClick={() => setDate(d)}
            className={cx(
              "h-8 rounded-lg text-xs font-semibold transition-colors sm:text-sm",
              d === date ? "bg-brand-strong text-white shadow" : "text-muted hover:text-ink",
            )}
          >
            {shortWeekday(d)}
          </button>
        ))}
      </div>
      <ForecastBars
        data={levelBars(points)}
        height={220}
        tickEvery={3}
        summary={`${longWeekday(date)} forecast. ${summarizeSeries(points, formatAxisTime)}`}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <ChartLegend items={LEVEL_LEGEND} />
        <p className="text-xs text-subtle">
          Open {formatRange(hours.open, hours.close)} · peak {formatTime(peak.start)}
        </p>
      </div>
    </Card>
  );
}

function EquipmentDemandCard({ equipment }: { equipment: ReturnType<typeof weekAnalytics>["equipment"] }) {
  return (
    <Card aria-labelledby="demand-title" className="h-full">
      <CardTitle id="demand-title" action={<span className="text-xs text-subtle">Avg utilization · 7 days</span>}>
        Equipment demand
      </CardTitle>
      <ol className="space-y-4">
        {equipment.map((e) => {
          const Icon = EQUIPMENT_ICON[e.id];
          const eveningLevel = levelForUtilization(e.eveningAverage);
          return (
            <li key={e.id}>
              <div className="mb-1.5 flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted">
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{e.name}</span>
                  <span className="block text-xs text-subtle">
                    {e.total} units · weekday evenings{" "}
                    <span className={LEVEL_STYLES[eveningLevel].text}>{pct(e.eveningAverage)}</span>
                  </span>
                </span>
                <span className={cx("text-sm font-semibold tabular-nums", LEVEL_STYLES[e.level].text)}>
                  {pct(e.average)}
                </span>
              </div>
              <UtilBar value={e.average} level={e.level} label={`${e.name} average utilization`} />
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-xs text-subtle">
        Sorted by average demand. Bars use the same {LEVEL_LABEL.quiet.toLowerCase()} /{" "}
        {LEVEL_LABEL.moderate.toLowerCase()} / {LEVEL_LABEL.busy.toLowerCase()} thresholds as the member app.
      </p>
    </Card>
  );
}

const INSIGHT_STYLE: Record<InsightKind, { icon: LucideIcon; className: string }> = {
  expand: { icon: TrendingUp, className: "bg-bad/12 text-bad-ink" },
  hold: { icon: CircleCheck, className: "bg-good/12 text-good-ink" },
  maintenance: { icon: Wrench, className: "bg-brand/15 text-brand-soft" },
};

function InsightsCard({ insights }: { insights: ReturnType<typeof weekAnalytics>["insights"] }) {
  return (
    <Card aria-labelledby="insights-title">
      <CardTitle id="insights-title" action={<span className="text-xs text-subtle">From this week&apos;s forecast</span>}>
        Operational insights
      </CardTitle>
      <ul className="grid gap-3 md:grid-cols-3">
        {insights.map((i) => {
          const { icon: Icon, className } = INSIGHT_STYLE[i.kind];
          return (
            <li key={i.title} className="rounded-xl border border-line bg-surface-2 p-4">
              <span className={cx("mb-3 grid size-9 place-items-center rounded-lg", className)}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <p className="font-semibold">{i.title}</p>
              <p className="mt-1 text-sm text-muted">{i.body}</p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const FEATURES = [
  "Equipment utilization analytics",
  "Peak-hour forecasting",
  "Personalized member recommendations",
  "Equipment demand insights",
];

const MAX_MEMBERS = 5000;

function PricingCard() {
  const [members, setMembers] = useState(500);
  const sliderId = useId();
  const inputId = useId();
  const monthly = monthlyPrice(members);
  const set = (v: number) => setMembers(Math.min(50000, Math.max(0, Math.round(Number.isFinite(v) ? v : 0))));

  return (
    <Card aria-labelledby="pricing-title">
      <CardTitle
        id="pricing-title"
        action={
          <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-xs font-medium text-muted ring-1 ring-inset ring-line-strong">
            Proposed pricing · prototype
          </span>
        }
      >
        Simple pricing for gyms
      </CardTitle>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              [usd.format(PRICING.baseMonthly), "base fee per gym / month"],
              [`+ ${usd.format(PRICING.perMemberMonthly)}`, "per active member / month"],
              ["Free", "for individual gym members"],
            ].map(([value, label]) => (
              <div key={label} className="rounded-xl bg-surface-2 p-3">
                <dt className="sr-only">{label}</dt>
                <dd>
                  <span className="block text-lg font-bold">{value}</span>
                  <span className="block text-xs text-subtle">{label}</span>
                </dd>
              </div>
            ))}
          </dl>
          <ul className="mt-4 space-y-2 text-sm">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-center gap-2">
                <Check className="size-4 shrink-0 text-good-ink" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-line bg-surface-2 p-4">
          <div className="flex items-end justify-between gap-3">
            <label htmlFor={sliderId} className="text-sm font-medium">
              Active members
            </label>
            <label htmlFor={inputId} className="sr-only">
              Active members (number)
            </label>
            <input
              id={inputId}
              type="number"
              inputMode="numeric"
              min={0}
              max={50000}
              step={1}
              value={members}
              onChange={(e) => set(e.target.valueAsNumber)}
              className="h-9 w-24 rounded-lg border border-line-strong bg-surface px-2 text-right text-sm tabular-nums"
            />
          </div>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={MAX_MEMBERS}
            step={50}
            value={Math.min(members, MAX_MEMBERS)}
            onChange={(e) => set(e.target.valueAsNumber)}
            className="mt-3 w-full accent-brand-strong"
          />
          <div className="mt-1 flex justify-between text-xs text-subtle" aria-hidden="true">
            <span>0</span>
            <span>{MAX_MEMBERS.toLocaleString("en-US")}+</span>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3" aria-live="polite">
            <div className="rounded-xl bg-surface p-3">
              <dt className="text-xs text-subtle">Monthly</dt>
              <dd className="text-2xl font-bold tabular-nums">{usd.format(monthly)}</dd>
            </div>
            <div className="rounded-xl bg-surface p-3">
              <dt className="text-xs text-subtle">Annual</dt>
              <dd className="text-2xl font-bold tabular-nums">{usd.format(monthly * 12)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-subtle">
            {usd.format(PRICING.baseMonthly)} base + {members.toLocaleString("en-US")} members ×{" "}
            {usd.format(PRICING.perMemberMonthly)} = {usd.format(monthly)}/month
          </p>
        </div>
      </div>
    </Card>
  );
}
