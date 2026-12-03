import {HistoryChart} from "@/components/pricing-charts";
import {TokenUsageChart} from "@/components/token-usage-chart";
import {normalizeUsage, shiftDate} from "@/lib/openrouter-usage";
import {gpuHistory,tokenHistory,speedHistory,routerHistory,modelCountHistory} from "@/lib/pricing-history";
import usageJson from "@/data/pricing/openrouter-usage.json";

const usage=normalizeUsage(usageJson);

export function UsageCharts(){
  const endDate=shiftDate(new Date().toISOString().slice(0,10),-1);
  return <section className="space-y-4"><h2 className="text-xl font-medium">Token usage and adoption</h2>
    <div className="space-y-2 border border-amber/50 p-4 text-sm leading-6">
      <h3 className="text-lg text-amber">Nebius Token Factory routed token history: unavailable</h3>
      <p>OpenRouter shows a provider chart on its <a className="underline" href="https://openrouter.ai/provider/nebius">Nebius provider page</a>. We have not verified a documented public dataset for that provider-wide daily history. The <a className="underline" href="https://openrouter.ai/docs/api/api-reference/datasets/daily-token-totals-for-top-50-models">daily rankings API</a> supplies model totals across all providers, without a provider dimension.</p>
      <p>Nebius daily, weekly and monthly token totals, growth and model mix remain unavailable. Filtering models that Nebius offers would still count traffic routed to other providers. No Nebius token history is estimated or backfilled here.</p>
    </div>
    <TokenUsageChart cache={usage} endDate={endDate}/>
    <HistoryChart title="Model availability" series={modelCountHistory} unit="Catalog model count" note="Supply-side indicator, not customer usage or revenue."/>
  </section>
}
export function GpuCharts(){
  return <HistoryChart title="GPU-hour price history" unit="USD / GPU-hour" series={gpuHistory} money compare note="Compare two GPU SKUs or pricing terms on a common axis. Preemptible floors are not actual spot rates. L40S has separate CPU and RAM charges."/>
}
export function FactoryCharts(){
  return <div className="grid min-w-0 gap-3 lg:grid-cols-2">
    <HistoryChart title="Token Factory input price history" series={tokenHistory.filter(s=>s.id.endsWith("|inputUsdPerMillion")||s.id.endsWith("|cachedInputUsdPerMillion"))} unit="USD / million input tokens" money compare/>
    <HistoryChart title="Token Factory output price history" series={tokenHistory.filter(s=>s.id.endsWith("|outputUsdPerMillion"))} unit="USD / million output tokens" money compare/>
    <div className="lg:col-span-2"><HistoryChart title="Catalog throughput history" series={speedHistory} unit="Tokens / second" compare note="Published catalog speed, not actual token consumption."/></div>
  </div>
}
export function RouterCharts(){
  return <div className="grid min-w-0 gap-3 lg:grid-cols-2">
    <HistoryChart title="OpenRouter Nebius input pricing" series={routerHistory.filter(s=>s.id.endsWith("|promptPerToken"))} unit="USD / million input tokens" money compare note="First listed Nebius endpoint per model; endpoint mix can change."/>
    <HistoryChart title="OpenRouter Nebius output pricing" series={routerHistory.filter(s=>s.id.endsWith("|completionPerToken"))} unit="USD / million output tokens" money compare note="First listed Nebius endpoint per model; endpoint mix can change."/>
  </div>
}
