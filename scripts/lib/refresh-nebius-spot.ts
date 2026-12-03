import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { DAY_MS, HOUR_MS, SPOT_API, emptySpotCache, normalizeSpotCache, object, parseSpotQuote, parseSpotSeries, spotTimestamp, uniqueMarkets, type SpotCache } from "../../lib/nebius-spot";

async function pages(url: URL, fetcher: typeof fetch) {
  const rows: unknown[] = [];
  const snapshots: string[] = [];
  const tokens = new Set<string>();
  for (let page = 0; page < 10; page++) {
    // Public pricing endpoints only. No credentials, redirects or automatic retries.
    const res = await fetcher(url, { method: "GET", headers: { Accept: "application/json", "User-Agent": "nbismodel-research" }, redirect: "error", signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error("Spot request failed");
    const text = await res.text();
    if (text.length > 5_000_000) throw new Error("Spot response too large");
    const body = object(JSON.parse(text));
    if (!Array.isArray(body.items) || !body.items.length) throw new Error("Empty spot page");
    snapshots.push(spotTimestamp(body.snapshotTime));
    rows.push(...body.items);
    if (body.nextPageToken === undefined || body.nextPageToken === "") return { rows, snapshotTime: snapshots.sort((a, b) => Date.parse(a) - Date.parse(b))[0] };
    if (typeof body.nextPageToken !== "string" || tokens.has(body.nextPageToken)) throw new Error("Invalid spot pagination");
    tokens.add(body.nextPageToken);
    url.searchParams.set("pageToken", body.nextPageToken);
  }
  throw new Error("Spot page limit exceeded");
}

export async function refreshSpot({ file = "data/pricing/nebius-spot.json", now = new Date(), fetcher = fetch }: { file?: string; now?: Date; fetcher?: typeof fetch } = {}) {
  let existing = emptySpotCache();
  try { existing = normalizeSpotCache(JSON.parse(await readFile(file, "utf8"))); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("Invalid existing spot cache; preserving file"); }
  if (existing.retrievedAt?.slice(0, 10) === now.toISOString().slice(0, 10)) return "skipped-cached-today";
  const endTime = new Date(Math.floor(+now / HOUR_MS) * HOUR_MS).toISOString();
  // An exact 30-day start falls outside the API lookback during the current hour.
  // Leave that first bucket missing rather than request an out-of-range timestamp.
  const startTime = new Date(Date.parse(endTime) - 719 * HOUR_MS).toISOString();
  const currentUrl = new URL(SPOT_API);
  currentUrl.searchParams.set("pageSize", "100");
  const historyUrl = new URL(SPOT_API + "/list-series");
  for (const [key, value] of Object.entries({ "filters.startTime": startTime, "filters.endTime": endTime, "aggregation.granularity": "GRANULARITY_HOUR_1", "aggregation.method": "METHOD_AVG_PRICE", pageSize: "100" })) historyUrl.searchParams.set(key, value);
  const current = await pages(currentUrl, fetcher);
  const history = await pages(historyUrl, fetcher);
  const quotes = uniqueMarkets(current.rows.map(r => parseSpotQuote(r)));
  const series = uniqueMarkets(history.rows.map(r => parseSpotSeries(r, startTime, endTime)));
  if (!series.some(s => s.points.length)) throw new Error("No spot history points");
  for (const quote of quotes) {
    const historical = series.find(s => s.skuId === quote.skuId);
    if (historical && (historical.platform !== quote.platform || historical.region !== quote.region)) throw new Error("Inconsistent spot identity");
  }
  const retrievedAt = now.toISOString();
  const dailySnapshots = existing.dailySnapshots.filter(d => d.retrievedAt.slice(0, 10) !== retrievedAt.slice(0, 10) && Date.parse(d.retrievedAt) >= +now - 365 * DAY_MS);
  dailySnapshots.push({ retrievedAt, snapshotTime: current.snapshotTime, quotes });
  const doc: SpotCache = {
    schemaVersion: 1, sourceUrl: SPOT_API, retrievedAt, currentSnapshotTime: current.snapshotTime, current: quotes,
    history: { startTime, endTime, snapshotTime: history.snapshotTime, granularity: "GRANULARITY_HOUR_1", method: "METHOD_AVG_PRICE", series },
    dailySnapshots: dailySnapshots.slice(-365),
  };
  normalizeSpotCache(doc);
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = file + "." + randomUUID() + ".tmp";
  try {
    // Compact generated data keeps hourly series out of a very large pretty-printed diff.
    await writeFile(temporary, JSON.stringify(doc) + "\n", { flag: "wx" });
    await rename(temporary, file);
  } finally { await rm(temporary, { force: true }); }
  return "updated";
}
