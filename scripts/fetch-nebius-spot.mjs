import { tsImport } from "tsx/esm/api";

try {
  const { refreshSpot } = await tsImport("./lib/refresh-nebius-spot.ts", import.meta.url);
  console.log("Nebius spot pricing:", await refreshSpot());
} catch {
  console.error("Nebius spot refresh failed; previous cache preserved. Check public API availability and source validation.");
  process.exitCode = 1;
}
