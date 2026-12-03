import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SpotPriceDashboard } from "../components/spot-price-dashboard";
import { DAY_MS, HOUR_MS, SPOT_API, dailySpotSeries, emptySpotCache, normalizeSpotCache, parseSpotQuote, parseSpotSeries, spotTimestamp, spotValue, spotWindow, uniqueMarkets, type SpotCache } from "../lib/nebius-spot";
import { refreshSpot } from "../scripts/lib/refresh-nebius-spot";

const now = new Date("2026-12-03T15:20:00Z");
const end = "2026-12-03T15:00:00.000Z";
const start = new Date(Date.parse(end) - 719 * HOUR_MS).toISOString();
const identity = { skuId: "sku-test-b300", productTitle: "Preemptible NVIDIA® B300 NVLink", region: "us-north1", computeInstance: { platform: "gpu-b300-sxm" } };
const apiQuote = (value = "14.1") => ({ ...identity, price: { value, currency: "usd", unitTitle: "GPU hour" }, effectiveTime: "2026-12-03T14:46:00Z" });
const apiSeries = () => ({ ...identity, currency: "usd", unitTitle: "GPU hour", points: [{ timestamp: "2026-12-03T13:00:00Z", value: "1.234567891" }, { timestamp: "2026-12-03T15:00:00Z", value: "2" }] });
const response = (items: unknown[], extra = {}) => ({ items, snapshotTime: "2026-12-03T15:19:00.123456Z", ...extra });
const mockFetch = (fn: (url: URL, init?: RequestInit) => Response | Promise<Response>): typeof fetch => ((url, init) => Promise.resolve(fn(new URL(String(url)), init))) as typeof fetch;
const goodFetch = () => mockFetch(url => Response.json(response(url.pathname.endsWith("list-series") ? [apiSeries()] : [apiQuote()])));
const data = (): SpotCache => ({ ...emptySpotCache(), retrievedAt: now.toISOString(), currentSnapshotTime: now.toISOString(), current: [parseSpotQuote(apiQuote())], history: { startTime: start, endTime: end, snapshotTime: now.toISOString(), granularity: "GRANULARITY_HOUR_1", method: "METHOD_AVG_PRICE", series: [parseSpotSeries(apiSeries(), start, end)] }, dailySnapshots: [{ retrievedAt: now.toISOString(), snapshotTime: now.toISOString(), quotes: [parseSpotQuote(apiQuote())] }] });
async function withFile(fn: (file: string, dir: string) => Promise<void>) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "nbismodel-spot-"));
  try { await fn(path.join(dir, "spot.json"), dir); } finally { await rm(dir, { recursive: true, force: true }); }
}

test("source prices retain decimal precision, zero and quotes above list prices", () => {
  assert.equal(spotValue("1.23456789123456789"), "1.23456789123456789");
  assert.equal(parseSpotQuote(apiQuote("0")).value, "0");
  assert.equal(parseSpotQuote(apiQuote("14.1")).value, "14.1");
  for (const value of [-1, 1, null, "NaN", "-1", "1e2", "Infinity", ""]) assert.throws(() => spotValue(value));
  assert.throws(() => parseSpotQuote({ ...apiQuote(), price: { value: "1", currency: "eur", unitTitle: "GPU hour" } }));
  assert.throws(() => parseSpotQuote({ ...apiQuote(), price: { value: "1", currency: "usd", unitTitle: "VM hour" } }));
});

test("UTC bucket-end semantics reject partial, duplicate and out-of-window hours", () => {
  const parsed = parseSpotSeries(apiSeries(), start, end);
  assert.equal(parsed.points[0].timestamp, "2026-12-03T13:00:00.000Z");
  assert.equal(parsed.points[0].value, "1.234567891");
  for (const timestamp of [start, "2026-12-03T16:00:00Z", "2026-12-03T14:15:00Z", "2026-02-30T14:00:00Z"]) assert.throws(() => parseSpotSeries({ ...apiSeries(), points: [{ timestamp, value: "1" }] }, start, end));
  assert.throws(() => parseSpotSeries({ ...apiSeries(), points: [apiSeries().points[0], apiSeries().points[0]] }, start, end));
  assert.throws(() => spotTimestamp("2026-12-03"));
  assert.throws(() => uniqueMarkets([parsed, parsed]));
});

test("hourly calendar leaves gaps and actual zero prices distinct", () => {
  const series = parseSpotSeries({ ...apiSeries(), points: [{ timestamp: end, value: "0" }] }, start, end);
  const hours = spotWindow(series, 1, +now);
  assert.equal(hours.length, 24);
  assert.equal(hours.at(-1)!.timestamp, end);
  assert.equal(hours.at(-1)!.value, "0");
  assert.equal(hours.at(-2)!.value, null);
  assert.equal(spotWindow(series, 30, +now).length, 720);
  assert.equal(spotWindow(series, 1, +now + HOUR_MS).at(-1)!.value, null);
});

test("cache round-trips source metadata and rejects wrong aggregation, identity and duplicate dates", () => {
  assert.deepEqual(normalizeSpotCache(JSON.parse(JSON.stringify(data()))), data());
  assert.throws(() => normalizeSpotCache({ ...data(), schemaVersion: 2 }));
  assert.throws(() => normalizeSpotCache({ ...data(), history: { ...data().history, method: "METHOD_LAST_PRICE" } }));
  assert.throws(() => normalizeSpotCache({ ...data(), current: [data().current[0], data().current[0]] }));
  assert.throws(() => normalizeSpotCache({ ...data(), dailySnapshots: [data().dailySnapshots[0], data().dailySnapshots[0]] }));
  assert.throws(() => normalizeSpotCache({ ...data(), retrievedAt: null }));
});

test("daily quote history does not backfill averages or connect across missing days", () => {
  const d = data();
  const prior = new Date(+now - 2 * DAY_MS).toISOString();
  d.dailySnapshots.unshift({ retrievedAt: prior, snapshotTime: prior, quotes: [parseSpotQuote(apiQuote("3"))] });
  const series = dailySpotSeries(d)[0];
  assert.deepEqual(series.points.map(p => p.value), [3, null, 14.1]);
  assert.deepEqual(series.points.map(p => p.date), ["2026-12-01", "2026-12-02", "2026-12-03"]);
});

test("rendering distinguishes cached quotes, hourly means, gaps and empty/stale source data", () => {
  const markup = renderToStaticMarkup(createElement(SpotPriceDashboard, { data: data(), initialNow: +now }));
  assert.match(markup, /Latest cached quote/);
  assert.match(markup, /\$14.1/);
  assert.match(markup, /\$2/);
  assert.match(markup, /not weighted by time/);
  assert.match(markup, /166 missing/);
  assert.match(markup, /saved observations, not a live price feed/);
  const empty = renderToStaticMarkup(createElement(SpotPriceDashboard, { data: emptySpotCache(), initialNow: +now }));
  assert.match(empty, /No spot history has been cached/);
  const stale = data(); stale.currentSnapshotTime = new Date(+now - 30 * HOUR_MS).toISOString();
  assert.match(renderToStaticMarkup(createElement(SpotPriceDashboard, { data: stale, initialNow: +now })), /source snapshot is over 26 hours old/);
});

test("one public GET per endpoint, no credentials, explicit hourly means, and idempotent rerun", async () => withFile(async (file, dir) => {
  let calls = 0;
  const fetcher = mockFetch((url, init) => {
    calls++;
    assert.equal(url.origin, "https://api.nebius.cloud");
    assert.equal(url.searchParams.get("pageSize"), "100");
    assert.equal(init?.method, "GET");
    assert.equal(init?.redirect, "error");
    assert.equal(init?.body, undefined);
    assert.equal(Object.keys(init?.headers ?? {}).some(k => k.toLowerCase() === "authorization"), false);
    if (url.pathname.endsWith("list-series")) {
      assert.equal(url.searchParams.get("filters.startTime"), start);
      assert.equal(url.searchParams.get("filters.endTime"), end);
      assert.equal(url.searchParams.get("aggregation.method"), "METHOD_AVG_PRICE");
      assert.equal(url.searchParams.get("aggregation.granularity"), "GRANULARITY_HOUR_1");
      return Response.json(response([apiSeries()]));
    }
    assert.equal(url.origin + url.pathname, SPOT_API);
    return Response.json(response([apiQuote()]));
  });
  assert.equal(await refreshSpot({ file, now, fetcher }), "updated");
  assert.equal(await refreshSpot({ file, now, fetcher }), "skipped-cached-today");
  assert.equal(calls, 2);
  const stored = normalizeSpotCache(JSON.parse(await readFile(file, "utf8")));
  assert.equal(stored.current[0].value, "14.1");
  assert.equal(stored.history.series[0].points[0].value, "1.234567891");
  assert.equal(stored.dailySnapshots.length, 1);
  assert.deepEqual(await readdir(dir), ["spot.json"]);
}));

test("pagination threads tokens per endpoint and retains the earliest source snapshot", async () => withFile(async file => {
  const seen: string[] = [];
  const fetcher = mockFetch(url => {
    seen.push(url.pathname + "?" + (url.searchParams.get("pageToken") ?? ""));
    if (url.pathname.endsWith("list-series")) return Response.json(response([apiSeries()]));
    if (!url.searchParams.has("pageToken")) return Response.json(response([apiQuote()], { nextPageToken: "NEXT", snapshotTime: "2026-12-03T15:18:00Z" }));
    return Response.json(response([{ ...apiQuote(), skuId: "sku-second", region: "uk-south1" }]));
  });
  await refreshSpot({ file, now, fetcher });
  const d = normalizeSpotCache(JSON.parse(await readFile(file, "utf8")));
  assert.equal(d.current.length, 2);
  assert.equal(d.currentSnapshotTime, "2026-12-03T15:18:00Z");
  assert.equal(seen.length, 3);
  assert.equal(seen[1].endsWith("?NEXT"), true);
  assert.equal(seen[2].endsWith("?"), true);
}));

test("failed history, HTTP errors, corrupt JSON, empty data and pagination loops preserve good bytes", async () => withFile(async file => {
  const original = JSON.stringify({ ...data(), retrievedAt: "2026-12-02T15:20:00Z" });
  const failures = [
    mockFetch(() => new Response("unavailable", { status: 503 })),
    mockFetch(() => { throw new DOMException("timeout", "TimeoutError"); }),
    mockFetch(() => new Response("invalid json")),
    mockFetch(() => Response.json(response([]))),
    mockFetch(url => url.pathname.endsWith("list-series") ? new Response("denied", { status: 429 }) : Response.json(response([apiQuote()]))),
    mockFetch(() => Response.json(response([apiQuote()], { nextPageToken: "LOOP" }))),
    mockFetch(url => Response.json(response(url.pathname.endsWith("list-series") ? [{ ...apiSeries(), points: [{ timestamp: end, value: "-1" }] }] : [apiQuote()]))),
  ];
  for (const fetcher of failures) {
    await writeFile(file, original);
    await assert.rejects(refreshSpot({ file, now, fetcher }));
    assert.equal(await readFile(file, "utf8"), original);
  }
}));

test("pagination is bounded and corrupt existing cache fails before any HTTP call", async () => withFile(async file => {
  let calls = 0;
  const fetcher = mockFetch(() => { calls++; return Response.json(response([apiQuote()], { nextPageToken: String(calls) })); });
  await assert.rejects(refreshSpot({ file, now, fetcher }), /page limit/);
  assert.equal(calls, 10);
  await writeFile(file, "bad original");
  await assert.rejects(refreshSpot({ file, now, fetcher }), /Invalid existing/);
  assert.equal(calls, 10);
  assert.equal(await readFile(file, "utf8"), "bad original");
}));

test("a new day preserves actual daily snapshots within 365 days and does not fabricate prior quotes", async () => withFile(async file => {
  const d = data(); d.retrievedAt = "2026-12-02T15:20:00Z";
  const old = new Date(+now - 366 * DAY_MS).toISOString();
  const previous = new Date(+now - DAY_MS).toISOString();
  d.dailySnapshots = [{ retrievedAt: old, snapshotTime: old, quotes: [parseSpotQuote(apiQuote("1"))] }, { retrievedAt: previous, snapshotTime: previous, quotes: [parseSpotQuote(apiQuote("2"))] }];
  await writeFile(file, JSON.stringify(d));
  await refreshSpot({ file, now, fetcher: goodFetch() });
  const stored = normalizeSpotCache(JSON.parse(await readFile(file, "utf8")));
  assert.equal(stored.dailySnapshots.length, 2);
  assert.equal(stored.dailySnapshots[0].quotes[0].value, "2");
  assert.equal(stored.dailySnapshots[1].quotes[0].value, "14.1");
  assert.equal(stored.history.series[0].points.length, 2);
}));
