import { FactoryCharts } from "@/components/pricing-dashboard";
import { tokenFactory } from "@/lib/load";

export const metadata = { title: "Token Factory — Nebius model" };

export default function TokenFactoryPage() {
  const snapshot = tokenFactory.snapshots.at(-1);
  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">/ 04.2 / Token Factory</div>
        <h1 className="text-3xl font-semibold text-accent">Token Factory</h1>
        <p className="mt-3 text-sm text-muted">
          Retrieved {tokenFactory.retrievedAt} from{" "}
          <a href={tokenFactory.sourceUrl}>{tokenFactory.sourceTitle}</a>. Snapshots:{" "}
          {tokenFactory.snapshots.length}. Prices are USD per million tokens.
          At the December 1, 2026 BofA conference, management said Token Factory was already at
          multi-hundred-million-dollar scale and growing rapidly, alongside traction in Tavily
          and an asset-light partner model. That remark is not a figure in this catalog.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
          {tokenFactory.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </header>
      <figure className="rounded-xl border border-line bg-panel p-5">
        <figcaption>
          <h2 className="text-xl">Dedicated endpoint pricing</h2>
          <p className="mt-1 text-sm text-muted">Reported pay-as-you-go rates effective October 1, 2026 · USD per GPU-hour</p>
        </figcaption>
        <div className="my-4 space-y-3">
          {Object.entries({ H100: 4.70, H200: 5.60, B200: 8.70, B300: 9.70 }).map(([gpu, price]) => (
            <div key={gpu} className="grid grid-cols-[3rem_1fr_4rem] items-center gap-3 text-sm">
              <span>{gpu}</span>
              <div aria-hidden="true" className="h-3 bg-background">
                <div className="h-full bg-good" style={{ width: (price / 10) * 100 + "%" }} />
              </div>
              <span className="text-right font-mono">${price.toFixed(2)}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted">Historical pricing from a reported customer notice. Contract and reservation rates can differ. <a className="underline" href="https://www.gate.com/en-us/news/detail/nebius-raises-token-factory-gpu-inference-prices-up-to-20-starting-oct-1-17879458">September 23 pricing report ↗</a></p>
      </figure>
      <FactoryCharts />
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-panel text-xs uppercase tracking-wide text-muted">
            <tr>
              {["Model", "Vendor", "Input", "Cached input", "Output", "Tokens/sec", "Context, K", "Regions"].map((h) => (
                <th key={h} className="px-3 py-2 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(snapshot?.models ?? []).map((model) =>
              model.flavors.map((flavor) => (
                <tr key={flavor.modelId} className="border-t border-line">
                  <td className="px-3 py-2">
                    {model.name}
                    <span className="block font-mono text-[11px] text-muted">{flavor.modelId}</span>
                  </td>
                  <td className="px-3 py-2">{model.vendor}</td>
                  <td className="px-3 py-2 font-mono">{money(flavor.inputUsdPerMillion)}</td>
                  <td className="px-3 py-2 font-mono">{money(cached(flavor))}</td>
                  <td className="px-3 py-2 font-mono">{money(flavor.outputUsdPerMillion)}</td>
                  <td className="px-3 py-2 font-mono">
                    {flavor.tokensPerSecond ? flavor.tokensPerSecond : <span className="text-amber">0 / n/a</span>}
                  </td>
                  <td className="px-3 py-2">{flavor.contextWindowK ?? "—"}</td>
                  <td className="px-3 py-2 text-muted">{flavor.regions.join(", ") || "—"}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function money(value: number | null | undefined) {
  if (value == null) return "—";
  return `$${value}`;
}

function cached(flavor: object) {
  const value = (flavor as { cachedInputUsdPerMillion?: number | null }).cachedInputUsdPerMillion;
  return value ?? null;
}
