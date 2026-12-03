"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { periodTotal, shiftDate, stackedWindow, weeklyGrowth, type UsageCache } from "@/lib/openrouter-usage";

const COLORS = ["#9bd8d3", "#ff9564", "#b6a6ee", "#c1ed86", "#f4ca83", "#64b5ed", "#ed99bf", "#d3cf98", "#637e99", "#374e63"];
const exact = (v: string | null) => v === null ? "Unavailable" : BigInt(v).toLocaleString("en-US");
const compact = (v: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v);
const shortDate = (date: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date + "T00:00:00Z"));

export function TokenUsageChart({ cache, endDate: initialEndDate }: { cache: UsageCache; endDate: string }) {
  const [endDate, setEndDate] = useState(initialEndDate);
  const [range, setRange] = useState(90);
  const [selected, setSelected] = useState<string | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const updateDate = () => setEndDate(shiftDate(new Date().toISOString().slice(0, 10), -1));
    updateDate();
    const timer = setInterval(updateDate, 60_000);
    return () => clearInterval(timer);
  }, []);
  const plot = useMemo(() => stackedWindow(cache, range, endDate), [cache, range, endDate]);
  const focused = plot.days.find(d => d.date === selected) ?? plot.days.at(-1)!;
  const covered = plot.days.filter(d => d.observation !== null).length;
  const hasObservations = covered > 0;
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [hasObservations]);
  const latest = cache.days.at(-1);
  const weekly = periodTotal(cache, 7, endDate);
  const monthly = periodTotal(cache, 30, endDate);
  const growth = weeklyGrowth(cache, endDate);
  const top = 14, bottom = 242, left = 54, right = width - 12;
  const slot = (right - left) / range;
  const maximum = Math.max(1, ...plot.days.flatMap(d => [Number(d.observation?.total ?? 0), d.average ?? 0])) * 1.08;
  const y = (value: number) => bottom - value / maximum * (bottom - top);
  const x = (index: number) => left + (index + 0.5) * slot;
  const focusedIndex = plot.days.indexOf(focused);
  const moveFocus = (clientX: number, target: SVGSVGElement) => {
    const bounds = target.getBoundingClientRect();
    const svgX = (clientX - bounds.left) * width / bounds.width;
    const index = Math.max(0, Math.min(range - 1, Math.floor((svgX - left) / slot)));
    setSelected(plot.days[index].date);
  };

  return <section className="min-w-0 space-y-4 border border-line bg-panel p-4" aria-labelledby={titleId}>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="text-sm text-amber">All providers · public OpenRouter traffic</p>
        <h3 id={titleId} className="text-xl">Daily raw tokens processed</h3>
        <p className="mt-1 text-sm text-muted">Input + output tokens / completed UTC day</p>
      </div>
      <div className="flex gap-1" role="group" aria-label="Token history window">
        {[7, 30, 90].map(days => <button key={days} type="button" aria-pressed={range === days} className={`min-h-11 border border-line px-3 text-sm ${range === days ? "bg-good text-background" : "bg-background"}`} onClick={() => { setRange(days); setSelected(null); }}>{days} days</button>)}
      </div>
    </div>
    <p id={descriptionId} className="text-sm leading-6 text-muted">
      This is aggregate model traffic across providers. Nebius-routed tokens cannot be isolated from this dataset.
      Colors identify the eight largest observed model totals in this window, other ranked models, and the source&apos;s Other bucket.
      No model below the daily top 50 is assigned an individual value. Tokenizers differ across providers.
    </p>
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {[["Latest observed UTC day", latest?.total ?? null, latest?.date ?? "No observation"], ["Trailing 7-day total", weekly, "Through " + endDate], ["Trailing 30-day total", monthly, "Through " + endDate]].map(([label, value, note]) => <div key={label} className="min-w-0 border-t border-line pt-2"><dt className="text-sm text-muted">{label}</dt><dd className="break-words font-mono text-lg">{exact(value)}</dd><dd className="text-sm text-muted">{note}</dd></div>)}
    </dl>
    <p className="text-sm text-muted">7-day growth vs preceding 7 days: <span className="font-mono text-foreground">{growth === null ? "Unavailable" : `${growth > 0 ? "+" : ""}${growth.toFixed(1)}%`}</span>. Totals, growth and the 7-day average require every calendar day in their periods.</p>
    <p className="text-sm text-muted">Coverage: {covered} / {range} completed UTC days ({plot.days[0].date} – {endDate}). {range - covered} missing. {latest && latest.date < endDate ? `Latest observation is behind the expected ${endDate} UTC day.` : ""} Missing data is never treated as zero.</p>

    {covered ? <>
      <div ref={container} className="w-full min-w-0">
        <svg viewBox={`0 0 ${width} 276`} className="block h-[276px] w-full" role="img" aria-labelledby={titleId} aria-describedby={descriptionId} tabIndex={0}
          onPointerMove={e => moveFocus(e.clientX, e.currentTarget)} onPointerDown={e => moveFocus(e.clientX, e.currentTarget)}
          onKeyDown={e => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
            e.preventDefault();
            const index = e.key === "Home" ? 0 : e.key === "End" ? range - 1 : Math.max(0, Math.min(range - 1, focusedIndex + (e.key === "ArrowLeft" ? -1 : 1)));
            setSelected(plot.days[index].date);
          }}>
          <title>All-provider daily raw token totals stacked by model; use arrow keys or the date selector to inspect</title>
          {[0, 0.25, 0.5, 0.75, 1].map(f => <g key={f}><line x1={left} x2={right} y1={y(maximum * f)} y2={y(maximum * f)} stroke="var(--line)" /><text x={left - 7} y={y(maximum * f) + 4} textAnchor="end" fontSize={12} fill="var(--muted)">{compact(maximum * f)}</text></g>)}
          {plot.days.map((day, i) => {
            let cumulative = 0;
            if (!day.observation) return <line key={day.date} data-missing-date={day.date} x1={x(i)} x2={x(i)} y1={bottom - 5} y2={bottom} stroke="var(--amber)" strokeWidth={Math.max(1, Math.min(slot * 0.7, 4))}><title>{`${day.date}: missing, not zero`}</title></line>;
            return <g key={day.date} data-observed-date={day.date}>{day.segments.map((segment, index) => {
              if (segment.tokens === null) return null;
              const value = Number(segment.tokens);
              cumulative += value;
              return <rect key={segment.id} x={x(i) - slot * 0.4} y={y(cumulative)} width={slot * 0.8} height={value / maximum * (bottom - top)} fill={COLORS[index]}><title>{`${day.date} · ${plot.series[index].label}: ${exact(segment.tokens)} tokens`}</title></rect>;
            })}</g>;
          })}
          {plot.days.map((day, i) => {
            const prior = plot.days[i - 1];
            return prior?.average !== null && prior?.average !== undefined && day.average !== null ? <line key={day.date} x1={x(i - 1)} x2={x(i)} y1={y(prior.average)} y2={y(day.average)} stroke="var(--foreground)" strokeWidth={2} strokeDasharray="5 3" /> : null;
          })}
          <line x1={x(focusedIndex)} x2={x(focusedIndex)} y1={top} y2={bottom} stroke="var(--foreground)" opacity={0.5} />
          {[0, Math.floor((range - 1) / 2), range - 1].map((i, tick) => <text key={i} x={tick === 0 ? left : tick === 2 ? right : x(i)} y={bottom + 23} textAnchor={tick === 0 ? "start" : tick === 2 ? "end" : "middle"} fontSize={12} fill="var(--muted)">{shortDate(plot.days[i].date)}</text>)}
        </svg>
      </div>
      <ul className="grid gap-x-5 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3" aria-label="Token chart legend">
        {plot.series.map((series, i) => <li key={series.id} className="flex min-w-0 items-start gap-2"><span className="mt-1 h-3 w-3 shrink-0" style={{ background: COLORS[i] }} /><span className="break-all">{series.label}</span></li>)}
        <li>Dashed line: 7-day moving average</li><li>Amber baseline mark: missing day</li>
      </ul>
      <label className="block text-sm text-muted">Inspect UTC day (or tap the chart; use arrow keys when focused)
        <select className="mt-2 block min-h-11 w-full border border-line bg-background p-2 text-base text-foreground" value={focused.date} onChange={e => setSelected(e.target.value)}>
          {plot.days.map(day => <option key={day.date} value={day.date}>{day.date}{day.observation ? "" : " · missing"}</option>)}
        </select>
      </label>
      <div className="space-y-2 border-t border-line pt-3" aria-live="polite" aria-atomic="true">
        <p className="text-base">{focused.date} UTC · <strong className="font-mono">{exact(focused.observation?.total ?? null)}</strong> raw tokens</p>
        {focused.observation ? <>
          <table className="w-full table-fixed text-left text-sm"><caption className="sr-only">Exact raw token counts for {focused.date}; unranked individual model values are unknown</caption><thead><tr><th className="w-1/2">Series</th><th className="text-right">Raw tokens</th></tr></thead><tbody>
            {focused.segments.map((segment, i) => <tr key={segment.id} className="border-t border-line"><td className="break-words pr-2">{plot.series[i].label}</td><td className="break-all text-right font-mono">{segment.tokens === null ? "Not individually ranked; unknown" : exact(segment.tokens)}</td></tr>)}
          </tbody></table>
          <p className="text-sm text-muted">{focused.observation.sourceMeta === null ? `Legacy cache as of ${cache.asOf ?? "unknown"}: source window and per-day metadata were not stored; Other is the exact total minus named models.` : `Day source as of ${focused.observation.sourceMeta.as_of}. Source window ${focused.observation.sourceMeta.start_date} – ${focused.observation.sourceMeta.end_date}, ${focused.observation.sourceMeta.version}.`}</p>
        </> : <p className="text-sm text-amber">No observation for this date. No bar, zero, or interpolated value is inferred.</p>}
      </div>
    </> : <div className="border border-dashed border-line p-6 text-center text-muted">No cached observations in this window. History appears only after a successful dataset refresh.</div>}
    <p className="text-sm leading-6 text-muted">Source: <a className="underline" href="https://openrouter.ai/rankings">OpenRouter (openrouter.ai/rankings)</a>, as of {cache.asOf ?? "not yet retrieved"}. Licensed under <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Counts are raw tokens, not revenue, paid tokens, or GPU utilization. Visitors read the saved cache.</p>
  </section>;
}
