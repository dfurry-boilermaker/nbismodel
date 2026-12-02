import { sourceOf } from "@/lib/load";

export const metadata = { title: "Methodology — Nebius model" };

export default function MethodologyPage() {
  const filing = sourceOf("edgar");
  const report = sourceOf("f20-2025");
  return (
    <div className="max-w-3xl space-y-6 text-sm leading-7">
      <div className="eyebrow">/ 06 / Research notes</div>
        <h1 className="text-3xl font-semibold text-accent">Methodology and sources</h1>
      <p>
        Nebius Group N.V. is CIK 0001513845, file number 001-35173. It is a Dutch foreign
        private issuer. The periodic reports are Form 20-F, not Form 10-K. Quarterly results
        are furnished on Form 6-K, not Form 10-Q. The{" "}
        <a href={filing?.url}>EDGAR company page</a> is the filing index. The current annual
        report used for segments and stakes is the{" "}
        <a href={report?.url}>Form 20-F for the year ended December 31, 2025</a>, filed
        April 30, 2026. A May 22, 2026 Form 20-F/A only added a clawback-policy exhibit.
      </p>
      <p>
        Quarterly numbers are taken from the earnings-release PDFs linked on{" "}
        <a href="https://nebius.com/financials">nebius.com/financials</a>, cross-checked so
        that the four 2025 quarters of revenue, adjusted EBITDA, and net income sum to the
        full-year figures in the Q4 2025 release ($529.8 million, $(64.9) million, and $29.0
        million). From the second quarter of 2025, Toloka is a discontinued operation. Later
        releases recast earlier quarters. Where the first release differs, both numbers are
        kept and the later one is the primary figure.
      </p>
      <h2 className="text-lg font-medium text-foreground">Guidance status</h2>
      <p>
        A guidance item is a dated revision with a low, a high, or both, and a period end.
        The score uses only the latest revision. If that revision replaces the target, the
        status is superseded. If the company moved the schedule and the new date has not
        arrived, the status is behind. If the period has ended and the actual is above the
        top of the range, or more than 2% above a point target, the status is beat. Inside
        the range, or at or above a minimum, is met. Below the floor is missed. If the period
        ended and no number was disclosed, the status is undisclosed. Otherwise it is open,
        including when the only actual is a year-to-date figure and the year is not over.
        The site does not mark a year &quot;on track&quot; by extrapolating the latest quarter.
      </p>
      <h2 className="text-lg font-medium text-foreground">What was not copied in</h2>
      <p>
        A November 11, 2025 earnings-call remark that 2025 capex was raised from about $2
        billion to about $5 billion, and a full-year 2025 revenue range of $500–550 million,
        show up in secondary transcripts. They were not in the shareholder-letter text
        extracted for this version, so they are not in the tracker. Actual 2025 capex of
        $4,066 million and revenue of $529.8 million are on the financials page, from the
        earnings release.         A third-party transcript of the November 12, 2026 call reports $3.0–3.2 billion.
        That transcript was not filed with the SEC. The letter remains the filed source and
        says the low end of $3.0–3.4 billion. Both are described below. GPU counts, other than the company&apos;s own
        &quot;up to 60,000 H100-equivalent&quot; capacity remark about Finland, were not scored.
      </p>
      <h2 className="text-lg font-medium text-foreground">Prices</h2>
      <p>
        Token Factory prices come from the public catalog at tokenfactory.nebius.com, which
        robots.txt allows. GPU rates come from the markdown form of the compute pricing
        document, which the docs site allows. OpenRouter prices come from the public models
        API and each model&apos;s endpoints API. Prompt prices there are USD per token; the
        page multiplies by one million for display. History files append a snapshot only when
        the fetch script is run again. One snapshot cannot show a trend.
      </p>
      <h2 className="text-lg font-medium text-foreground">Not investment advice</h2>
      <p>
        The models are scenario arithmetic under stated assumptions. The overview headline is the
        one-year unlevered DCF roll. It is not a price target, a guarantee, a rating, or investment advice, and the site is not an offer to buy
        or sell any security. Data may be wrong. The values follow from the stated assumptions. Many of those
        assumptions are uncertain. Small changes move the result a lot. The authors may hold
        positions in Nebius Group N.V. or related securities and may trade them without notice.
        The site is not affiliated with Nebius Group N.V.
      </p>
      <h2 className="text-lg font-medium text-foreground">Prices</h2>
      <p>
        Closing price entered manually as of the date shown; not live; may be out of date.
        The close used beside the model and for the scenario issue-price discount is $103.64 as of 2026-12-01. It is not used
        to compute the headline value. The discount date of the present-value model remains 2026-11-24. The overview shows scenario arithmetic benchmarked against publicly reported sell-side research and a secondary CoreWeave cross-check.
      </p>
      <h2 id="price-target" className="scroll-mt-24 text-lg font-medium text-foreground">12-month DCF scenario</h2>
      <p>The headline November 2027 figure is a one-year roll of the unlevered DCF. Cash flows that fall before 2027-11-24 are taken out of enterprise value, the remainder is compounded by the case discount rate for one year, and the result is bridged with today’s capital structure and today’s share count. That roll does not sell stock. In model 4.5.0 the bear roll is about $57, the base about $200 and the bull about $602. Weights are 35% bear, 45% base and 20% bull. They are subjective, not measured probabilities. The 35/45/20 average of the roll is about $230. Because every case is positive, the floored and raw averages match.</p>
      <p>The FY2028 EBITDA bridge remains on the page as a cross-check, not as the headline. It is modeled FY2028 adjusted EBITDA times a scenario multiple, plus projected unrestricted cash and non-core stakes, less debt, year-end 2027 deferred revenue and other claims, divided by economic diluted shares. Deducting deferred revenue keeps customer prepayments from being counted both as cash and inside capitalized FY2028 EBITDA. The page also shows the same bridge before that deduction. In 4.5.0 that cross-check is about $10 bear, $27 base and $263 bull.</p>
      <p>Primary external reference: public coverage of Morgan Stanley&apos;s November 2026 NBIS research reported a $144 Equal-weight figure based on 6× FY2028E EBITDA of approximately $13.3B and 2027 year-end net debt, with $70/$400 bear/bull endpoints (<a href="https://www.gmt8press.com/content/detail/452076" className="underline">November 13 report</a>). Earlier reports described a $126 figure and a long-dated EV/FCF framework (<a href="https://www.xxquant.com/en/institution/institutional-research/6e98799966228fbf524f1c2de3b662e2" className="underline">May 5 summary</a>). We have not accessed proprietary notes; these are secondary reports, not independently licensed bank data. Our 5.5×/6×/8× assumptions reflect downside competition, central execution and a higher multiple, respectively; they are not Morgan Stanley&apos;s scenario multiples. The CoreWeave cross-check is about 4.17×. It uses the <a href="https://www.sec.gov/Archives/edgar/data/1769628/000176962826000461/coreweave3q26earningspress.htm" className="underline">Q3 2026 earnings release</a>: 559 million weighted-average basic shares, debt, finance leases, unrestricted cash and marketable securities, times a manually entered December 1, 2026 close of $51.03. The FY2027 EBITDA denominator is an external consensus input, not a filing figure and not company guidance. It is not a direct FY2028 comparison.</p>
      <p>Near-term scenario revenue deliberately differs from the long-term cohort DCF. FY2027 and FY2028 revenue equal annual average revenue-eligible MW × utilization × modeled full-use revenue per MW, plus $40M annual non-core revenue. These capacity assumptions are calibrated to guidance and deployment timing, not a site census. FY2027 average MW is 520/550/620; FY2028 is 950/1,100/1,450. Utilization is 85%/92%/92%; annual full-use yield is $22M/$25M/$27.5M per MW. Those utilization and yield figures belong to the EBITDA-bridge cross-check, not to the DCF roll. The <a href="https://www.sec.gov/Archives/edgar/data/1513845/000110465926126008/tm2629571d1_ex99-2.htm" className="underline">Q3 shareholder letter</a> gives $12–13B preliminary FY2027 revenue, new-deal ACV/MW above $25M, $17–20B expected customer prepayments and $40–45B capex. The December 1, 2026 BofA conference split the capex: about $30–35B for the ~1 GW added in 2027 and about $10B for owned sites delivering in 2028. New-deal ACV is not the fleet-wide recognized yield. In 4.5.0 the bear DCF uses the base margin path, so the EBITDA-bridge margins are 45.4%/47.7% bear, 45.4%/47.7% base and 50.4%/52.7% bull. The bear bridge is lower because the capacity case is smaller and 2027 capex in that financing snapshot is $20B, not because the margin rate is lower. The 2028 figure is the midpoint of the 2027 margin and the steady-state margin. These are estimates, not management margin guidance. The November 26 capacity revision assumes faster monetization of planned capacity in FY2028 in the base and bull cases, with no incremental Palantir revenue added on top of the MW model. The partnership is preferred rather than exclusive; conversion into paying production workloads remains unproven. The <a href="https://www.sec.gov/Archives/edgar/data/1513845/000110465926105749/tm2624958d1_ex99-1.htm" className="underline">September 8 partnership filing</a> and <a href="https://www.sec.gov/Archives/edgar/data/1321655/000132165526000045/a2026q3ex991pressrelease.htm" className="underline">Palantir Q3 results</a> are context for that capacity choice, not a numerical probability.</p>
      <p>What still differs on purpose: scenario revenue uses average revenue-eligible megawatts rather than the cohort engine; the bear scenario turns off the DCF&apos;s customer-loss stress; prepayment and asset-backed-financing shares can differ from the DCF case; and the 5.5×/6×/8× multiples are scenario choices rather than a cash-flow result. The DCF&apos;s roughly $36B FY2028 base is an aggressive long-duration capacity sensitivity, not the 12-month revenue case. A 20% EBITDA haircut and one-turn multiple reduction hold financing fixed; actual dilution can worsen.</p>
      <p>The FY2027 year-end financing snapshot proxies November 2027. No further note conversion is assumed before the snapshot; economic if-converted classification is solved at the scenario value using carrying claims, not the present-day DCF. This is not a prediction of legal conversion timing or settlement. A proposed issue price starts from the December 1 close of $103.64 less a 20% bear, 10% base, or 0% bull discount. If that price is above the scenario&apos;s own per-share output, the sale is modeled at the output. If the output is not positive, no sale is included and the cash shortfall remains. The headline 12-month scenario is that one-year roll of unlevered enterprise value, bridged with today&apos;s capital structure and today&apos;s share count. It does not run the cash-floor stock sale. The EBITDA bridge is the cross-check. Negative equity is floored at zero for display; the raw figure is shown beside it. No arbitrary positive floor is imposed. EBITDA excludes GPU refresh, so multiples can overstate value when replacement capex is high. The model is not a fresh balance sheet, and excludes undrawn facilities and unverified subsequent financing.</p>
      <h2 className="text-lg font-medium text-foreground">Raw and floored values</h2>
      <p>
        Each case is shown floored at $0, beside the raw result. A negative raw value means
        the projected cash flows do not cover the obligations and the investment under that
        case. The weighted figure on the page is the weighted average of the floored values.
        The weighted average of the raw values is shown next to it. The headline does not
        clamp the terminal value. A memo shows the bear if that terminal value is clamped at zero.
      </p>
      <h2 className="text-lg font-medium text-foreground">Margin and capacity</h2>
      <p>
        The 2026 group guide is an adjusted EBITDA margin of about 40% (shareholder letter,
        November 12, 2026), and that figure includes Avride and TripleTen. The AI-cloud segment
        printed about 50% in the second quarter of 2026 and 53.2% in the third quarter. The
        third-quarter print includes about $325 million of non-recurring partnership revenue.
        In model 4.5.0 the bear uses the base margin path. Fourth-quarter 2026 margins are 35.3%, 35.3%, and 40%. For 2027 they are
        45.4%, 45.4%, and 50.4%. From 2029 they are 50%, 50%, and 55%. 2028 is the midpoint
        between 2027 and that steady state. The bear downside is the 1,800 MW cap and the curtailed 2027 check, not a second margin collapse. These paths are estimates built from the reported prints.
      </p>
      <p>
        2026 capex in the letter is about $27 billion. 2027 capex is $40–45 billion. At the
        December 1, 2026 BofA Securities Leveraged Finance Conference, management split that
        plan: about $30–35 billion supports the roughly 1 GW added in 2027, and about $10 billion
        is owned data centers for 2028 delivery, where the company controls the pace of the
        investment. The model’s pre-build credit is cumulative capex through 2027 above the
        all-in cost of megawatts energized by year-end 2027. Base and bull credits are about
        $9.6 billion and $10.3 billion. The bear spends $20 billion in 2027, enough to fund
        1,450 MW after capex already spent and about zero further pre-build, instead of the
        old $45 billion check against that smaller fleet. From 2028 the model uses $36, $35, and $31.5 million
        per energized IT megawatt in the bear, base and bull. Seventy percent of that is treated as servers and network,
        refreshed after five years. The other 30% is shell and power, over 15 years. Third-party
        benchmarks, not company figures, put a similar all-in cost near $35 million (Bernstein,
        about November 2025), $37.9 million (Samaritan Research), and $40.3 million (Scotiabank,
        via secondary reports).
      </p>
      <p>
        On the December 1, 2026 BofA conference, management said core one-to-three-year AI cloud
        payback had compressed from two to three years, to 1 year 10 months in the second quarter,
        to 1 year 7 months in the third quarter, on a revenue basis, and sooner on a cash basis
        after prepayments. The company is now selling five-year AI cloud contracts. Weighted-average
        contract duration is above one year today and, on capacity already sold, above two years
        by year-end 2027. Owned-rack and owned-data-center margin benefits are expected from the
        second half of 2027 and to scale in 2028, when owned capacity exceeds 75% of new capacity
        brought online. That path is what management tied to pre-tax breakeven by the end of 2027.
        The disclosed 19-month figure covers opex and capex on a revenue basis. The model&apos;s deal-level payback,
        using the server-and-network slice and a contribution margin, is 24.2 months in the bear,
        20.3 months in the base, and 14.8 months in the bull. The base is about 7% longer than
        19 months. The fleet-wide all-in payback is longer because it includes utilization, the
        group margin, and owned shell and power.
      </p>
      <h2 className="text-lg font-medium text-foreground">Financing and dilution</h2>
      <p>
        The company expects prepayments and asset-backed financing to cover 75–85% of 2027
        capex. At the December 1 conference, management put 2027 customer prepayments at
        $17–20 billion and said that range is not a ceiling: it moves with pricing, duration
        and prepayment volume, and not at the expense of price. They also expect more than
        $10 billion of repeatable asset-backed financing in 2027, extending the $775 million
        summer 2026 refinancing of an investment-grade contract across more than $40 billion
        of Meta and Microsoft contracts. The Meta arrangement described there is about $27 billion
        over five years: $12 billion of dedicated capacity plus up to $15 billion of purchase
        commitment, with Meta obligated to buy remaining capacity at pre-agreed prices, which
        management said provides investment-grade backing for financing cloud capacity. Blended
        portfolio cash cost of financing was described as mid-single-digit. The balance of the
        plan is the $7.4 billion of balance-sheet cash, operating cash flow and opportunistic
        corporate financing. In the third quarter, prepayments on new deals covered more than 100% of the
        associated capex. The present-value DCF does not depend on issuing new shares. The EBITDA-bridge cross-check may, but only at or below its own output. Prepayments
        enter free cash flow only as the change in deferred revenue. The opening
        current deferred revenue is released from the fourth quarter of 2026 through
        the third quarter of 2027. The opening non-current balance, $7,963.7 million,
        is released evenly from the fourth quarter of 2027 through the third quarter
        of 2031 in every case. New prepayments still use a case-specific recognition
        length. A non-cash financing
        component, estimated at 5% of the average deferred-revenue balance, is deducted because
        the contract rates are on a revenue-recognition basis. Secured draws, coupons, and new
        equity are in a separate panel. Convertible notes count as shares when the model value
        times the conversion shares exceeds carrying value. The June 2029 and June 2031 notes
        are treated as shares in every case. Restricted stock units are included. Options use
        the treasury method at a $90.18 strike.
      </p>
      <h2 className="text-lg font-medium text-foreground">Customer concentration</h2>
      <p>
        In the third quarter of 2026, three customers were 33%, 22%, and 15% of revenue. One
        customer was 75% of receivables. The filings do not name them. Model 4.4.0 idled 100 MW
        tied to slipped New Jersey tranches and then removed 15% of bear revenue. Version 4.5.0
        does not. At the December 1, 2026 BofA conference, management said the company had
        navigated more than 40 phases in 2026, including bringing Bloom Energy into New Jersey,
        and that delays were weeks to a few months rather than structural, with buffers already
        in the 2027 guide. Stacking a customer-loss stress on a fleet that never grows past
        1,800 MW wiped equity out even after capex was curtailed. The bear now keeps the
        smaller fleet and the curtailed check, and it does not assume a lost top customer.
        The model still does not stress the 22% customer separately, and it does not model receivables or credit losses.
      </p>
      <h2 className="text-lg font-medium text-foreground">Letter and call</h2>
      <p>
        The shareholder letter and earnings release filed on November 12, 2026 say 2026 revenue
        at the low end of $3.0–3.4 billion. On the earnings call the same day, a third-party
        transcript reports $3.0–3.2 billion. No transcript was filed with the SEC. The model
        does not force either range. Its 2026 engine is about $3.04 billion in the base. Its
        2027 engine is about $13.14 billion with no manual haircut. That sits above the $12–13 billion preliminary outlook and inside a band of 25% either side of $12 billion. A lower-capacity sensitivity scales the megawatt path by 0.62 from 2027; it is not the base case. Annualized run-rate revenue above $7
        billion moved from December 2026 to February 2027. The model does not use that run rate
        as an input.
      </p>
      <h2 className="text-lg font-medium text-foreground">Megawatts</h2>
      <p>
        Contracted power was more than 4 GW on November 12, 2026, with 5 GW expected by year-end.
        Connected power was last guided at 800 MW to 1 GW for year-end 2026 and was not restated
        in the third-quarter letter. Active power, the only census, was about 170 MW at
        December 31, 2025. The company has not said whether those figures are IT load or
        facility load. The model path is energized IT megawatts. Billing starts two quarters
        after energization.         The first three quarters of 2026, 315, 460, and 605 MW, are a
        straight-line estimate from 170 MW to the base year-end path, not a disclosed census.
        Base energized capacity in 2031 and 2032, 5,200 MW and 5,500 MW, is an estimate
        and is not covered by a disclosed contract.
      </p>
      <h2 className="text-lg font-medium text-foreground">Weights</h2>
      <p>
        The weights are 35% bear, 45% base, and 20% bull. They were set before the results
        were used to change them. Version 4.3.0 reversed them after the fact; 4.4.0 restores
        the earlier weights. They are not a market probability. Each case is shown on its own.
      </p>
      <h2 className="text-lg font-medium text-foreground">Change log</h2>
      <p>Earlier versions are not comparable with this one. They were replaced after review.</p>
      <ul className="list-disc space-y-2 pl-5">
        <li>4.5.0, 2026-12-02. The 12-month headline is the one-year unlevered DCF roll: about $57 bear, $200 base and $602 bull, against the December 1 close of $103.64. The FY2028 EBITDA bridge (about $10 / $27 / $263) is a cross-check. The bear no longer spends $45B against a 1,800 MW fleet. 2027 bear capex is $20B, with no further pre-build, consistent with management&apos;s December 1 split of the $40–45B plan into about $30–35B for 2027 delivery and about $10B of owned-site spend for 2028. Price decline is 3.5% against a 3% cost decline, the vintage step is 22%, and the all-in cost is $36M per MW. Present value is about $3 bear, $96 base and $488 bull. Base and bull are unchanged from 4.4.0.</li>
        <li>4.4.0, 2026-12-02. Removed the manual 5% FY2027 base revenue haircut, restoring an untuned base of about $96 a share. Restored weights to 35% bear, 45% base and 20% bull. The 12-month scenario deducts year-end 2027 deferred revenue, uses the DCF margin path, and does not sell equity above its own output. The separate DCF row is a one-year unlevered roll on today&apos;s shares. The hand-entered close is the December 1, 2026 close of $103.64.</li>
        <li>4.3.0, 2026-11-26. Reweighted the scenarios to 20/45/35 and increased FY2028 revenue-eligible MW in the base and bull scenario cases; no change to the bear, FY2027 assumptions, or valuation multiples. Added a source-linked sovereign AI thesis. The weight change is reversed in 4.4.0.</li>
        <li>4.2.0, 2026-11-26. Introduced separate scenario cases using annual revenue-eligible capacity, company pricing and funding disclosures, a 6× FY2028 EBITDA base anchor and externally reported Morgan Stanley estimates. Separate DCF stress preserved.</li>
        <li>4.1.0, 2026-11-26. Calibrated base FY2027 revenue, standardized the 12-month scenario using a reconstructed peer multiple, and added financing, conversion and sensitivity assumptions. The 5% FY2027 haircut from this version is removed in 4.4.0.</li>
        <li>4.0.0, 2026-11-24. Rebuilt the valuation: financing-neutral cash flow with no share issuance in the headline; a megawatt, utilization, and cohort-price engine with a two-quarter billing lag; prepayments as working capital net of a non-cash financing component; servers and network at 70% of capex; deal payback set next to the disclosed 19 months; price and cost declines on the same start-year index; a customer-concentration stress in the bear; weights 35/45/20. Version 3.1.0, commit 7ba4a47, is superseded.</li>
        <li>3.1.0, 2026-11-24, commit 7ba4a47. Moved share issuance out of the headline. Superseded by 4.0.0.</li>
        <li>3.0.0, 2026-11-24, commit 9424660. Cohort engine and a financing projection. Superseded.</li>
        <li>2.3.0, 2026-11-24, commit 99656b3. Recalibrated. Superseded.</li>
        <li>2.2.0, 2026-11-24, commit 1073b1d. Recalibrated. Superseded.</li>
        <li>2.1.0, 2026-11-24, commit 6e5a408. Rebuilt. Superseded.</li>
        <li>2.0.0, 2026-11-24, commit 4656fb3. Q3 2026 figures sourced. Superseded.</li>
      </ul>
      <h2 className="text-lg font-medium text-foreground">Satellite images</h2>
      <p>
        Images are 10 m crops of public Copernicus Sentinel-2 scenes. Contains modified
        Copernicus Sentinel data 2024–2026, processed from the Microsoft Planetary Computer
        mirror. Each frame on the data-centers page carries the same credit and its acquisition
        date. Frames are refreshed at most monthly. They are not a construction survey.
      </p>
      <h2 className="text-lg font-medium text-foreground">Refresh jobs</h2>
      <p>
        scripts/fetch-openrouter.mjs, fetch-token-factory.mjs, and fetch-gpu-pricing.mjs update
        public price JSON on a daily schedule. scripts/fetch_satellite.py searches Sentinel-2 at most monthly. Daily closes are entered manually in a dated snapshot; no live quote feed is configured. Figures from SEC filings are entered by hand. The site
        does not request EDGAR automatically.
      </p>
    </div>
  );
}
