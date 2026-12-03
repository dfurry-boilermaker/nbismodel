export const SPOT_API = "https://api.nebius.cloud/billing/v1alpha1/spot-price";
export const SPOT_DOCS = "https://docs.nebius.com/signup-billing/spot-prices";
export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;
export type SpotMarket = { skuId: string; productTitle: string; region: string; platform: string; currency: "usd"; unitTitle: "GPU hour" };
export type SpotQuote = SpotMarket & { value: string; effectiveTime: string };
export type SpotSeries = SpotMarket & { points: { timestamp: string; value: string }[] };
export type SpotDailySnapshot = { retrievedAt: string; snapshotTime: string; quotes: SpotQuote[] };
export type SpotCache = {
  schemaVersion: 1;
  sourceUrl: typeof SPOT_API;
  retrievedAt: string | null;
  currentSnapshotTime: string | null;
  current: SpotQuote[];
  history: {
    startTime: string | null; endTime: string | null; snapshotTime: string | null;
    granularity: "GRANULARITY_HOUR_1"; method: "METHOD_AVG_PRICE"; series: SpotSeries[];
  };
  dailySnapshots: SpotDailySnapshot[];
};
export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid spot object");
  return value as Record<string, unknown>;
}
export function spotTimestamp(value: unknown): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T.*Z$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value.slice(0, 10)) throw new Error("Invalid spot timestamp");
  return value;
}
export function spotValue(value: unknown): string {
  if (typeof value !== "string" || !/^\d{1,12}(?:\.\d{1,18})?$/.test(value) || !Number.isFinite(Number(value))) throw new Error("Invalid spot price");
  return value;
}
function field(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.length > 300) throw new Error("Invalid spot market identity");
  return value;
}
function market(row: Record<string, unknown>, api: boolean): SpotMarket {
  if (row.currency !== "usd" || row.unitTitle !== "GPU hour") throw new Error("Unsupported spot currency or unit");
  return { skuId: field(row.skuId), productTitle: field(row.productTitle), region: field(row.region), platform: field(api ? object(row.computeInstance).platform : row.platform), currency: "usd", unitTitle: "GPU hour" };
}
export function parseSpotQuote(value: unknown, api = true): SpotQuote {
  const row = object(value);
  const price = api ? object(row.price) : row;
  return { ...market({ ...row, currency: price.currency, unitTitle: price.unitTitle }, api), value: spotValue(price.value), effectiveTime: spotTimestamp(row.effectiveTime) };
}
export function parseSpotSeries(value: unknown, startTime: string, endTime: string, api = true): SpotSeries {
  const row = object(value);
  if (!Array.isArray(row.points) || row.points.length > 720) throw new Error("Invalid spot points");
  const seen = new Set<number>();
  const points = row.points.map(value => {
    const point = object(value);
    const timestamp = spotTimestamp(point.timestamp);
    const time = Date.parse(timestamp);
    // Source timestamps identify the END of each completed hourly bucket.
    if (time % HOUR_MS !== 0 || time <= Date.parse(startTime) || time > Date.parse(endTime) || seen.has(time)) throw new Error("Invalid spot bucket");
    seen.add(time);
    return { timestamp: new Date(time).toISOString(), value: spotValue(point.value) };
  }).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return { ...market(row, api), points };
}
export function uniqueMarkets<T extends SpotMarket>(rows: T[]): T[] {
  if (new Set(rows.map(r => r.skuId)).size !== rows.length) throw new Error("Duplicate spot SKU");
  return rows.sort((a, b) => a.productTitle.localeCompare(b.productTitle) || a.region.localeCompare(b.region) || a.skuId.localeCompare(b.skuId));
}
export const emptySpotCache = (): SpotCache => ({
  schemaVersion: 1, sourceUrl: SPOT_API, retrievedAt: null, currentSnapshotTime: null, current: [],
  history: { startTime: null, endTime: null, snapshotTime: null, granularity: "GRANULARITY_HOUR_1", method: "METHOD_AVG_PRICE", series: [] }, dailySnapshots: [],
});
export function normalizeSpotCache(value: unknown): SpotCache {
  const row = object(value);
  if (row.schemaVersion !== 1 || row.sourceUrl !== SPOT_API || !Array.isArray(row.current) || !Array.isArray(row.dailySnapshots)) throw new Error("Unsupported spot cache");
  const history = object(row.history);
  if (history.granularity !== "GRANULARITY_HOUR_1" || history.method !== "METHOD_AVG_PRICE" || !Array.isArray(history.series)) throw new Error("Unsupported spot aggregation");
  if (row.retrievedAt === null) {
    if (row.current.length || row.dailySnapshots.length || history.series.length) throw new Error("Undated spot observations");
    return emptySpotCache();
  }
  const retrievedAt = spotTimestamp(row.retrievedAt);
  const startTime = spotTimestamp(history.startTime), endTime = spotTimestamp(history.endTime);
  if (Date.parse(startTime) >= Date.parse(endTime) || Date.parse(endTime) - Date.parse(startTime) > 30 * DAY_MS) throw new Error("Invalid spot window");
  const dates = new Set<string>();
  const dailySnapshots = row.dailySnapshots.map(value => {
    const day = object(value);
    const retrievedAt = spotTimestamp(day.retrievedAt);
    if (!Array.isArray(day.quotes) || dates.has(retrievedAt.slice(0, 10))) throw new Error("Invalid daily spot snapshot");
    dates.add(retrievedAt.slice(0, 10));
    return { retrievedAt, snapshotTime: spotTimestamp(day.snapshotTime), quotes: uniqueMarkets(day.quotes.map(r => parseSpotQuote(r, false))) };
  }).sort((a, b) => a.retrievedAt.localeCompare(b.retrievedAt));
  return {
    schemaVersion: 1, sourceUrl: SPOT_API, retrievedAt, currentSnapshotTime: spotTimestamp(row.currentSnapshotTime),
    current: uniqueMarkets(row.current.map(r => parseSpotQuote(r, false))), dailySnapshots,
    history: { startTime, endTime, snapshotTime: spotTimestamp(history.snapshotTime), granularity: "GRANULARITY_HOUR_1", method: "METHOD_AVG_PRICE", series: uniqueMarkets(history.series.map(r => parseSpotSeries(r, startTime, endTime, false))) },
  };
}
export const marketLabel = (market: SpotMarket) => market.productTitle.replace(/^Preemptible /, "").replaceAll("NVIDIA® ", "") + " · " + market.region;
export function spotWindow(series: SpotSeries, days: number, now: number) {
  const end = Math.floor(now / HOUR_MS) * HOUR_MS;
  const byTime = new Map(series.points.map(p => [Date.parse(p.timestamp), p]));
  return Array.from({ length: days * 24 }, (_, i) => {
    const time = end - (days * 24 - 1 - i) * HOUR_MS;
    return { timestamp: new Date(time).toISOString(), value: byTime.get(time)?.value ?? null };
  });
}
export function dailySpotSeries(data: SpotCache) {
  const snapshots = data.dailySnapshots;
  if (!snapshots.length) return [];
  const last = Date.parse(snapshots.at(-1)!.retrievedAt.slice(0, 10) + "T00:00:00Z");
  const first = Date.parse(snapshots[0].retrievedAt.slice(0, 10) + "T00:00:00Z");
  const count = Math.min(365, Math.floor((last - first) / DAY_MS) + 1);
  const dates = Array.from({ length: count }, (_, i) => new Date(last - (count - i - 1) * DAY_MS).toISOString().slice(0, 10));
  const byDate = new Map(snapshots.map(s => [s.retrievedAt.slice(0, 10), new Map(s.quotes.map(q => [q.skuId, q.value]))]));
  const markets = new Map(snapshots.flatMap(s => s.quotes.map(q => [q.skuId, q] as const)));
  return [...markets].map(([id, market]) => ({ id, label: marketLabel(market), points: dates.map(date => { const value = byDate.get(date)?.get(id); return { date, value: value === undefined ? null : Number(value) }; }) }));
}
