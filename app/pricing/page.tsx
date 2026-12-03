import { SpotCharts, UsageCharts, FactoryCharts, RouterCharts } from "@/components/pricing-dashboard";
import Link from "next/link";

export const metadata = {
  alternates: { canonical: "/pricing" }, title: "Pricing — Nebius model" };

const CARDS = [
  { href: "/pricing/openrouter", title: "OpenRouter model prices" },
  { href: "/pricing/token-factory", title: "Token Factory catalog" },
  { href: "/pricing/gpu", title: "GPU-hour prices" },
  { href: "/pricing/holdings", title: "Other businesses and stakes" },
];

export default function PricingPage() {
  return (
    <div className="space-y-6">
      <header>
        <div className="eyebrow">/ 04 / Product economics</div>
        <h1 className="text-3xl font-semibold text-accent">Token traffic and GPU prices</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
          Follow public token demand and regional GPU spot prices. Current model prices and published rates are available on the product pages below.
        </p>
      </header>
      <nav aria-label="Pricing data pages" className="flex flex-wrap gap-2 text-sm">
        {CARDS.map(card=><Link key={card.href} href={card.href} className="border border-line px-3 py-2 text-muted hover:text-foreground">{card.title}</Link>)}
      </nav>
      <UsageCharts />
      <SpotCharts />
      <Link className="inline-block text-sm text-cyan underline" href="/pricing/gpu">View all regional GPU quotes and published rates</Link>
      <FactoryCharts heading="Token Factory price changes"/>
      <RouterCharts heading="OpenRouter price changes"/>

    </div>
  );
}
