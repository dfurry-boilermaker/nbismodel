import React from "react";
import {HistoryChart} from "@/components/pricing-charts";
import {TokenUsageChart} from "@/components/token-usage-chart";
import {normalizeUsage, shiftDate} from "@/lib/openrouter-usage";
import {gpuHistory,tokenHistory,speedHistory,routerHistory} from "@/lib/pricing-history";
import {changedPriceSeries} from "@/lib/pricing-display";
import usageJson from "@/data/pricing/openrouter-usage.json";
import spotJson from "@/data/pricing/nebius-spot.json";
import {normalizeSpotCache} from "@/lib/nebius-spot";
import {SpotPriceDashboard} from "@/components/spot-price-dashboard";

const usage=normalizeUsage(usageJson);
const spot=normalizeSpotCache(spotJson);

export function SpotCharts({showQuotes=false}:{showQuotes?:boolean}={}){
  return <SpotPriceDashboard data={spot} initialNow={Date.now()} showQuotes={showQuotes}/>;
}

export function UsageCharts(){
  const endDate=shiftDate(new Date().toISOString().slice(0,10),-1);
  return <section className="space-y-4"><h2 className="text-xl font-medium">Token usage and adoption</h2>
    <div className="space-y-2 border border-amber/50 p-4 text-sm leading-6">
      <h3 className="text-lg text-amber">Nebius Token Factory routed token history: unavailable</h3>
      <p>OpenRouter shows a provider chart on its <a className="underline" href="https://openrouter.ai/provider/nebius">Nebius provider page</a>. We have not verified a documented public dataset for that provider-wide daily history. The <a className="underline" href="https://openrouter.ai/docs/api/api-reference/datasets/daily-token-totals-for-top-50-models">daily rankings API</a> supplies model totals across all providers, without a provider dimension.</p>
      <p>Nebius daily, weekly and monthly token totals, growth and model mix remain unavailable. Filtering models that Nebius offers would still count traffic routed to other providers. No Nebius token history is estimated or backfilled here.</p>
    </div>
    <TokenUsageChart cache={usage} endDate={endDate}/>
  </section>
}
export function GpuCharts(){
  const changed=changedPriceSeries(gpuHistory);
  return changed.length ? <HistoryChart title="Published GPU-hour price changes" unit="USD / GPU-hour" series={changed} money compare note="Published rates and preemptible floors; regional spot quotes are shown separately."/> : null;
}
export function FactoryCharts({heading}:{heading?:string}={}){
  const changed=changedPriceSeries(tokenHistory), speeds=changedPriceSeries(speedHistory);
  if(!changed.length&&!speeds.length)return null;
  const input=changed.filter(s=>s.id.endsWith("|inputUsdPerMillion")||s.id.endsWith("|cachedInputUsdPerMillion"));
  const output=changed.filter(s=>s.id.endsWith("|outputUsdPerMillion"));
  return <section className="space-y-3">{heading&&<h2 className="text-xl">{heading}</h2>}
    <div className="grid min-w-0 gap-3 lg:grid-cols-2">
      {input.length>0&&<HistoryChart title="Token Factory input price changes" series={input} unit="USD / million input tokens" money compare/>}
      {output.length>0&&<HistoryChart title="Token Factory output price changes" series={output} unit="USD / million output tokens" money compare/>}
      {speeds.length>0&&<HistoryChart title="Catalog throughput changes" series={speeds} unit="Tokens / second" compare note="Published catalog speed, not actual token consumption."/>}
    </div>
  </section>;
}
export function RouterCharts({heading}:{heading?:string}={}){
  const changed=changedPriceSeries(routerHistory);
  if(!changed.length)return null;
  const input=changed.filter(s=>s.id.endsWith("|promptPerToken"));
  const output=changed.filter(s=>s.id.endsWith("|completionPerToken"));
  return <section className="space-y-3">{heading&&<h2 className="text-xl">{heading}</h2>}
    <div className="grid min-w-0 gap-3 lg:grid-cols-2">
      {input.length>0&&<HistoryChart title="OpenRouter Nebius input price changes" series={input} unit="USD / million input tokens" money compare note="First listed Nebius endpoint per model; endpoint mix can change."/>}
      {output.length>0&&<HistoryChart title="OpenRouter Nebius output price changes" series={output} unit="USD / million output tokens" money compare note="First listed Nebius endpoint per model; endpoint mix can change."/>}
    </div>
  </section>;
}
