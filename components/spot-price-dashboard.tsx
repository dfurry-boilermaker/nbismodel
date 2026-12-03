"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { HOUR_MS, SPOT_DOCS, marketLabel, spotWindow, type SpotCache } from "@/lib/nebius-spot";

const utc = (value: string) => value.slice(0, 16).replace("T", " ") + " UTC";
const dollars = (value: string | null | undefined) => value == null ? "Unavailable" : "$" + value;
const tick = (time: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(time));
const COLORS = ["var(--cyan)", "var(--amber)"];

export function SpotPriceDashboard({ data, initialNow }: { data: SpotCache; initialNow: number }) {
  const [now, setNow] = useState(initialNow);
  const [range, setRange] = useState(7);
  const defaultMarket = data.history.series.find(s => /b300/i.test(s.platform) && s.region === "uk-south1") ?? data.history.series[0];
  const [selected, setSelected] = useState(defaultMarket?.skuId ?? "");
  const [comparison, setComparison] = useState("");
  const [inspection, setInspection] = useState<string | null>(null);
  const [width, setWidth] = useState(720);
  const container = useRef<HTMLDivElement>(null);
  const titleId = useId(), descriptionId = useId();
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, []);
  const primary = data.history.series.find(s => s.skuId === selected) ?? defaultMarket;
  const secondary = data.history.series.find(s => s.skuId === comparison && s.skuId !== primary?.skuId);
  const plotted = useMemo(() => [primary, secondary].filter(s => s !== undefined).map(s => ({ ...s, window: spotWindow(s, range, now) })), [primary, secondary, range, now]);
  const calendar = plotted[0]?.window ?? [];
  const index = Math.max(0, inspection ? calendar.findIndex(p => p.timestamp === inspection) : calendar.length - 1);
  const focused = calendar[index];
  const hasObservations = plotted.some(s => s.window.some(p => p.value !== null));
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [hasObservations]);
  const maximum = Math.max(1, ...plotted.flatMap(s => s.window.map(p => Number(p.value ?? 0)))) * 1.08;
  const left = 47, right = width - 12, top = 15, bottom = 240;
  const x = (i: number) => left + i / Math.max(1, calendar.length - 1) * (right - left);
  const y = (v: string | number) => bottom - Number(v) / maximum * (bottom - top);
  const stale = [data.retrievedAt, data.currentSnapshotTime, data.history.snapshotTime].some(time => time !== null && now - Date.parse(time) > 26 * HOUR_MS);
  const inspectPointer = (clientX: number, svg: SVGSVGElement) => {
    const bounds = svg.getBoundingClientRect();
    const point = Math.max(0, Math.min(calendar.length - 1, Math.round(((clientX - bounds.left) * width / bounds.width - left) / (right - left) * (calendar.length - 1))));
    setInspection(calendar[point].timestamp);
  };
  return <section className="min-w-0 space-y-5" aria-labelledby={titleId}>
    <div className="min-w-0 space-y-4 border border-line bg-panel p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-sm text-cyan">Nebius AI Cloud · regional spot prices</p><h2 id={titleId} className="text-2xl">Spot GPU-hour price history</h2><p className="mt-1 text-sm text-muted">USD per GPU-hour · hourly averages · UTC</p></div>
        <div className="flex gap-1" role="group" aria-label="Spot price time window">{[1, 7, 30].map(days => <button type="button" key={days} aria-pressed={days === range} className={`min-h-11 border border-line px-3 text-sm ${days === range ? "bg-good text-background" : "bg-background"}`} onClick={() => { setRange(days); setInspection(null); }}>{days} {days === 1 ? "day" : "days"}</button>)}</div>
      </div>
      <p id={descriptionId} className="text-sm leading-6 text-muted">Compare GPU platforms and regions using Nebius&apos;s public price history. Each point is the source&apos;s hourly mean of quoted prices, not weighted by time. The timestamp marks the end of that hour. Missing hours stay blank.</p>
      <p className={`break-words text-sm ${stale ? "text-amber" : "text-muted"}`}>Cached {data.retrievedAt ? utc(data.retrievedAt) : "not yet retrieved"}; refreshed daily. {stale ? "The cache or a source snapshot is over 26 hours old. " : ""}These are saved observations, not a live price feed.</p>
      {data.history.series.length ? <>
        <div className="grid min-w-0 gap-3 md:grid-cols-2">
          <label className="min-w-0 text-sm text-muted">GPU and region<select className="mt-2 block min-h-11 w-full min-w-0 border border-line bg-background p-2 text-base text-foreground" value={primary?.skuId ?? ""} onChange={e => { setSelected(e.target.value); if (e.target.value === comparison) setComparison(""); setInspection(null); }}>{data.history.series.map(s => <option key={s.skuId} value={s.skuId}>{marketLabel(s)}</option>)}</select></label>
          <label className="min-w-0 text-sm text-muted">Compare with<select className="mt-2 block min-h-11 w-full min-w-0 border border-line bg-background p-2 text-base text-foreground" value={secondary?.skuId ?? ""} onChange={e => setComparison(e.target.value)}><option value="">No comparison</option>{data.history.series.filter(s => s.skuId !== primary?.skuId).map(s => <option key={s.skuId} value={s.skuId}>{marketLabel(s)}</option>)}</select></label>
        </div>
        <div className="grid gap-3 md:grid-cols-2">{plotted.map((s, i) => {
          const quote = data.current.find(q => q.skuId === s.skuId);
          const count = s.window.filter(p => p.value !== null).length;
          return <div key={s.skuId} className="min-w-0 border-t border-line pt-2 text-sm"><p className="break-words" style={{ color: COLORS[i] }}>{marketLabel(s)}</p><p className="mt-1 text-muted">Latest cached quote: <strong className="font-mono text-foreground">{dollars(quote?.value)}</strong> / GPU-hour</p><p className="text-muted">Effective since {quote ? utc(quote.effectiveTime) : "not listed in current cache"}.</p><p className="mt-1 text-muted">History coverage: {count} / {calendar.length} completed hours; {calendar.length - count} missing.</p></div>;
        })}</div>
        {hasObservations ? <div ref={container} className="min-w-0">
          <svg viewBox={`0 0 ${width} 275`} className="block h-[275px] w-full" role="img" aria-label="Regional spot price hourly averages" aria-describedby={descriptionId} tabIndex={0}
            onPointerMove={e => inspectPointer(e.clientX, e.currentTarget)} onPointerDown={e => inspectPointer(e.clientX, e.currentTarget)}
            onKeyDown={e => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
              e.preventDefault();
              const next = e.key === "Home" ? 0 : e.key === "End" ? calendar.length - 1 : Math.max(0, Math.min(calendar.length - 1, index + (e.key === "ArrowLeft" ? -1 : 1)));
              setInspection(calendar[next].timestamp);
            }}>
            <title>Hourly mean spot prices by GPU and region; use arrow keys or inspect an hour below</title>
            {[0, 0.25, 0.5, 0.75, 1].map(f => <g key={f}><line x1={left} x2={right} y1={y(maximum * f)} y2={y(maximum * f)} stroke="var(--line)" /><text x={left - 6} y={y(maximum * f) + 4} textAnchor="end" fontSize={12} fill="var(--muted)">${(maximum * f).toFixed(2)}</text></g>)}
            {plotted.map((s, color) => {
              let connected = false;
              const d = s.window.map((point, i) => {
                if (point.value === null) { connected = false; return ""; }
                const command = `${connected ? "L" : "M"}${x(i).toFixed(2)},${y(point.value).toFixed(2)}`;
                connected = true;
                return command;
              }).join(" ");
              return <g key={s.skuId} data-spot-series={s.skuId}><path d={d} fill="none" stroke={COLORS[color]} strokeWidth={2} />{s.window.map((p, i) => p.value !== null && (i === index || (s.window[i - 1]?.value == null && s.window[i + 1]?.value == null)) ? <circle key={p.timestamp} cx={x(i)} cy={y(p.value)} r={3} fill={COLORS[color]} /> : null)}</g>;
            })}
            <line x1={x(index)} x2={x(index)} y1={top} y2={bottom} stroke="var(--foreground)" opacity={0.5} />
            {[0, Math.floor((calendar.length - 1) / 2), calendar.length - 1].map((i, n) => <text key={i} x={n === 0 ? left : n === 2 ? right : x(i)} y={bottom + 23} textAnchor={n === 0 ? "start" : n === 2 ? "end" : "middle"} fontSize={12} fill="var(--muted)">{range === 1 ? calendar[i].timestamp.slice(11, 16) : tick(calendar[i].timestamp)}</text>)}
          </svg>
        </div> : <p className="border border-dashed border-line p-6 text-sm text-muted">No hourly observations in this window. Missing prices are not zero.</p>}
        <label className="block text-sm text-muted">Inspect hour ending (UTC)<select className="mt-2 block min-h-11 w-full border border-line bg-background p-2 text-base text-foreground" value={focused?.timestamp ?? ""} onChange={e => setInspection(e.target.value)}>{calendar.map(p => <option key={p.timestamp} value={p.timestamp}>{utc(p.timestamp)}</option>)}</select></label>
        <div className="min-w-0 space-y-2 border-t border-line pt-3 text-sm" aria-live="polite" aria-atomic="true">
          <p>Hour ending {focused ? utc(focused.timestamp) : "unavailable"}; values below are hourly means.</p>
          {plotted.map((s, i) => <p className="break-words" key={s.skuId}><span style={{ color: COLORS[i] }}>{marketLabel(s)}</span>: <strong className="font-mono">{dollars(s.window[index]?.value)}</strong> / GPU-hour {s.window[index]?.value === null ? "(missing observation)" : ""}</p>)}
        </div>
      </> : <p className="border border-dashed border-line p-6 text-sm text-muted">No spot history has been cached yet. It appears after the public pricing refresh succeeds.</p>}
      <p className="text-sm leading-6 text-muted">Source: <a className="underline" href={SPOT_DOCS}>Nebius public spot-price API</a>, history snapshot {data.history.snapshotTime ? utc(data.history.snapshotTime) : "unavailable"}. Source hourly history covers at most 30 days; coverage is shown for each selected market. Prices alone do not establish available GPU capacity or actual customer charges.</p>
    </div>
    <div className="space-y-3">
      <h2 className="text-xl">Latest cached regional spot quotes</h2>
      <p className="text-sm leading-6 text-muted">USD per GPU-hour, before applicable taxes. API snapshot {data.currentSnapshotTime ? utc(data.currentSnapshotTime) : "unavailable"}. These quotes can change during use; they differ from both the hourly averages above and the advertised minimum prices below.</p>
      {data.current.length ? <div className="overflow-x-auto border border-line"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr>{["GPU platform", "Region", "USD / GPU-hour", "Effective since (UTC)"].map(label => <th className="px-3" key={label}>{label}</th>)}</tr></thead><tbody>{data.current.map(q => <tr key={q.skuId} className="border-t border-line"><td className="px-3">{q.productTitle.replace(/^Preemptible /, "")}</td><td className="px-3">{q.region}</td><td className="px-3 font-mono">{dollars(q.value)}</td><td className="px-3">{utc(q.effectiveTime)}</td></tr>)}</tbody></table></div> : <p className="text-sm text-muted">No cached regional spot quotes.</p>}
    </div>
  </section>;
}
