import { RouterCharts, UsageCharts } from "@/components/pricing-dashboard";
import { openRouter } from "@/lib/load";
import { formatPerMillion, formatOptionalPerMillion } from "@/lib/utils";

export const metadata = {
  alternates: { canonical: "/pricing/openrouter" }, title: "OpenRouter — Nebius model" };

type Endpoint = {
  provider: string;
  quantization: string | null;
  contextLength: number | null;
  promptPerToken: number | null;
  completionPerToken: number | null;
  latencyLast30m: number | null;
  throughputLast30m: number | null;
  uptimeLast1d: number | null;
};

export default function OpenRouterPage() {
  const models = openRouter.models as {
    id: string;
    name: string;
    nebius: Endpoint[];
    otherProviders: Endpoint[];
  }[];
  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">/ 04.3 / OpenRouter</div>
        <h1 className="text-3xl font-semibold text-accent">OpenRouter</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Retrieved {openRouter.retrievedAt}. Nebius is a provider on {models.length} models in
          the public{" "}
          <a href="https://openrouter.ai/api/v1/models">models API</a>, confirmed through each
          model&apos;s{" "}
          <a href="https://openrouter.ai/docs/api/api-reference/endpoints/list-endpoints">
            endpoints
          </a>{" "}
          payload. Prices below are converted from USD per token to USD per million tokens.
          These are cached prices, not live quotes.
        </p>
      </header>
      <UsageCharts />
      <RouterCharts />
      <div className="space-y-4">
        {models.map((model) => {
          const neb = model.nebius[0];
          const peers = [...model.otherProviders].sort(
            (a, b) => (a.promptPerToken ?? Infinity) - (b.promptPerToken ?? Infinity),
          );
          const cheaper = peers.filter(
            (peer) =>
              neb?.promptPerToken != null &&
              peer.promptPerToken != null &&
              peer.promptPerToken < neb.promptPerToken,
          ).length;
          return (
            <article key={model.id} className="rounded-xl border border-line p-3">
              <h2 className="font-medium">{model.name}</h2>
              <p className="font-mono text-xs text-muted">{model.id}</p>
              {neb ? (
                <p className="mt-2 text-sm">
                  Nebius: {formatOptionalPerMillion(neb.promptPerToken)} in /{" "}
                  {formatOptionalPerMillion(neb.completionPerToken)} out per million tokens.
                  Context {neb.contextLength?.toLocaleString() ?? "—"}. Quantization{" "}
                  {neb.quantization ?? "—"}.
                  {neb.uptimeLast1d != null && ` Uptime, last day: ${neb.uptimeLast1d.toFixed(2)}%.`}
                  {neb.latencyLast30m != null && ` Latency, 30m: ${neb.latencyLast30m}.`}
                  {neb.throughputLast30m != null && ` Throughput, 30m: ${neb.throughputLast30m}.`}

                  {neb.promptPerToken != null && peers.some(peer => peer.promptPerToken != null) && ` ${cheaper} of ${peers.filter(peer => peer.promptPerToken != null).length} priced peer endpoints have a lower prompt price.`}
                </p>
              ) : null}
              <details className="mt-3"><summary className="text-sm">Endpoint comparison ({model.nebius.length + peers.length})</summary>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="text-muted">
                    <tr>
                      {["Provider", "Prompt / 1M", "Output / 1M", "Context", "Quant."].map((h) => (
                        <th key={h} className="px-2 py-1 font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[...model.nebius, ...peers].map((endpoint) => (
                      <tr key={`${endpoint.provider}-${endpoint.quantization}`} className="border-t border-line/70">
                        <td className="px-2 py-1">{endpoint.provider}</td>
                        <td className="px-2 py-1 font-mono">{endpoint.promptPerToken == null ? "—" : formatPerMillion(endpoint.promptPerToken)}</td>
                        <td className="px-2 py-1 font-mono">{endpoint.completionPerToken == null ? "—" : formatPerMillion(endpoint.completionPerToken)}</td>
                        <td className="px-2 py-1">{endpoint.contextLength?.toLocaleString() ?? "—"}</td>
                        <td className="px-2 py-1">{endpoint.quantization ?? "—"}</td>

                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </details>
            </article>
          );
        })}
      </div>
    </div>
  );
}
