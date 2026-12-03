import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/", "/news", "/financials", "/guidance", "/data-centers", "/pricing",
    "/pricing/openrouter", "/pricing/token-factory", "/pricing/gpu",
    "/pricing/holdings", "/models", "/methodology",
  ].map(path => ({ url: new URL(path, "https://nbismodel.com").href }));
}
