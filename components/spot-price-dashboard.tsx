"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { HOUR_MS, SPOT_DOCS, marketLabel, spotWindow, type SpotCache, type SpotMarket } from "@/lib/nebius-spot";
import { priceScale } from "@/lib/pricing-display";

const utc = (value: string) => value.slice(0, 16).replace("T", " ") + " UTC";
const dollars = (value: string | null | undefined) => value == null ? "Unavailable" : "$" + value;
const family = (market: SpotMarket) => market.productTitle.replace(/^Preemptible /, "").replace(/^NVIDIA®? /, "").replace(/ NVLink$/, "");
const COLORS = ["var(--cyan)", "var(--amber)"];
const GPU_ORDER = ["B300", "B200", "H200", "H100", "RTX PRO 6000"];
const tick = (time: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(time));

export function SpotPriceDashboard({ data, initialNow, showQuotes = false }: { data: SpotCache; initialNow: number; showQuotes?: boolean }) {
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
  const families = [...new Set(data.history.series.map(family))].sort((a, b) => {
    const ai = GPU_ORDER.indexOf(a), bi = GPU_ORDER.indexOf(b);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.localeCompare(b);
  });
  // A saved history window ends at its own last completed hour, not at the reader's clock.
  const end = data.history.endTime ? Date.parse(data.history.endTime) : initialNow;
  const plotted = useMemo(() => [primary, secondary].filter(s => s !== undefined).map(s => ({ ...s, window: spotWindow(s, range, end) })), [primary, secondary, range, end]);
  const calendar = plotted[0]?.window ?? [];
  const latest = calendar.findLastIndex(p => p.value !== null);
  const selectedIndex = inspection ? calendar.findIndex(p => p.timestamp === inspection) : -1;
  const index = selectedIndex >= 0 ? selectedIndex : Math.max(0, latest);
  const focused = calendar[index];
  const canPlot = plotted.some(s => s.window.filter(p => p.value !== null).length >= 3);
  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [canPlot]);
  const scale = priceScale(plotted.flatMap(s => s.window.flatMap(p => p.value === null ? [] : [Number(p.value)])));
  const axis = new Intl.NumberFormat("en-US", { maximumFractionDigits: scale.digits });
  const left = 45, right = width - 10, top = 12, bottom = 223;
  const x = (i: number) => left + i / Math.max(1, calendar.length - 1) * (right - left);
  const y = (v: string | number) => bottom - Number(v) / scale.maximum * (bottom - top);
  const stale = [data.retrievedAt, data.currentSnapshotTime, data.history.snapshotTime].some(time => time !== null && now - Date.parse(time) > 26 * HOUR_MS);
  const inspectPointer = (clientX: number, svg: SVGSVGElement) => {
    const bounds = svg.getBoundingClientRect();
    const point = Math.max(0, Math.min(calendar.length - 1, Math.round(((clientX - bounds.left) * width / bounds.width - left) / (right - left) * (calendar.length - 1))));
    setInspection(calendar[point].timestamp);
  };
  const chooseMarket = (id: string) => { setSelected(id); setComparison(""); setInspection(null); };

  return <section className="min-w-0 space-y-4 border border-line bg-panel p-4" aria-labelledby={titleId}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id={titleId} className="text-2xl">GPU spot prices</h2><p id={descriptionId} className="mt-1 text-sm text-muted">USD / GPU-hour · hourly averages</p></div>
      <div className="flex gap-1" role="group" aria-label="Spot price time window">{[1, 7, 30].map(days => <button type="button" key={days} aria-pressed={days === range} className={`min-h-11 border border-line px-3 text-sm ${days === range ? "bg-good text-background" : "bg-background"}`} onClick={() => { setRange(days); setInspection(null); }}>{days} {days === 1 ? "day" : "days"}</button>)}</div>
    </div>
    {primary ? <>
      <div className="flex max-w-full gap-1 overflow-x-auto pb-1" role="group" aria-label="GPU platform">
        {families.map(name => <button type="button" key={name} aria-pressed={family(primary) === name} className={`min-h-11 shrink-0 border px-3 text-sm ${family(primary) === name ? "border-cyan text-cyan" : "border-line text-muted"}`} onClick={() => {
          const candidates = data.history.series.filter(s => family(s) === name);
          chooseMarket((candidates.find(s => s.region === primary.region) ?? candidates[0]).skuId);
        }}>{name}</button>)}
      </div>
      <div className="flex items-end gap-3">
        <label className="block min-w-0 flex-1 text-sm text-muted">Region<select className="mt-1 block min-h-11 w-full min-w-0 border border-line bg-background p-2 text-base text-foreground" value={primary.skuId} onChange={e => chooseMarket(e.target.value)}>{data.history.series.filter(s => family(s) === family(primary)).map(s => <option key={s.skuId} value={s.skuId}>{s.region}</option>)}</select></label>
        {!secondary && data.history.series.length > 1 && <button type="button" className="min-h-11 shrink-0 px-2 text-sm text-cyan underline" onClick={() => setComparison((data.history.series.find(s => family(s) === family(primary) && s.skuId !== primary.skuId) ?? data.history.series.find(s => s.skuId !== primary.skuId))!.skuId)}>Compare</button>}
      </div>
      {secondary && <div className="flex items-end gap-2"><label className="min-w-0 flex-1 text-sm text-muted">Compare with<select className="mt-1 block min-h-11 w-full min-w-0 border border-line bg-background p-2 text-base text-foreground" value={secondary.skuId} onChange={e => setComparison(e.target.value)}>{data.history.series.filter(s => s.skuId !== primary.skuId).map(s => <option key={s.skuId} value={s.skuId}>{marketLabel(s)}</option>)}</select></label><button type="button" aria-label="Remove comparison" className="min-h-11 px-3 text-muted" onClick={() => setComparison("")}>×</button></div>}
      <div className="flex flex-wrap gap-x-8 gap-y-3">{plotted.map((s, i) => {
        const quote = data.current.find(q => q.skuId === s.skuId);
        return <div key={s.skuId} className="min-w-0"><p className="text-sm" style={{ color: COLORS[i] }}>{marketLabel(s)}</p><p className="mt-1 font-mono text-2xl">{dollars(quote?.value)}<span className="ml-2 font-sans text-sm text-muted">saved quote</span></p></div>;
      })}</div>
      {canPlot ? <>
        <div ref={container} className="min-w-0">
          <svg viewBox={`0 0 ${width} 255`} className="block h-[255px] w-full" role="img" aria-label="Regional spot price hourly averages" aria-describedby={descriptionId} tabIndex={0}
            onPointerMove={e => inspectPointer(e.clientX, e.currentTarget)} onPointerDown={e => inspectPointer(e.clientX, e.currentTarget)}
            onKeyDown={e => {
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
              e.preventDefault();
              const next = e.key === "Home" ? 0 : e.key === "End" ? calendar.length - 1 : Math.max(0, Math.min(calendar.length - 1, index + (e.key === "ArrowLeft" ? -1 : 1)));
              setInspection(calendar[next].timestamp);
            }}>
            <title>Hourly average spot prices; tap or use arrow keys to inspect. Missing hours remain gaps.</title>
            <defs><linearGradient id={`${titleId}-area`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--cyan)" stopOpacity={0.16}/><stop offset="100%" stopColor="var(--cyan)" stopOpacity={0}/></linearGradient></defs>
            {scale.ticks.map(value => <g key={value}><line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="var(--line)" strokeWidth={0.7}/><text x={left - 6} y={y(value) + 4} textAnchor="end" fontSize={12} fill="var(--muted)">${axis.format(value)}</text></g>)}
            {plotted.map((s, color) => {
              const runs: { value: string; i: number }[][] = [];
              let run: { value: string; i: number }[] = [];
              s.window.forEach((p, i) => { if (p.value === null) { if (run.length) runs.push(run); run = []; } else run.push({ value: p.value, i }); });
              if (run.length) runs.push(run);
              return <g key={s.skuId} data-spot-series={s.skuId}>{runs.map((points, n) => {
                const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.i).toFixed(2)},${y(p.value).toFixed(2)}`).join(" ");
                return <g key={n}>{color === 0 && <path d={`${d} L${x(points.at(-1)!.i)},${bottom} L${x(points[0].i)},${bottom} Z`} fill={`url(#${titleId}-area)`}/>}<path data-price-line="true" d={d} fill="none" stroke={COLORS[color]} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>{points.length === 1 && <circle cx={x(points[0].i)} cy={y(points[0].value)} r={3} fill={COLORS[color]}/>}</g>;
              })}{s.window[index]?.value !== null && s.window[index]?.value !== undefined && <circle cx={x(index)} cy={y(s.window[index].value!)} r={4} fill={COLORS[color]}/>}</g>;
            })}
            <line x1={x(index)} x2={x(index)} y1={top} y2={bottom} stroke="var(--foreground)" strokeDasharray="3 4" opacity={0.4}/>
            {[0, Math.floor((calendar.length - 1) / 2), calendar.length - 1].map((i, n) => <text key={i} x={n === 0 ? left : n === 2 ? right : x(i)} y={bottom + 23} textAnchor={n === 0 ? "start" : n === 2 ? "end" : "middle"} fontSize={12} fill="var(--muted)">{range === 1 ? calendar[i].timestamp.slice(11, 16) : tick(calendar[i].timestamp)}</text>)}
          </svg>
        </div>
        <label className="block text-sm text-muted">Inspect history hour<input type="range" min={0} max={calendar.length - 1} value={index} aria-valuetext={focused ? utc(focused.timestamp) : "Unavailable"} onChange={e => setInspection(calendar[Number(e.target.value)].timestamp)} className="mt-1 block h-8 w-full accent-cyan"/></label>
      </> : <p className="text-sm text-muted">Not enough hourly observations to draw a trend.</p>}
      <div className="border-t border-line pt-3 text-sm" aria-live="polite" aria-atomic="true">
        <p className="mb-1 text-muted">Hourly average · {focused ? utc(focused.timestamp) : "Unavailable"}</p>
        {plotted.map((s, i) => <p key={s.skuId} className="flex flex-wrap justify-between gap-x-3 gap-y-1"><span style={{ color: COLORS[i] }}>{s.region}{secondary ? ` · ${family(s)}` : ""}</span><strong className="font-mono">{dollars(s.window[index]?.value)}{s.window[index]?.value === null ? " · missing" : ""}</strong></p>)}
      </div>
    </> : <p className="text-sm text-muted">No spot history has been cached yet.</p>}
    <div className="space-y-2 border-t border-line pt-3 text-sm text-muted">
      <p>History through {data.history.endTime ? utc(data.history.endTime) : "unavailable"} · saved daily.</p>
      {stale && <p className="text-amber">The cache or a source snapshot is over 26 hours old.</p>}
      <details><summary>Source and coverage</summary><div className="mt-2 space-y-2 leading-6">
        <p>Source: <a className="text-cyan underline" href={SPOT_DOCS}>Nebius public spot-price API</a>. These are saved observations, not a live price feed. Cached {data.retrievedAt ? utc(data.retrievedAt) : "not yet retrieved"}; history snapshot {data.history.snapshotTime ? utc(data.history.snapshotTime) : "unavailable"}.</p>
        <p>Each point is the source&apos;s hourly mean of quoted prices, not weighted by time. Its timestamp marks the end of the hour. Current quotes differ from these hourly averages; neither is an advertised minimum or a guarantee of capacity or customer charges.</p>
        {plotted.map(s => { const count = s.window.filter(p => p.value !== null).length; return <p key={s.skuId}>{marketLabel(s)}: {count} / {calendar.length} completed hours; {calendar.length - count} missing. Missing prices are not zero.</p>; })}
      </div></details>
    </div>
    {showQuotes && <details className="border-t border-line pt-3"><summary className="text-sm">All regional spot quotes ({data.current.length})</summary><p className="my-3 text-sm leading-6 text-muted">Saved quotes in USD per GPU-hour, before applicable taxes. API snapshot {data.currentSnapshotTime ? utc(data.currentSnapshotTime) : "unavailable"}.</p>{data.current.length ? <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead><tr>{["GPU", "Region", "USD / GPU-hour", "Effective since (UTC)"].map(label => <th className="px-3" key={label}>{label}</th>)}</tr></thead><tbody>{data.current.map(q => <tr key={q.skuId} className="border-t border-line"><td className="px-3">{family(q)}</td><td className="px-3">{q.region}</td><td className="px-3 font-mono">{dollars(q.value)}</td><td className="px-3">{utc(q.effectiveTime)}</td></tr>)}</tbody></table></div> : <p className="text-sm text-muted">No cached regional spot quotes.</p>}</details>}
  </section>;
}
