import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TokenUsageChart } from "../components/token-usage-chart";
import { HistoryChart } from "../components/pricing-charts";
import { calendarWindow, emptyUsage, normalizeUsage, parseRankings, periodTotal, shiftDate, stackedWindow, sumTokens, tokenString, validDate, weeklyGrowth, type UsageCache, type UsageDay } from "../lib/openrouter-usage";
import { refreshUsage } from "../scripts/lib/refresh-openrouter-usage";

const now = new Date("2026-12-03T10:00:00Z");
const end = "2026-12-02";
const start = "2026-09-04";
const key = "TEST_ONLY_DO_NOT_PUBLISH";
const payload = (date = end, tokens = "100") => ({ meta: { as_of: now.toISOString(), start_date: start, end_date: end, version: "v1" }, data: [{ date, model_permaslug: "test/model", total_tokens: tokens }] });
const observation = (date: string, total = "100"): UsageDay => ({ date, total, models: [{ id: "test/model", tokens: total }], other: "0", sourceMeta: null });
const cache = (days: UsageDay[]): UsageCache => ({ ...emptyUsage(), asOf: now.toISOString(), days });
const complete = (n: number, tokens = "100") => cache(Array.from({ length: n }, (_, i) => observation(shiftDate(end, i - n + 1), tokens)));
const mockFetch = (fn: (url: URL, init?: RequestInit) => Response | Promise<Response>): typeof fetch => ((url, init) => Promise.resolve(fn(new URL(String(url)), init))) as typeof fetch;
async function withFile(fn: (file: string, dir: string) => Promise<void>) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "nbismodel-usage-"));
  try { await fn(path.join(dir, "usage.json"), dir); } finally { await rm(dir, { recursive: true, force: true }); }
}

test("raw counts retain precision beyond Number.MAX_SAFE_INTEGER", () => {
  const parsed = parseRankings(payload(end, "9007199254740993"), start, end);
  assert.equal(parsed.days[0].total, "9007199254740993");
  assert.equal(sumTokens([parsed.days[0].total, "10"]), "9007199254741003");
  assert.throws(() => tokenString(9007199254740992));
  for (const value of [null, -1, 0.5, "-1", "1e9", "1.1", "", true]) assert.throws(() => tokenString(value));
});

test("daily totals wider than 64 bits round-trip without truncation", () => {
  const body = payload();
  body.data = Array.from({ length: 50 }, (_, i) => ({ date: end, model_permaslug: "model/" + i, total_tokens: "18446744073709551615" }));
  const parsed = parseRankings(body, start, end);
  const stored = normalizeUsage(JSON.parse(JSON.stringify({ ...emptyUsage(), asOf: now.toISOString(), days: parsed.days })));
  assert.equal(stored.days[0].total, "922337203685477580750");
});

test("calendar validation, source metadata and provider scope fail closed", () => {
  assert.equal(validDate("2026-02-30"), false);
  assert.equal(validDate("2024-02-29"), true);
  assert.equal(validDate("2026-12-2"), false);
  for (const date of ["2026-02-30", "2026-12-03", "2026-09-03"]) assert.throws(() => parseRankings(payload(date), start, end));
  const wrong = payload(); wrong.meta.end_date = "2026-12-03";
  assert.throws(() => parseRankings(wrong, start, end));
  assert.throws(() => normalizeUsage({ ...emptyUsage(), scope: "nebius" }));
  assert.throws(() => normalizeUsage({ ...emptyUsage(), schemaVersion: 3 }));
});

test("duplicates, non-string API counts, empty and truncated other rows are rejected", () => {
  const duplicate = payload(); duplicate.data.push(duplicate.data[0]);
  assert.throws(() => parseRankings(duplicate, start, end));
  assert.throws(() => parseRankings({ ...payload(), data: [] }, start, end));
  assert.throws(() => parseRankings({ ...payload(), data: [{ date: end, model_permaslug: "test/model", total_tokens: 1 }] }, start, end));
  const truncated = payload(); truncated.data.push({ date: end, model_permaslug: "other", total_tokens: "7" });
  assert.throws(() => parseRankings(truncated, start, end));
  const full = payload();
  full.data = Array.from({ length: 50 }, (_, i) => ({ date: end, model_permaslug: "model/" + i, total_tokens: "1" }));
  full.data.push({ date: end, model_permaslug: "other", total_tokens: "7" });
  const parsed = parseRankings(full, start, end).days[0];
  assert.equal(parsed.total, "57");
  assert.equal(parsed.other, "7");
  assert.equal(parsed.models.length, 50);
});

test("legacy migration derives only the exact remainder and invents no metadata", () => {
  const legacy = normalizeUsage({ asOf: now.toISOString(), days: [{ date: end, total: 123, models: [{ id: "test/model", tokens: 100 }] }] });
  assert.equal(legacy.days[0].other, "23");
  assert.equal(legacy.days[0].sourceMeta, null);
  assert.equal(legacy.fetchedAt, null);
  assert.throws(() => normalizeUsage({ asOf: null, days: [{ date: end, total: 1, models: [{ id: "test/model", tokens: 2 }] }] }));
  assert.throws(() => normalizeUsage({ ...legacy, days: [...legacy.days, ...legacy.days] }));
});

test("stack sums reconcile exactly, changing ranks are unknown, and colors are deterministic", () => {
  const data = cache([
    { ...observation("2026-12-01", "9007199254741003"), models: [{ id: "test/a", tokens: "9007199254740993" }], other: "10" },
    { ...observation(end, "19"), models: [{ id: "test/b", tokens: "12" }], other: "7" },
  ]);
  const plotted = stackedWindow(data, 7, end);
  assert.equal(plotted.days[0].observation, null);
  assert.equal(plotted.days[0].segments.length, 0);
  assert.equal(plotted.days.at(-1)!.segments.find(s => s.id === "test/a")!.tokens, null);
  for (const day of plotted.days.filter(d => d.observation)) assert.equal(sumTokens(day.segments.flatMap(s => s.tokens === null ? [] : [s.tokens])), day.observation!.total);
  assert.deepEqual(stackedWindow(data, 7, end).series, plotted.series);
  const many = cache([{ ...observation(end, "57"), models: Array.from({ length: 50 }, (_, i) => ({ id: "model/" + i, tokens: "1" })), other: "7" }]);
  const stack = stackedWindow(many, 7, end).days.at(-1)!;
  assert.equal(stack.segments.find(s => s.id === "remaining-ranked")!.tokens, "42");
  assert.equal(sumTokens(stack.segments.map(s => s.tokens!)), "57");
});

test("rolling periods require calendar completeness and distinguish zero from missing", () => {
  assert.equal(periodTotal(complete(30), 7, end), "700");
  assert.equal(periodTotal(complete(30), 30, end), "3000");
  assert.equal(weeklyGrowth(complete(14), end), 0);
  assert.equal(weeklyGrowth(complete(14, "0"), end), null);
  assert.equal(periodTotal(complete(7, "0"), 7, end), "0");
  const gap = complete(30); gap.days.splice(28, 1);
  assert.equal(periodTotal(gap, 7, end), null);
  assert.equal(periodTotal(gap, 30, end), null);
  assert.equal(weeklyGrowth(gap, end), null);
  assert.equal(stackedWindow(gap, 7, end).days.at(-1)!.average, null);
  assert.equal(calendarWindow(complete(7), 7, shiftDate(end, 1)).at(-1)!.observation, null);
});

test("rendered chart labels scope, precision, gaps, zero, empty and stale observations", () => {
  const markup = renderToStaticMarkup(createElement(TokenUsageChart, { cache: cache([observation(end, "9007199254740993")]), endDate: end }));
  assert.match(markup, /All providers/);
  assert.match(markup, /Nebius-routed tokens cannot be isolated/);
  assert.match(markup, /9,007,199,254,740,993/);
  assert.match(markup, /89 missing/);
  assert.match(markup, /data-missing-date/);
  const zero = renderToStaticMarkup(createElement(TokenUsageChart, { cache: complete(7, "0"), endDate: end }));
  assert.equal((zero.match(/data-observed-date=/g) ?? []).length, 7);
  const empty = renderToStaticMarkup(createElement(TokenUsageChart, { cache: emptyUsage(), endDate: end }));
  assert.match(empty, /No cached observations/);
  const stale = renderToStaticMarkup(createElement(TokenUsageChart, { cache: complete(7), endDate: shiftDate(end, 1) }));
  assert.match(stale, /behind the expected/);
  assert.match(stale, /Unavailable/);
});

test("pricing chart SVG titles render as single strings without React errors", context => {
  const errors = context.mock.method(console, "error", () => {});
  for (const kind of ["line", "bar"] as const) {
    const markup = renderToStaticMarkup(createElement(HistoryChart, { title: "Catalog", unit: "Models", kind, series: [{ id: "catalog", label: "Catalog", points: [{ date: end, value: 20 }] }] }));
    assert.match(markup, /<title>[^<]*20[^<]*<\/title>/);
  }
  assert.equal(errors.mock.callCount(), 0);
});

test("fetch uses one fixed GET, explicit completed UTC dates, exact storage and same-day cache", async () => withFile(async (file, dir) => {
  let calls = 0;
  const fetcher = mockFetch((url, init) => {
    calls++;
    assert.equal(url.origin + url.pathname, "https://openrouter.ai/api/v1/datasets/rankings-daily");
    assert.equal(url.searchParams.get("start_date"), start);
    assert.equal(url.searchParams.get("end_date"), end);
    assert.equal(url.searchParams.get("period"), "day");
    assert.equal(init?.method, "GET");
    assert.equal(init?.redirect, "error");
    assert.equal(init?.body, undefined);
    assert.equal((init?.headers as Record<string, string>).Authorization, "Bearer " + key);
    return Response.json(payload(end, "9007199254740993"));
  });
  assert.equal(await refreshUsage({ key, now, file, fetcher }), "updated");
  const text = await readFile(file, "utf8");
  const data = normalizeUsage(JSON.parse(text));
  assert.equal(data.days[0].total, "9007199254740993");
  assert.deepEqual(data.days[0].sourceMeta, payload().meta);
  assert.equal(text.includes(key), false);
  assert.equal(await refreshUsage({ key, now, file, fetcher }), "skipped-cached-today");
  assert.equal(calls, 1);
  assert.deepEqual(await readdir(dir), ["usage.json"]);
}));

test("missing key performs no request and leaves the cache untouched", async () => withFile(async file => {
  await writeFile(file, "original");
  assert.equal(await refreshUsage({ file, now, fetcher: mockFetch(() => { throw new Error("must not call"); }) }), "skipped-no-key");
  assert.equal(await readFile(file, "utf8"), "original");
}));

test("HTTP, network, timeout, empty, corrupt and out-of-window responses preserve good bytes", async () => withFile(async file => {
  const original = JSON.stringify(complete(30));
  const cases = [
    mockFetch(() => new Response(key, { status: 401 })),
    mockFetch(() => new Response(key, { status: 429 })),
    mockFetch(() => { throw new Error(key); }),
    mockFetch(() => { throw new DOMException(key, "TimeoutError"); }),
    mockFetch(() => new Response("not json " + key)),
    mockFetch(() => Response.json({ ...payload(), data: [] })),
    mockFetch(() => Response.json(payload("2026-12-03"))),
  ];
  for (const fetcher of cases) {
    await writeFile(file, original);
    await assert.rejects(refreshUsage({ key, now, file, fetcher }), error => error instanceof Error && !error.message.includes(key));
    assert.equal(await readFile(file, "utf8"), original);
  }
}));

test("corrupt cache fails before a request rather than overwriting evidence", async () => withFile(async file => {
  await writeFile(file, "invalid old cache");
  let calls = 0;
  await assert.rejects(refreshUsage({ key, now, file, fetcher: mockFetch(() => { calls++; return Response.json(payload()); }) }));
  assert.equal(calls, 0);
  assert.equal(await readFile(file, "utf8"), "invalid old cache");
}));

test("overlap replaces corrected days, gaps retain provenance, retention is 365 calendar days", async () => withFile(async file => {
  const original = cache([
    observation(shiftDate(end, -365)), observation(shiftDate(end, -364)),
    { ...observation(shiftDate(end, -1)), sourceMeta: { ...payload().meta, as_of: "2026-12-01T10:00:00Z" } }, observation(end, "99"),
  ]);
  // Old retained data has no source window, rather than falsely using today's source metadata.
  await writeFile(file, JSON.stringify(original));
  await refreshUsage({ key, now, file, fetcher: mockFetch(() => Response.json(payload(end, "101"))) });
  const data = normalizeUsage(JSON.parse(await readFile(file, "utf8")));
  assert.equal(data.days.length, 3);
  assert.equal(data.days[0].date, shiftDate(end, -364));
  assert.equal(data.days.at(-1)!.total, "101");
  assert.equal(data.days[1].sourceMeta!.as_of, "2026-12-01T10:00:00Z");
  assert.equal(new Set(data.days.map(d => d.date)).size, data.days.length);
}));

test("CLI missing-key path is successful and never invokes a live data call", () => {
  const env = { ...process.env }; delete env.OPENROUTER_API_KEY;
  const output = execFileSync(process.execPath, ["scripts/fetch-openrouter-usage.mjs"], { env, encoding: "utf8" });
  assert.match(output, /skipped-no-key/);
});
