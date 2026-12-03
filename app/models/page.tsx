import { ScenarioVisuals } from "@/components/model-visuals";
import { DcfModel } from "@/components/dcf-model";
import { VolModel } from "@/components/vol-model";
import { MODEL_VERSION } from "@/lib/dcf";
import { quotes } from "@/lib/load";
import { CapitalEfficiency } from "@/components/capital-efficiency";

export const metadata = {
  alternates: { canonical: "/models" }, title: "Price models — Nebius model" };

export default function ModelsPage() {
  return (
    <div className="space-y-12">
      <header>
        <div className="eyebrow">/ 05 / Valuation tools</div>
        <h1 className="text-3xl font-semibold text-accent">Valuation models</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">Model {MODEL_VERSION}. Inspect valuation sensitivity to capacity, pricing, capital costs and financing. These tools use stated assumptions, not live market inputs.</p>
      </header>
      <section id="valuation" className="space-y-3 scroll-mt-24">
        <h2 className="text-2xl">Present-value DCF</h2>
        <p className="text-sm text-muted">Value at the discount date. The overview&apos;s one-year roll compounds remaining cash flows to a later date, so it is a different figure.</p>
        <DcfModel />
      </section>
      <details className="border border-line p-4"><summary className="text-xl">Forward revenue and EBITDA cross-check</summary><div className="mt-5"><ScenarioVisuals /></div></details>
      <section id="capital-efficiency" className="space-y-3 scroll-mt-24">
        <h2 className="text-2xl">Capital efficiency</h2>
        <CapitalEfficiency />
      </section>
      <details id="short-term" className="scroll-mt-24 border border-line p-4"><summary className="text-xl">Short-term volatility calculator</summary><div className="mt-4">
        <VolModel closes={quotes.points.map(point => point.close)} quoteAsOf={quotes.retrievedAt}/>
      </div></details>
    </div>
  );
}
