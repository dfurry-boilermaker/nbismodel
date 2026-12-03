import type { HistorySeries } from "../components/pricing-charts";

// A price trend needs multiple dated observations and an actual recorded change.
export function changedPriceSeries(series: HistorySeries[]) {
  return series.filter(s => {
    const days = new Map<string, number>();
    for (const p of s.points) if (p.value !== null && Number.isFinite(p.value) && p.value >= 0) days.set(p.date.slice(0, 10), p.value);
    return days.size >= 3 && new Set(days.values()).size > 1;
  });
}

export function priceScale(values: number[]) {
  const peak = Math.max(0, ...values.filter(v => Number.isFinite(v) && v >= 0));
  const magnitude = 10 ** Math.floor(Math.log10((peak || 1) / 4));
  const multiplier = [1, 2, 2.5, 5, 10].find(n => n * magnitude >= (peak || 1) / 4)!;
  const step = multiplier * magnitude;
  const maximum = Math.ceil((peak || 1) * 1.02 / step) * step;
  const digits = Math.max(0, -Math.floor(Math.log10(magnitude)) + (multiplier === 2.5 ? 1 : 0));
  return { maximum, ticks: Array.from({ length: Math.round(maximum / step) + 1 }, (_, i) => i * step), digits };
}
