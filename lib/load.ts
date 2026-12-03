import financialsJson from "@/data/financials.json";
import guidanceJson from "@/data/guidance.json";
import centersJson from "@/data/data-centers.json";
import holdingsJson from "@/data/holdings.json";
import feedsJson from "@/data/feeds.json";
import quotesJson from "@/data/market/quotes.json";
import gpuJson from "@/data/pricing/gpu.json";
import tokenJson from "@/data/pricing/token-factory.json";
import spotJson from "@/data/pricing/nebius-spot.json";
import usageJson from "@/data/pricing/openrouter-usage.json";
import newsJson from "@/data/news.json";
import openrouterJson from "@/data/pricing/openrouter.json";
import type {
  DataCentersFile,
  FeedsFile,
  Feed,
  FinancialsFile,
  GuidanceFile,
  HoldingsFile,
  QuoteFile,
} from "@/lib/types";

export const financials = financialsJson as FinancialsFile;
export const guidance = guidanceJson as GuidanceFile;
export const centers = centersJson as DataCentersFile;
export const holdings = holdingsJson as HoldingsFile;
const catalog = tokenJson.snapshots.at(-1);
const feedUpdates: Record<string, Partial<Feed>> = {
  financials: { updatedAt: financialsJson.retrievedAt },
  guidance: { updatedAt: guidanceJson.asOf },
  openrouter: { updatedAt: openrouterJson.retrievedAt, cadence: "Daily saved snapshot", state: "snapshot", note: `${openrouterJson.models.length} models with Nebius endpoints. ${openrouterJson.history.length} saved price snapshots. Visitors read cached data.` },
  "token-factory": { updatedAt: tokenJson.retrievedAt, cadence: "Daily saved snapshot", note: `${catalog?.models.length ?? 0} catalog models; ${tokenJson.snapshots.length} saved snapshots. Catalog speed is not observed traffic.` },
  gpu: { updatedAt: gpuJson.retrievedAt, cadence: "Daily saved snapshot", note: `${gpuJson.snapshots.at(-1)?.rows.length ?? 0} published USD price rows. Advertised floors are separate from regional spot quotes.` },
  satellite: { updatedAt: (centersJson as DataCentersFile).imageryUpdatedAt ?? feedsJson.feeds.find(feed => feed.id === "satellite")?.updatedAt ?? null, note: `${centersJson.sites.reduce((n, site) => n + site.scenes.length, 0)} saved scenes. Acquisition dates are shown with each image; no facility image is inferred from a city marker.` },
  quote: { updatedAt: quotesJson.retrievedAt },
  news: { updatedAt: newsJson.asOf, note: "Curated company developments and independent interpretation; not a live feed." },
};
export const feeds: FeedsFile = {
  ...(feedsJson as FeedsFile),
  feeds: [
    ...(feedsJson as FeedsFile).feeds.map(feed => ({ ...feed, ...feedUpdates[feed.id] })),
    { id: "spot", label: "Regional GPU spot prices", updatedAt: spotJson.retrievedAt, sourceUrl: "https://docs.nebius.com/signup-billing/spot-prices", cadence: "Daily saved snapshot", state: "snapshot", note: "Saved regional quotes and hourly means; source timestamps and coverage accompany the chart." },
    { id: "token-usage", label: "Public OpenRouter token traffic", updatedAt: usageJson.fetchedAt, sourceUrl: usageJson.sourceUrl, cadence: "Daily saved snapshot", state: "snapshot", note: "All providers combined. This dataset cannot isolate Nebius-routed tokens." },
  ],
};
export const quotes = quotesJson as QuoteFile;
export const gpuPrices = gpuJson;
export const tokenFactory = tokenJson;
export const openRouter = openrouterJson;

export function sourceOf(id: string) {
  return (
    financials.sources[id] ??
    guidance.sources[id] ??
    centers.sources[id] ??
    holdings.sources[id]
  );
}
