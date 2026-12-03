import { sourceOf, financials, guidance, centers, gpuPrices, tokenFactory, openRouter, quotes } from "@/lib/load";
import { CASES, MODEL_VERSION, MARKET_CLOSE, PRICE_TARGET_DATE, VALUATION_DATE, allCases, twelveMonthPriceTarget } from "@/lib/dcf";
import usage from "@/data/pricing/openrouter-usage.json";
import spot from "@/data/pricing/nebius-spot.json";
import news from "@/data/news.json";

export const metadata = {
  alternates: { canonical: "/methodology" }, title: "Methodology — Nebius model" };
const names = ["bear", "base", "bull"] as const;
const percent = (n: number) => (n * 100).toFixed(1) + "%";

export default function MethodologyPage() {
  const cases = allCases();
  const bridge = cases.map(twelveMonthPriceTarget);
  const sources: [string, string | null, string, string][] = [
    ["Reported financials", financials.retrievedAt, "Earnings releases and filings", "/financials"],
    ["Guidance assessment", guidance.asOf, "Dated company targets and stored actuals", "/guidance"],
    ["Site disclosures", centers.retrievedAt, "Company disclosures; imagery has separate acquisition dates", "/data-centers"],
    ["OpenRouter prices", openRouter.retrievedAt, "Daily saved public endpoint responses", "/pricing/openrouter"],
    ["Token Factory prices", tokenFactory.retrievedAt, "Daily saved public catalog", "/pricing/token-factory"],
    ["GPU list rates", gpuPrices.retrievedAt, "Daily saved pricing document", "/pricing/gpu"],
    ["GPU spot quotes", spot.retrievedAt, "Daily saved public spot-price API", "/pricing/gpu"],
    ["Public token traffic", usage.fetchedAt, "Daily public rankings; all providers combined", "/pricing#token-usage"],
    ["Reference market close", quotes.retrievedAt, "Manually entered; not live", "/models#short-term"],
    ["Research updates", news.asOf, "Curated; not live", "/news"],
  ];
  return <div className="min-w-0 max-w-4xl space-y-8 text-base leading-7">
    <header><div className="eyebrow">Research basis</div><h1>Methodology and sources</h1><p className="mt-3 text-muted">Reported facts, company targets and model assumptions are kept separate. Missing observations remain missing; no historical values are invented.</p></header>
    <nav aria-label="Methodology sections" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-cyan">{[["Sources and dates", "sources"], ["Guidance scoring", "guidance"], ["Valuation", "price-target"], ["Model inputs", "inputs"], ["Pricing coverage", "pricing"]].map(([label,id]) => <a className="underline" key={id} href={`#${id}`}>{label}</a>)}</nav>
    <section id="sources" className="scroll-mt-24 space-y-3"><h2 className="text-2xl">Sources and dates</h2>
      <p>Nebius is a foreign private issuer, CIK 0001513845. Annual reports are <a className="underline" href={sourceOf("f20-2025")?.url}>Form 20-F</a>; quarterly releases are furnished on Form 6-K. Figures are taken from <a className="underline" href="https://nebius.com/financials">company releases</a> and <a className="underline" href={sourceOf("edgar")?.url}>EDGAR</a>. Later recast figures take precedence, with first-reported values retained. Toloka is discontinued from Q2 2025.</p>
      <p className="text-sm text-muted">Dates below come from the saved datasets. They indicate the last stored update, not a live connection or a guarantee of completeness.</p>
      <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead><tr><th>Dataset</th><th>Stored update</th><th>Coverage</th></tr></thead><tbody>{sources.map(([label,date,note,href]) => <tr key={label} className="border-t border-line"><th scope="row" className="pr-3"><a className="underline" href={href}>{label}</a></th><td className="pr-3 font-mono">{date?.slice(0,10) ?? "Unavailable"}</td><td className="text-muted">{note}</td></tr>)}</tbody></table></div>
    </section>
    <section id="guidance" className="scroll-mt-24 space-y-3"><h2 className="text-2xl">Guidance scoring</h2>
      <p>Each status uses the latest dated company target and a comparable actual. A completed result above a range, or more than 2% above a point target, is <strong>beat</strong>. Inside a range, or at or above a minimum, is <strong>met</strong>. Below the floor after the period ends is <strong>missed</strong>. A delayed schedule is <strong>behind</strong>; a replaced target is <strong>superseded</strong>. Unfinished periods stay <strong>open</strong>; completed periods without a comparable actual are <strong>undisclosed</strong>. Interim revenue is not extrapolated to score a full year.</p>
      <p>The tracker preserves the filed letter&apos;s FY2026 revenue wording, “low end of $3.0–3.4B.” A secondary call transcript reports $3.0–3.2B; that difference is documented in the row rather than silently merged. Contracted, connected, active and energized capacity are distinct measures.</p>
    </section>
    <section id="price-target" className="scroll-mt-24 space-y-3"><h2 className="text-2xl">Two valuation dates, two different outputs</h2>
      <p>The DCF discounts unlevered free cash flow from {VALUATION_DATE} through 2035 and a terminal value. The overview rolls the remaining enterprise cash flows forward to {PRICE_TARGET_DATE}, removes cash flows before that date, and bridges to equity using today&apos;s capital structure and share count. It assumes no future stock sale. Financing execution and dilution can reduce the eventual per-share outcome.</p>
      <p>A separate FY2028 EBITDA bridge is a cross-check. It applies a scenario multiple to modeled EBITDA, adds projected cash and non-core stakes, and deducts debt, year-end 2027 deferred revenue and other claims. The deferred-revenue deduction avoids counting prepayments both as cash and capitalized future EBITDA. This bridge uses different capacity and financing assumptions from the DCF.</p>
      <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr><th>FY2028 bridge assumption</th>{names.map(n => <th className="capitalize" key={n}>{n}</th>)}</tr></thead><tbody>{[
        ["FY2027 revenue ($B)", ...bridge.map(r => (r.fy2027/1000).toFixed(2))],
        ["FY2028 revenue ($B)", ...bridge.map(r => (r.fy2028/1000).toFixed(2))],
        ["FY2028 average revenue-eligible MW", ...bridge.map(r => r.mw28.toLocaleString("en-US"))],
        ["Utilization", ...bridge.map(r => percent(r.utilization))],
        ["FY2028 EBITDA margin", ...bridge.map(r => percent(r.margin28))],
        ["EV / EBITDA", ...bridge.map(r => r.multiple.toFixed(1)+"×")],
        ["Debt and other claims ($B)", ...bridge.map(r => (r.claims/1000).toFixed(1))],
        ["New equity through 2027 ($B)", ...bridge.map(r => (r.equityIssued/1000).toFixed(1))],
        ["Economic shares (M)", ...bridge.map(r => (r.shares/1e6).toFixed(1))],
        ["Bridge value / share", ...bridge.map(r => "$"+r.target.toFixed(2))],
      ].map(([label,...values]) => <tr className="border-t border-line" key={label}><th scope="row" className="pr-3 text-muted">{label}</th>{values.map((v,i) => <td className="pr-3 font-mono" key={i}>{v}</td>)}</tr>)}</tbody></table></div>
      <p>Reference close: ${MARKET_CLOSE.value.toFixed(2)}, manually entered for {MARKET_CLOSE.asOf}. It is used for comparison and financing illustrations, not to calculate the headline DCF. Negative equity values are shown floored at zero with the raw value retained. Scenario weights are subjective judgments, not measured probabilities.</p>
    </section>
    <section id="inputs" className="scroll-mt-24 space-y-3"><h2 className="text-2xl">DCF assumptions · {MODEL_VERSION}</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead><tr><th>Input</th>{names.map(n => <th className="capitalize" key={n}>{n}</th>)}</tr></thead><tbody>{[
        ["Subjective weight", ...names.map(n => percent(CASES[n].weight))],
        ["Year-end 2027 energized IT MW", ...names.map(n => String(CASES[n].mw_ye[1]))],
        ["Fleet ceiling, MW", ...names.map(n => String(Math.max(...CASES[n].mw_ye)))],
        ["Billable utilization", ...names.map(n => percent(CASES[n].util))],
        ["New-cohort full-use annual revenue / MW ($M)", ...names.map(n => CASES[n].acv.toFixed(1))],
        ["2027 CapEx ($B)", ...names.map(n => (CASES[n].capex2027/1000).toFixed(1))],
        ["All-in cost / MW ($M)", ...names.map(n => CASES[n].allin.toFixed(1))],
        ["Annual price decline", ...names.map(n => percent(CASES[n].price_decline))],
        ["Annual cost decline", ...names.map(n => percent(CASES[n].cost_decline))],
        ["2027 EBITDA margin", ...names.map(n => percent(CASES[n].margin[2027]))],
        ["Steady EBITDA margin", ...names.map(n => percent(CASES[n].margin.ss))],
        ["Discount rate", ...names.map(n => percent(CASES[n].wacc))],
        ["Terminal growth", ...names.map(n => percent(CASES[n].g))],
      ].map(([label,...values]) => <tr className="border-t border-line" key={label}><th scope="row" className="pr-3 text-muted">{label}</th>{values.map((v,i) => <td className="pr-3 font-mono" key={i}>{v}</td>)}</tr>)}</tbody></table></div>
      <p>Billing starts two quarters after energization. Early-2026 MW are interpolated estimates, not a disclosed census. Capacity beyond disclosed commitments is a scenario assumption. The roughly $36B FY2028 DCF base is a capacity sensitivity; it is higher than the separate FY2028 EBITDA-bridge revenue case and is not company guidance.</p>
      <p>Compute and network are 70% of all-in CapEx and refresh after five years; shell and power use 15 years. Pre-build credits offset future growth spend. The bear caps 2027 CapEx at $20B and the fleet at 1,800 MW, with no additional pre-build credit. It does not separately stress loss of a major customer. Reported Q3 concentration was 33%, 22% and 15% of revenue across three unnamed customers, with one customer at 75% of receivables.</p>
      <p>Prepayments enter cash flow only through changes in deferred revenue. Opening current deferred revenue releases over Q4 2026–Q3 2027; the $7,963.7M non-current opening balance releases over Q4 2027–Q3 2031. A 5% non-cash financing component on average deferred revenue is deducted. The financing overlay separately models debt, interest and new shares; it is not part of the unlevered headline.</p>
      <p>Convertible-note treatment compares conversion shares with carrying claims; June 2029 and June 2031 notes are share-settled in every case. RSUs are included; options use the treasury method at a $90.18 strike. Future SBC issuance, financing repricing and repurchases are not independently projected. EBITDA excludes GPU replacement costs, so its multiple can overstate economic value.</p>
      <p className="text-sm text-muted">Primary operating context: <a className="underline" href="https://www.sec.gov/Archives/edgar/data/1513845/000110465926126008/tm2629571d1_ex99-2.htm">Q3 shareholder letter</a>. The <a className="underline" href="/news#bofa-credit-conference-dec2026">BofA</a> and <a className="underline" href="/news#ubs-financing-owned-sites-dec2026">UBS</a> updates distinguish management funding expectations from completed financing. Full formulas and version history are in the <a className="underline" href="https://github.com/dfurry-boilermaker/nbismodel/blob/main/lib/dcf.ts">model source</a>.</p>
    </section>
    <section id="pricing" className="scroll-mt-24 space-y-3"><h2 className="text-2xl">Pricing and token coverage</h2>
      <p>Token Factory prices come from its public catalog; OpenRouter prices come from each model&apos;s provider endpoints and are converted from dollars per token to dollars per million. Published GPU rates and advertised preemptible floors are separate from <a className="underline" href="https://docs.nebius.com/signup-billing/spot-prices">regional spot quotes</a>. Spot history contains unweighted hourly means, timestamped at the end of each hour. Daily cached quotes are not daily averages. Missing prices remain gaps, not zero.</p>
      <p>OpenRouter token rankings aggregate all providers. A reliable documented Nebius-only daily dataset has not been verified. The chart preserves the source&apos;s top-50 coverage and Other bucket; no Nebius traffic or billings are inferred from aggregate model volume. Source attribution and the CC BY 4.0 license accompany the chart.</p>
      <p>Product prices and token history refresh through GitHub Actions. Visitors read saved data and trigger no paid inference. News, filings and market closes are curated. Satellite imagery refreshes at most monthly, carries acquisition dates and Copernicus attribution, and is not a construction survey.</p>
    </section>
    <p className="border-t border-line pt-4 text-sm text-muted">Read the <a className="underline" href="/disclaimer">investment and conflict disclosure</a>. This site is independent of Nebius.</p>
  </div>;
}
