import { tsImport } from "tsx/esm/api";

try {
  const { refreshUsage } = await tsImport("./lib/refresh-openrouter-usage.ts", import.meta.url);
  console.log("OpenRouter public model usage:", await refreshUsage({ key: process.env.OPENROUTER_API_KEY }));
} catch {
  // Never print response bodies, headers, keys, or upstream exception messages.
  console.error("OpenRouter usage refresh failed; previous cache preserved. Check source availability and cache validation.");
  process.exitCode = 1;
}
