import type { ReactNode } from "react";
import { allCases, twelveMonthPriceTarget, MARKET_CLOSE } from "@/lib/dcf";
import { centers, financials, guidance } from "@/lib/load";
import { latestRevision } from "@/lib/guidance";

const palette = ["var(--bad)", "var(--cyan)", "var(--good)"];
const money = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 1 });
const num = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });
const pct = (n: number) => num(n) + "%";
type Bar = { label: string; value: number | null; color?: string; display?: string; href?: string };
type Group = { label: string; bars: Bar[] };

function Panel({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return <figure className="min-w-0 border border-line bg-panel p-4 sm:p-5">
    <figcaption><h3 className="text-xl">{title}</h3><p className="mt-1 text-xs leading-relaxed text-muted">{note}</p></figcaption>
    <div className="mt-5 space-y-4">{children}</div>
  </figure>;
}

function Bars({ groups, format = num, reference }: { groups: Group[]; format?: (n: number) => string; reference?: number }) {
  const values = groups.flatMap(g => g.bars.flatMap(b => b.value == null ? [] : [b.value]));
  const min = Math.min(0, ...values, reference ?? 0);
  const max = Math.max(0, ...values, reference ?? 0);
  const span = max - min || 1;
  const x = (n: number) => (n - min) / span * 100;
  return <>
    <div className="flex justify-between font-mono text-[10px] text-muted"><span>{format(min)}</span><span>{format(max)}</span></div>
    {groups.map(group => <div key={group.label} className="space-y-1.5">
      <div className="text-xs font-medium">{group.label}</div>
      {group.bars.map((b, i) => <div key={b.label} className="grid min-w-0 grid-cols-[minmax(0,5.5rem)_minmax(0,1fr)_minmax(3rem,auto)] items-center gap-2 text-[11px]">
        <span className="break-words text-muted">{b.label}</span>
        <div aria-hidden="true" className="relative h-3 bg-background">
          <span className="absolute inset-y-0 border-l border-line" style={{left: x(0) + "%"}} />
          {b.value != null && <span className="absolute inset-y-0.5" style={{left: x(Math.min(0,b.value)) + "%", width: Math.abs(b.value) / span * 100 + "%", background: b.color ?? palette[i % palette.length]}} />}
          {reference != null && <span className="absolute inset-y-0 border-l border-dashed border-amber" style={{left: x(reference) + "%"}} />}
        </div>
        {b.href ? <a href={b.href} className="break-words text-right font-mono underline">{b.display ?? (b.value == null ? "—" : format(b.value))}</a> : <span className="break-words text-right font-mono">{b.display ?? (b.value == null ? "—" : format(b.value))}</span>}
      </div>)}
    </div>)}
    {reference != null && <p className="text-xs text-amber">Dashed line: {format(reference)}</p>}
  </>;
}

const scenarioGroups = (targets: ReturnType<typeof twelveMonthPriceTarget>[], label: string, value: (t: ReturnType<typeof twelveMonthPriceTarget>) => number): Group => ({
  label, bars: targets.map((t,i) => ({ label: t.name, value: value(t), color: palette[i] }))
});

export function ScenarioVisuals({ compact = false }: { compact?: boolean }) {
  const targets = allCases().map(twelveMonthPriceTarget);
  const base = targets[1];
  return <section aria-label="Visual scenario explainers" className="min-w-0 space-y-4">
    <div className="section-label"><span>/ The model, visually</span><span>Scenario arithmetic</span></div>
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <Panel title="Three possible outcomes" note={`One-year unlevered DCF roll per share, compared with the close on ${MARKET_CLOSE.asOf}. Not probabilities or investment advice.`}>
        <Bars groups={[scenarioGroups(targets,"DCF roll / share", t=>t.dcfShown)]} format={money} reference={MARKET_CLOSE.value}/>
      </Panel>
      <Panel title="Revenue runway" note="USD billions · FY2026–28 model estimates. FY2028 is not company guidance. All bars share a scale.">
        <Bars groups={[scenarioGroups(targets,"FY2026E",t=>t.fy2026/1000),scenarioGroups(targets,"FY2027E",t=>t.fy2027/1000),scenarioGroups(targets,"FY2028E",t=>t.fy2028/1000)]} format={n=>money(n)+"B"}/>
      </Panel>
      {!compact && <>
        <Panel title="From megawatts to revenue" note="All scenarios · annual average revenue-eligible capacity × utilization × annual revenue per MW at full use, plus other segment revenue. Capacity here is not year-end energized power.">
          <Bars groups={[scenarioGroups(targets,"FY2027E average MW",t=>t.mw27),scenarioGroups(targets,"FY2028E average MW",t=>t.mw28)]} format={n=>num(n)+" MW"}/>
          <div className="grid min-w-0 grid-cols-2 gap-3 border-t border-line pt-3 text-xs">
            <div><span className="text-muted">Base utilization</span><p className="font-mono text-lg">{pct(base.utilization*100)}</p></div>
            <div><span className="text-muted">Base annual revenue / MW</span><p className="font-mono text-lg">{money(base.yieldPerMw)}M</p></div>
          </div>
        </Panel>
        <Panel title="Who funds the buildout?" note="FY2027 gross CapEx in the model. Company plan is $40–45B: about $30–35B for the ~1 GW added in 2027 and about $10B for owned sites delivering in 2028. Expected cash cover is $17–20B of prepayments (not a ceiling) plus more than $10B of asset-backed financing. The remainder is not automatically new equity.">
          {targets.map((t) => {
            const prepay = t.prepay/t.capex27*100;
            const asset = t.fundingCoverage*100-prepay;
            const gap = 100-prepay-asset;
            const segments = [{label:"Prepayments",value:prepay,color:"var(--cyan)"},{label:"Asset-backed financing",value:asset,color:"var(--good)"},{label:"Other funding required",value:gap,color:"var(--amber)"}];
            const valid = segments.every(s=>Number.isFinite(s.value)&&s.value>=0);
            return <div key={t.name} className="space-y-2">
              <div className="flex justify-between text-xs capitalize"><span>{t.name}</span><span className="font-mono">{money(t.capex27/1000)}B</span></div>
              {valid && <div aria-hidden="true" className="flex h-4 overflow-hidden bg-background">{segments.map(s=><span key={s.label} style={{width:s.value+"%",background:s.color}}/>)}</div>}
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted">{segments.map(s=><span key={s.label}><i className="mr-1 inline-block h-2 w-2" style={{background:s.color}}/>{s.label}: {pct(s.value)}</span>)}</div>
            </div>;
          })}
        </Panel>
        <Panel title="Enterprise value to equity" note="Base scenario · USD billions. This is the forward EBITDA bridge, not the separate unlevered DCF. Debt and other claims include year-end 2027 deferred revenue.">
          <Waterfall steps={[{label:"Enterprise value",value:base.targetEv/1000},{label:"Cash",value:base.cash/1000},{label:"Stakes",value:base.stakes/1000},{label:"Claims",value:-base.claims/1000}]}/>
          <p className="border-t border-line pt-3 text-xs text-muted">Economic shares: {num(base.shares/1e6)}M · EBITDA bridge per share: <strong className="text-foreground">{money(base.target)}</strong>. This is the cross-check, not the one-year DCF roll ({money(base.dcfShown)}).</p>
        </Panel>
        <Panel title="EBITDA-bridge sensitivities" note="Cross-check only, not the 12-month DCF roll. One change at a time: FY2028 EBITDA 20% lower or the multiple one turn lower. Financing snapshot held fixed.">
          <Bars groups={[scenarioGroups(targets,"EBITDA bridge",t=>t.target),scenarioGroups(targets,"EBITDA −20%",t=>t.lowerEbitdaTarget),scenarioGroups(targets,"Multiple −1×",t=>t.lowerMultipleTarget)]} format={money}/>
        </Panel>
      </>}
    </div>
  </section>;
}

function Waterfall({ steps }: {steps: {label: string;value: number}[]}) {
  let total = 0;
  const rows = steps.map(s=>{const from=total; total+=s.value; return {...s,from,to:total};});
  const all = [...rows,{label:"Raw equity value",value:total,from:0,to:total}];
  const min=Math.min(0,...all.flatMap(r=>[r.from,r.to]));
  const max=Math.max(0,...all.flatMap(r=>[r.from,r.to]));
  const span=max-min||1;
  return <div className="space-y-3">
    {all.map((r,i)=><div key={r.label} className="space-y-1">
      <div className="flex flex-wrap justify-between gap-1 text-xs"><span>{r.label}</span><span className="font-mono">{i>0&&i<all.length-1&&r.value>0?"+":""}{r.value<0?"−":""}{money(Math.abs(r.value))}B</span></div>
      <div aria-hidden="true" className="relative h-5 bg-background"><span className="absolute inset-y-0 border-l border-line" style={{left:(-min/span*100)+"%"}}/><span className="absolute inset-y-1" style={{left:((Math.min(r.from,r.to)-min)/span*100)+"%",width:(Math.abs(r.to-r.from)/span*100)+"%",background:i===all.length-1?"var(--cyan)":r.value<0?"var(--bad)":"var(--good)"}}/></div>
    </div>)}
  </div>;
}

export function FinancialVisuals() {
  const qs = [...financials.quarters].sort((a,b)=>a.periodEnd.localeCompare(b.periodEnd));
  const single = (label: string, value: number | null, href?: string): Bar => ({label,value,href,color: value != null && value < 0 ? "var(--bad)" : "var(--cyan)"});
  const byQuarter = (fn: (q: typeof qs[number], i: number) => Bar): Group[] => qs.map((q,i)=>({label:q.label,bars:[fn(q,i)]}));
  const latest = [...qs].reverse().find(q=>q.other.some(o=>o.label==="Strategic-partnership revenue, non-recurring"));
  const nonrec = latest?.other.find(o=>o.label==="Strategic-partnership revenue, non-recurring")?.metric.value;
  const recurring = latest?.other.find(o=>o.label==="Recurring group revenue")?.metric.value;
  const source = (id: string) => financials.sources[id]?.url;
  return <section aria-label="Financial economics charts" className="grid min-w-0 gap-4 lg:grid-cols-2">
    <Panel title="Revenue growth, year over year" note="Reported group revenue versus the corresponding quarter one year earlier. No estimate where the prior quarter is missing. Non-recurring revenue is included.">
      <Bars groups={byQuarter(q=>{const prior=qs.find(p=>Number(q.periodEnd.slice(0,4))-Number(p.periodEnd.slice(0,4))===1&&q.periodEnd.slice(4)===p.periodEnd.slice(4)); const a=q.revenue.value,b=prior?.revenue.value;return single("YoY",a!=null&&b!=null&&b>0?(a/b-1)*100:null,source(q.revenue.source));})} format={pct}/>
    </Panel>
    <Panel title="Adjusted EBITDA margin" note="Reported adjusted EBITDA / reported revenue. Includes non-recurring revenue where disclosed; not a recurring margin or free cash flow.">
      <Bars groups={byQuarter(q=>single("Margin",q.revenue.value!=null&&q.revenue.value>0&&q.adjustedEbitda.value!=null?q.adjustedEbitda.value/q.revenue.value*100:null,source(q.adjustedEbitda.source)))} format={pct}/>
    </Panel>
    <Panel title="Capital intensity" note="Cash-flow CapEx outflow / reported revenue. Dollars spent per dollar of quarterly revenue, not replacement CapEx or a payback period.">
      <Bars groups={byQuarter(q=>single("CapEx / rev",q.revenue.value!=null&&q.revenue.value>0&&q.capex.value!=null?Math.abs(q.capex.value)/q.revenue.value:null,source(q.capex.source)))} format={n=>num(n)+"×"}/>
    </Panel>
    {latest&&nonrec!=null&&recurring!=null&&recurring>=0&&nonrec>=0&&recurring+nonrec>0&&<Panel title="What is recurring revenue?" note={latest.label+" · USD millions. Reported group revenue includes a separately disclosed strategic-partnership item. This split is not a segment margin."}>
      <div className="flex h-8 overflow-hidden bg-background" aria-hidden="true"><span style={{width:recurring/(recurring+nonrec)*100+"%",background:"var(--cyan)"}}/><span style={{width:nonrec/(recurring+nonrec)*100+"%",background:"var(--amber)"}}/></div>
      <div className="space-y-2 text-sm"><p><i className="mr-2 inline-block h-2 w-2 bg-[var(--cyan)]"/>Recurring group revenue: <a href={source(latest.revenue.source)} className="font-mono underline">{money(recurring)}M</a></p><p><i className="mr-2 inline-block h-2 w-2 bg-amber"/>Non-recurring: <span className="font-mono">{money(nonrec)}M ({pct(nonrec/(recurring+nonrec)*100)})</span></p><p className="text-muted">Total: {money(recurring+nonrec)}M</p></div>
    </Panel>}
  </section>;
}

export function CapacityVisuals() {
  const categories = [{key:"contractedOrPlanned",label:"Planned / contracted",color:"var(--amber)"},{key:"operational",label:"Operational",color:"var(--cyan)"},{key:"energized",label:"Energized",color:"var(--good)"}] as const;
  const sites = centers.sites.filter(s=>categories.some(c=>s.mw[c.key].value!=null));
  return <Panel title="Capacity by site, not a fleet total" note="Disclosed MW, compared on a common scale. Categories can overlap within or across sites; do not add them. Missing means not disclosed, not zero. Labels preserve disclosed floors.">
    <Bars groups={sites.map(s=>({label:s.name,bars:categories.map(c=>({label:c.label,color:c.color,value:s.mw[c.key].value,display:s.mw[c.key].label?.startsWith(">")?s.mw[c.key].label:undefined,href:centers.sources[s.mw[c.key].source]?.url}))}))} format={n=>num(n)+" MW"}/>
  </Panel>;
}

export function GuidanceVisuals() {
  const selected = ["revenue-fy-2026","revenue-2027","capex-2026","capex-2027"].flatMap(id=>{const item=guidance.items.find(g=>g.id===id);return item?[item]:[];});
  const power=guidance.items.find(g=>g.id==="contracted-power-2026");
  return <section aria-label="Guidance in context" className="grid min-w-0 gap-4 lg:grid-cols-2">
    <Panel title="Revenue versus investment plans" note="Latest company guidance ranges in USD billions, not actual results. The $40–45B 2027 CapEx bar is not all 2027 delivery cost: about $30–35B is for the ~1 GW added in 2027 and about $10B is owned sites for 2028. Point estimates have matching endpoints.">
      <Bars groups={selected.flatMap(item=>{const r=latestRevision(item);return r.low==null||r.change==="replaced"?[]:[{label:item.title,bars:[{label:"Low",value:r.low/1000,color:"var(--cyan)",href:guidance.sources[r.source]?.url},{label:"High",value:(r.high??r.low)/1000,color:"var(--good)",href:guidance.sources[r.source]?.url}]}];})} format={n=>money(n)+"B"}/>
    </Panel>
    {power&&<Panel title="How contracted-power guidance evolved" note="Company revisions for year-end 2026 contracted power. Open-ended targets retain their published labels; bars show numerical floors, not actual delivered capacity.">
      <Bars groups={power.revisions.map((r,i)=>({label:r.date+" · "+r.change+" #"+(i+1),bars:[{label:"Target",value:r.low,display:r.label,href:guidance.sources[r.source]?.url,color:"var(--cyan)"}]}))} format={n=>num(n)+" MW"}/>
    </Panel>}
  </section>;
}
