import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { changedPriceSeries, priceScale } from "../lib/pricing-display";
import { emptySpotCache, type SpotCache, type SpotSeries } from "../lib/nebius-spot";
import { SpotPriceDashboard } from "../components/spot-price-dashboard";
import { SpotCharts, UsageCharts } from "../components/pricing-dashboard";

const now = Date.parse("2026-12-03T20:00:00Z");
const end = "2026-12-03T15:00:00Z";
const base = { skuId: "test-b300", productTitle: "Preemptible NVIDIA® B300 NVLink", platform: "gpu-b300-sxm", region: "uk-south1", currency: "usd" as const, unitTitle: "GPU hour" as const };
const observed = (values: (number | null)[]) => ({ id: "test", label: "Test price", points: values.map((value, i) => ({ date: `2026-12-0${i + 1}`, value })) });
function data(points: SpotSeries["points"]): SpotCache {
  return { ...emptySpotCache(), retrievedAt: end, currentSnapshotTime: end, current: [{ ...base, value: "0.99", effectiveTime: end }], history: { startTime: "2026-11-03T16:00:00Z", endTime: end, snapshotTime: end, granularity: "GRANULARITY_HOUR_1", method: "METHOD_AVG_PRICE", series: [{ ...base, points }, { ...base, skuId: "test-us", region: "us-north1", points }] } };
}
const points = [
  { timestamp: "2026-12-03T12:00:00Z", value: "1" },
  { timestamp: "2026-12-03T13:00:00Z", value: "0" },
  { timestamp: "2026-12-03T15:00:00Z", value: "2" },
];

test("catalog charts omit single, sparse, flat and invalid-value histories", () => {
  for (const values of [[1], [1, 2], [1, 1, 1], [null, 1, null], [1, NaN, 2], [1, Infinity, 2], [-1, 1, 2]]) assert.equal(changedPriceSeries([observed(values)]).length, 0);
  assert.equal(changedPriceSeries([observed([1, null, 2, 3])]).length, 1);
  assert.equal(changedPriceSeries([observed([0, 0, 1])]).length, 1);
  const sameDay = observed([1, 2, 3]); sameDay.points.forEach(p => { p.date = "2026-12-03T15:00:00Z"; });
  assert.equal(changedPriceSeries([sameDay]).length, 0);
});

test("GPU axes use readable intervals and contain every observed price", () => {
  assert.deepEqual(priceScale([15.15]).ticks, [0, 5, 10, 15, 20]);
  for (const prices of [[0], [0.79, 0.99], [1.2, 2.031], [14.1, 15.15], [0.001], [NaN, -1]]) {
    const scale = priceScale(prices);
    assert.ok(Number.isFinite(scale.maximum) && scale.maximum > 0);
    assert.equal(scale.ticks[0], 0);
    assert.ok(scale.ticks.length <= 6);
    for (const price of prices.filter(p => Number.isFinite(p) && p >= 0)) assert.ok(price <= scale.maximum);
  }
});

test("pricing wrappers remove model availability and the daily single-point quote chart", () => {
  const usage = renderToStaticMarkup(createElement(UsageCharts));
  assert.match(usage, /Daily raw tokens processed/);
  assert.doesNotMatch(usage, /Model availability/);
  const spot = renderToStaticMarkup(createElement(SpotCharts));
  assert.match(spot, /GPU spot prices/);
  assert.doesNotMatch(spot, /Daily cached spot quotes/);
});

test("GPU controls start with one region selector and optional comparison", () => {
  const markup = renderToStaticMarkup(createElement(SpotPriceDashboard, { data: data(points), initialNow: now }));
  assert.match(markup, /GPU platform/);
  assert.match(markup, />Compare<\/button>/);
  assert.equal((markup.match(/<select/g) ?? []).length, 1);
  assert.match(markup, /type="range"/);
  assert.doesNotMatch(markup, /All regional spot quotes/);
  assert.match(markup, /Source and coverage/);
});

test("hourly paths break at missing hours while observed zero remains on the plot", () => {
  const markup = renderToStaticMarkup(createElement(SpotPriceDashboard, { data: data(points), initialNow: now }));
  assert.equal((markup.match(/data-price-line="true"/g) ?? []).length, 2);
  assert.match(markup, /0\.99/);
  assert.match(markup, /165 missing/);
});

test("saved windows end at the cached hour rather than inventing later observations", () => {
  const markup = renderToStaticMarkup(createElement(SpotPriceDashboard, { data: data(points), initialNow: now }));
  assert.match(markup, /Hourly average[^<]*·[^<]*2026-12-03 15:00 UTC/);
  assert.match(markup, /History through[^<]*2026-12-03 15:00 UTC/);
  assert.doesNotMatch(markup, /2026-12-03 20:00 UTC/);
});

test("too few hourly observations do not produce another dot-only chart", () => {
  const markup = renderToStaticMarkup(createElement(SpotPriceDashboard, { data: data(points.slice(0, 1)), initialNow: now }));
  assert.doesNotMatch(markup, /<svg/);
  assert.match(markup, /Not enough hourly observations/);
  const detail = renderToStaticMarkup(createElement(SpotPriceDashboard, { data: data(points), initialNow: now, showQuotes: true }));
  assert.match(detail, /All regional spot quotes/);
  assert.match(detail, /<details/);
  assert.doesNotMatch(detail, /<details open/);
});
