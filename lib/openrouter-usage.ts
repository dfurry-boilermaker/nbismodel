// Public rankings are model totals across ALL providers. Never infer provider routing.
export const USAGE_SOURCE = "https://openrouter.ai/api/v1/datasets/rankings-daily";
export const DAY_MS = 86_400_000;
export type SourceMeta = { as_of: string; start_date: string; end_date: string; version: string };
export type UsageDay = {
  date: string;
  total: string;
  models: { id: string; tokens: string }[];
  other: string;
  sourceMeta: SourceMeta | null;
};
export type UsageCache = {
  schemaVersion: 2;
  scope: "all-providers";
  sourceUrl: string;
  asOf: string | null;
  fetchedAt: string | null;
  days: UsageDay[];
};
const ZERO = BigInt(0);
const record = (v: unknown): Record<string, unknown> => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("Invalid usage object");
  return v as Record<string, unknown>;
};
export function validDate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(Date.parse(v + "T00:00:00Z")) && new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v;
}
function timestamp(v: unknown): string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(v) || !Number.isFinite(Date.parse(v))) throw new Error("Invalid usage timestamp");
  return v;
}
export function tokenString(v: unknown): string {
  // Legacy numeric snapshots are accepted only when no precision has been lost.
  if (typeof v === "number" && Number.isSafeInteger(v) && v >= 0) return String(v);
  // Daily sums can be wider than each of the source's 64-bit model counts.
  if (typeof v === "string" && /^\d{1,30}$/.test(v)) return BigInt(v).toString();
  throw new Error("Invalid raw token count");
}
export const sumTokens = (values: string[]) => values.reduce((sum, value) => sum + BigInt(value), ZERO).toString();
export const shiftDate = (date: string, offset: number) => new Date(Date.parse(date + "T00:00:00Z") + offset * DAY_MS).toISOString().slice(0, 10);
export function readSourceMeta(value: unknown): SourceMeta {
  const m = record(value);
  if (!validDate(m.start_date) || !validDate(m.end_date) || m.start_date > m.end_date || typeof m.version !== "string" || !m.version) throw new Error("Invalid usage metadata");
  return { as_of: timestamp(m.as_of), start_date: m.start_date, end_date: m.end_date, version: m.version };
}
export function normalizeUsage(value: unknown): UsageCache {
  const d = record(value);
  if (!Array.isArray(d.days) || (d.schemaVersion !== undefined && d.schemaVersion !== 2)) throw new Error("Invalid usage cache");
  const legacy = d.schemaVersion === undefined;
  if (!legacy && (d.scope !== "all-providers" || d.sourceUrl !== USAGE_SOURCE)) throw new Error("Unsupported usage scope");
  const seen = new Set<string>();
  const days = d.days.map(value => {
    const row = record(value);
    if (!validDate(row.date) || seen.has(row.date) || !Array.isArray(row.models) || row.models.length > 50) throw new Error("Invalid cached day");
    seen.add(row.date);
    const ids = new Set<string>();
    const models = row.models.map(value => {
      const m = record(value);
      if (typeof m.id !== "string" || !m.id || m.id === "other" || ids.has(m.id)) throw new Error("Invalid cached model");
      ids.add(m.id);
      return { id: m.id, tokens: tokenString(m.tokens) };
    });
    const total = tokenString(row.total);
    const ranked = BigInt(sumTokens(models.map(m => m.tokens)));
    const other = legacy ? (BigInt(total) - ranked).toString() : tokenString(row.other);
    if (BigInt(other) < ZERO || ranked + BigInt(other) !== BigInt(total)) throw new Error("Inconsistent cached total");
    const sourceMeta = legacy || row.sourceMeta === null ? null : readSourceMeta(row.sourceMeta);
    if (sourceMeta && (row.date < sourceMeta.start_date || row.date > sourceMeta.end_date)) throw new Error("Cached day outside source window");
    return { date: row.date, total, models, other, sourceMeta };
  }).sort((a, b) => a.date.localeCompare(b.date));
  return {
    schemaVersion: 2, scope: "all-providers", sourceUrl: USAGE_SOURCE,
    asOf: d.asOf === null ? null : timestamp(d.asOf),
    fetchedAt: legacy || d.fetchedAt === null ? null : timestamp(d.fetchedAt), days,
  };
}
export function parseRankings(value: unknown, start: string, end: string): { meta: SourceMeta; days: UsageDay[] } {
  const body = record(value);
  const meta = readSourceMeta(body.meta);
  if (meta.start_date !== start || meta.end_date !== end || !Array.isArray(body.data) || !body.data.length || body.data.length > 90 * 51) throw new Error("Unexpected rankings window");
  const byDate = new Map<string, Map<string, string>>();
  for (const value of body.data) {
    const row = record(value);
    if (!validDate(row.date) || row.date < start || row.date > end || typeof row.model_permaslug !== "string" || !row.model_permaslug) throw new Error("Invalid rankings row");
    const models = byDate.get(row.date) ?? new Map<string, string>();
    if (models.has(row.model_permaslug)) throw new Error("Duplicate rankings row");
    if (typeof row.total_tokens !== "string") throw new Error("Expected string token count");
    models.set(row.model_permaslug, tokenString(row.total_tokens));
    byDate.set(row.date, models);
  }
  const days = [...byDate].map(([date, rows]) => {
    const models = [...rows].filter(([id]) => id !== "other").map(([id, tokens]) => ({ id, tokens })).sort((a, b) => a.id.localeCompare(b.id));
    if (models.length > 50 || (rows.has("other") && models.length !== 50)) throw new Error("Incomplete rankings day");
    return { date, total: sumTokens([...rows.values()]), models, other: rows.get("other") ?? "0", sourceMeta: meta };
  }).sort((a, b) => a.date.localeCompare(b.date));
  return { meta, days };
}
export const emptyUsage = (): UsageCache => ({ schemaVersion: 2, scope: "all-providers", sourceUrl: USAGE_SOURCE, asOf: null, fetchedAt: null, days: [] });

export function calendarWindow(cache: UsageCache, count: number, end: string) {
  const byDate = new Map(cache.days.map(d => [d.date, d]));
  return Array.from({ length: count }, (_, i) => {
    const date = shiftDate(end, i - count + 1);
    return { date, observation: byDate.get(date) ?? null };
  });
}
export function periodTotal(cache: UsageCache, count: number, end: string): string | null {
  const days = calendarWindow(cache, count, end);
  return days.every(d => d.observation !== null) ? sumTokens(days.map(d => d.observation!.total)) : null;
}
export function weeklyGrowth(cache: UsageCache, end: string): number | null {
  const current = periodTotal(cache, 7, end);
  const previous = periodTotal(cache, 7, shiftDate(end, -7));
  return current !== null && previous !== null && BigInt(previous) > ZERO ? (Number(current) / Number(previous) - 1) * 100 : null;
}
export function stackedWindow(cache: UsageCache, count: number, end: string) {
  const days = calendarWindow(cache, count, end);
  const totals = new Map<string, bigint>();
  for (const { observation } of days) for (const m of observation?.models ?? []) totals.set(m.id, (totals.get(m.id) ?? ZERO) + BigInt(m.tokens));
  const ids = [...totals].sort((a, b) => a[1] === b[1] ? a[0].localeCompare(b[0]) : a[1] > b[1] ? -1 : 1).slice(0, 8).map(([id]) => id);
  const series = [...ids.map(id => ({ id, label: id })), { id: "remaining-ranked", label: "Other individually ranked models" }, { id: "other", label: "Outside daily top 50 (source Other)" }];
  return { series, days: days.map(({ date, observation }) => {
    const rows = new Map(observation?.models.map(m => [m.id, m.tokens]));
    return { date, observation, segments: observation ? [
      ...ids.map(id => ({ id, tokens: rows.get(id) ?? null })),
      { id: "remaining-ranked", tokens: sumTokens(observation.models.filter(m => !ids.includes(m.id)).map(m => m.tokens)) },
      { id: "other", tokens: observation.other },
    ] : [], average: (() => {
      const total = periodTotal(cache, 7, date);
      return total === null ? null : Number(total) / 7;
    })() };
  }) };
}
