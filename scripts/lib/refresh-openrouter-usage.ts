import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { emptyUsage, normalizeUsage, parseRankings, shiftDate, USAGE_SOURCE } from "../../lib/openrouter-usage";

export async function refreshUsage({
  key, file = "data/pricing/openrouter-usage.json", now = new Date(), fetcher = fetch,
}: { key?: string; file?: string; now?: Date; fetcher?: typeof fetch }) {
  if (!key) return "skipped-no-key";
  let existing = emptyUsage();
  try { existing = normalizeUsage(JSON.parse(await readFile(file, "utf8"))); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("Invalid existing cache; preserving file"); }
  const today = now.toISOString().slice(0, 10);
  if (existing.fetchedAt?.slice(0, 10) === today) return "skipped-cached-today";
  const end = shiftDate(today, -1);
  const start = shiftDate(end, -89);
  const url = new URL(USAGE_SOURCE);
  url.searchParams.set("start_date", start);
  url.searchParams.set("end_date", end);
  url.searchParams.set("period", "day");
  let payload: unknown;
  try {
    // Exactly one GET, no inference, redirects, pagination or automatic retries.
    const response = await fetcher(url, {
      method: "GET", headers: { Authorization: "Bearer " + key, Accept: "application/json" },
      redirect: "error", signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error("Request failed");
    const text = await response.text();
    if (text.length > 5_000_000) throw new Error("Response too large");
    payload = JSON.parse(text);
  } catch { throw new Error("OpenRouter usage request failed; cache preserved"); }
  const { meta, days } = parseRankings(payload, start, end);
  const merged = new Map(existing.days.map(day => [day.date, day]));
  for (const day of days) merged.set(day.date, day);
  const doc = {
    ...existing, asOf: meta.as_of, fetchedAt: now.toISOString(),
    days: [...merged.values()].filter(d => d.date >= shiftDate(end, -364) && d.date <= end).sort((a, b) => a.date.localeCompare(b.date)),
  };
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = file + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temporary, JSON.stringify(doc, null, 2) + "\n", { flag: "wx" });
    await rename(temporary, file);
  } finally { await rm(temporary, { force: true }); }
  return "updated";
}
