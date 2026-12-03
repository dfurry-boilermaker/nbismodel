import { FinancialVisuals } from "@/components/model-visuals";
import { CapitalStructure } from "@/components/capital-structure";
import { MetricValue, SourceA } from "@/components/metric-value";
import { financials } from "@/lib/load";
import type { Metric } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

export const metadata = {
  alternates: { canonical: "/financials" }, title: "Financials — Nebius model" };

const COLUMNS: { key: "revenue" | "adjustedEbitda" | "netIncome" | "capex" | "cash"; label: string }[] = [
  { key: "revenue", label: "Revenue" },
  { key: "adjustedEbitda", label: "Adj. EBITDA" },
  { key: "netIncome", label: "Net income" },
  { key: "capex", label: "Capex" },
  { key: "cash", label: "Cash" },
];

export default function FinancialsPage() {
  const sources = financials.sources;
  const quarters = [...financials.quarters].sort((a, b) => b.periodEnd.localeCompare(a.periodEnd));
  return (
    <div className="min-w-0 space-y-8">
      <header>
        <div className="eyebrow">/ 01 / Reported results</div>
        <h1 className="text-3xl font-semibold text-accent">Reported financials</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
          USD millions; CapEx is a cash outflow. Figures link to filings, with original values retained when later releases recast a quarter. The useful-life extension reduced Q3 depreciation by $43.1M, affecting earnings comparability.
        </p>
        <p className="mt-2 text-sm">
          <SourceA source="ir" sources={sources}>All releases on nebius.com/financials</SourceA>
          {" · "}
          <SourceA source="edgar" sources={sources}>EDGAR, CIK {financials.cik}</SourceA>
        </p>
      </header>

      <FinancialVisuals />

      <div className="hidden overflow-x-auto rounded-xl border border-line lg:block">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-panel text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Quarter</th>
              {COLUMNS.map((column) => (
                <th key={column.key} className="px-3 py-2 font-medium">{column.label}</th>
              ))}
              <th className="px-3 py-2 font-medium">Debt</th>
              <th className="px-3 py-2 font-medium">ARR</th>
            </tr>
          </thead>
          <tbody>
            {quarters.map((quarter) => (
              <tr key={quarter.id} className="border-t border-line align-top">
                <td className="px-3 py-3">
                  <div className="font-medium">{quarter.label}</div>
                  <div className="whitespace-nowrap text-xs text-muted">Ended {quarter.periodEnd}</div>
                </td>
                {COLUMNS.map((column) => (
                  <td key={column.key} className="px-3 py-3 font-mono text-[13px]">
                    <MetricValue metric={quarter[column.key]} sources={sources} />
                  </td>
                ))}
                <td className="px-3 py-3 font-mono text-[13px]">
                  <Debt quarterDebt={quarter.debtCurrent} quarterLong={quarter.debtNonCurrent} sources={sources} />
                </td>
                <td className="px-3 py-3 font-mono text-[13px]">
                  <MetricValue metric={quarter.arr} sources={sources} digits={0} />
                  {quarter.arr?.value != null && quarter.arr.note?.includes("floor") ? (
                    <span className="mt-0.5 block font-sans text-[11px] text-muted">Floor, not an exact ARR.</span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section aria-label="Quarterly financial figures" className="space-y-3 lg:hidden">
        {quarters.map((quarter, index) => (
          <details key={quarter.id} open={index === 0} className="border border-line bg-panel p-3">
            <summary className="font-medium">{quarter.label}</summary>
            <p className="mt-1 text-xs text-muted">Ended {quarter.periodEnd}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-4 text-sm">
              {COLUMNS.map((column) => (
                <div key={column.key} className="min-w-0">
                  <dt className="text-xs text-muted">{column.label}</dt>
                  <dd className="font-mono"><MetricValue metric={quarter[column.key]} sources={sources} /></dd>
                </div>
              ))}
              <div className="min-w-0">
                <dt className="text-xs text-muted">ARR</dt>
                <dd className="font-mono"><MetricValue metric={quarter.arr} sources={sources} digits={0} /></dd>
                {quarter.arr?.value != null && quarter.arr.note?.includes("floor") ? <p className="text-[11px] text-muted">Floor, not an exact ARR.</p> : null}
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted">Current debt</dt>
                <dd className="font-mono"><MetricValue metric={quarter.debtCurrent} sources={sources} /></dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted">Long-term debt</dt>
                <dd className="font-mono"><MetricValue metric={quarter.debtNonCurrent} sources={sources} /></dd>
              </div>
            </dl>
          </details>
        ))}
      </section>

      <details className="space-y-3 border border-line p-4">
        <summary className="text-lg">Quarter notes and segment detail</summary>
        {quarters.map((quarter) => (
          <article key={quarter.id} className="rounded-lg border border-line p-3 text-sm">
            <h3 className="font-medium">{quarter.label}</h3>
            {quarter.scopeNote ? <p className="mt-1 text-muted">{quarter.scopeNote}</p> : null}
            <ul className="mt-2 space-y-1">
              {quarter.segmentRevenue.map((row) => (
                <li key={row.name}>
                  {row.name}: <MetricValue metric={row.metric} sources={sources} />
                  {row.metric.note ? <span className="text-muted"> — {row.metric.note}</span> : null}
                </li>
              ))}
              {quarter.other.map((row) => (
                <li key={row.label}>
                  {row.label}: <MetricValue metric={row.metric} sources={sources} />
                  {row.metric.basis ? <span className="text-muted"> — {row.metric.basis}</span> : null}
                  {row.metric.note ? <span className="text-muted"> {row.metric.note}</span> : null}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </details>

      <details className="border border-line p-4">
        <summary className="text-lg">{financials.annual.label}</summary>
        <p className="mt-1 text-sm text-muted">
          <SourceA source={financials.annual.source} sources={sources}>
            {sources[financials.annual.source]?.title}
          </SourceA>
          . Blank cells were not a clean number in that filing.
        </p>
        <div className="mt-3 hidden overflow-x-auto rounded-xl border border-line md:block">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-panel text-xs uppercase tracking-wide text-muted">
              <tr>
                {["Line", "2023", "2024", "2025"].map((heading) => (
                  <th key={heading} className="px-3 py-2 font-medium">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {financials.annual.rows.map((row) => (
                <tr key={row.line} className="border-t border-line">
                  <td className="px-3 py-2">
                    {row.line}
                    {row.note ? <span className="mt-1 block text-xs text-muted">{row.note}</span> : null}
                  </td>
                  {(["y2023", "y2024", "y2025"] as const).map((year) => (
                    <td key={year} className="px-3 py-2 font-mono">
                      {row[year] == null ? (
                        <span className="text-amber">—</span>
                      ) : (
                        <SourceA source={financials.annual.source} sources={sources}>
                          {formatNumber(row[year] as number, 1)}
                        </SourceA>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 divide-y divide-line border border-line md:hidden">
          {financials.annual.rows.map((row) => (
            <article key={row.line} className="min-w-0 p-3">
              <h3 className="text-sm font-medium leading-snug">{row.line}</h3>
              <dl className="mt-3 grid grid-cols-3 gap-2">
                {(["y2023", "y2024", "y2025"] as const).map((year) => (
                  <div key={year} className="min-w-0">
                    <dt className="mb-1 font-mono text-[11px] text-muted">{year.slice(1)}</dt>
                    <dd className={`break-words font-mono text-xs tabular-nums sm:text-sm ${year === "y2025" ? "font-semibold" : ""}`}>
                      {row[year] == null ? <span className="text-amber" aria-label="Not available">—</span> : (
                        <SourceA source={financials.annual.source} sources={sources}>
                          {formatNumber(row[year] as number, 1)}
                        </SourceA>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              {row.note ? <p className="mt-2 text-xs leading-relaxed text-muted">{row.note}</p> : null}
            </article>
          ))}
        </div>
      </details>
      <section id="funding" className="scroll-mt-24 max-w-3xl space-y-2 text-sm leading-6 text-muted">
        <h2 className="text-lg font-medium text-foreground">2027 funding bridge</h2>
        <p>
          At the December 1, 2026 BofA Securities Leveraged Finance Conference, management
          described the $40–45 billion 2027 CapEx plan as about $30–35 billion for the roughly
          1 GW added in 2027 and about $10 billion for owned data centers that deliver in 2028.
          Expected cash cover is $17–20 billion of customer prepayments, which management said
          is not a ceiling, plus more than $10 billion of repeatable asset-backed financing.
          That program repeats the $775 million summer 2026 refinancing of an investment-grade
          contract across more than $40 billion of Meta and Microsoft contracts. The Meta
          piece was described as about $27 billion over five years: $12 billion of dedicated
          capacity and up to $15 billion of purchase commitment at pre-agreed prices. Blended
          portfolio cash cost was described as mid-single-digit. The rest of the plan is the
          $7.4 billion balance-sheet cash position, operating cash flow and opportunistic
          corporate financing.{" "}
          <a className="underline" href="https://stockanalysis.com/stocks/nbis/transcripts/821452-the-bofa-securities-leveraged-finance-conference/">Conference transcript</a>.
        </p>
      </section>
      <details className="border border-line p-4"><summary className="text-lg">Debt instruments and share dilution</summary><div className="mt-4"><CapitalStructure /></div></details>
    </div>
  );
}

function Debt({
  quarterDebt,
  quarterLong,
  sources,
}: {
  quarterDebt: Metric | null;
  quarterLong: Metric | null;
  sources: typeof financials.sources;
}) {
  return (
    <div>
      <div>Current <MetricValue metric={quarterDebt} sources={sources} /></div>
      <div>Long <MetricValue metric={quarterLong} sources={sources} /></div>
    </div>
  );
}
