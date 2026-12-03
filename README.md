# Nebius model

A public site for [Nebius Group](https://nebius.com) (NASDAQ: NBIS). It tracks reported results against the company's own guidance, lists the data centers Nebius has described, and stores public prices for Token Factory, AI Cloud GPUs, and the models Nebius serves on OpenRouter.

It is informational. It is not investment advice. Nothing on the site is a private portfolio.

## Run it

```bash
npm install
npm run dev -- --port 3847
```

Open http://127.0.0.1:3847.

```bash
npm run validate
npm run build
npm start -- --port 3847
```

## Before pushing changes

Use one commit for interdependent model, data, UI and test updates. Run `npm ci`, `npm run validate`, `npm run build` and `npm run test:site` before pushing. CI also runs cache/input tests and the dependency advisory check. Model CI runs the validation suite and production build on pull requests into main and pushes to main; wait for **Validate and build** and the Vercel preview to pass before merging. Repository administrators should require that check on main (and ensure any automated refresh process uses a compatible pull-request flow before enforcing branch protection).

The model version is defined in `lib/dcf.ts`; the validator checks its format instead of duplicating a specific version. Keep numerical regression checks and update their expected values only when the underlying model change is intentional and reviewed.

## Where the numbers live

Curated series are JSON in `data/`. Each figure points at a source id. The source map on that file has the URL and the document date.

| File | What it is |
| --- | --- |
| `data/financials.json` | Quarters since Q3 2024, plus annual segment lines from the FY 2025 Form 20-F |
| `data/guidance.json` | Guidance revisions and the actuals they are scored against |
| `data/data-centers.json` | Sites named by Nebius, with Sentinel-2 scenes where a facility coordinate exists |
| `data/holdings.json` | Avride, TripleTen, Toloka, ClickHouse |
| `data/pricing/` | Snapshots from OpenRouter, Token Factory, and the GPU price document |
| `data/market/quotes.json` | Dated NBIS closing-price snapshot (not live) |
| `data/feeds.json` | When each feed was last updated |

Nebius is a foreign private issuer, CIK `0001513845`. It files Forms 20-F and 6-K, not Forms 10-K or 10-Q. Quarterly figures come from the earnings PDFs linked on [nebius.com/financials](https://nebius.com/financials). If a later release recast a quarter, both the later figure and the first-reported figure are stored.

Blank cells are blank because the document did not state the number. Do not fill them with an estimate.

## Add a quarter

1. Add a source entry (id, url, title, date) to `sources` in `data/financials.json`.
2. Append an object to `quarters`. Amounts are USD millions. Cash-flow capex is negative. Use `firstReported` when the new release restates an older quarter, and point `source` at the release you actually read.
3. Run `npm run validate`. The 2025 revenue, adjusted EBITDA, and net income quarters are checked against the full-year totals of 529.8, -64.9, and 29.0.

## Add a guidance item

Append to `items` in `data/guidance.json`. A revision needs a date, a label, `low` and `high` (use null when the company did not give that side), `periodEnd`, a source id, a `change` (`initial`, `raised`, `cut`, `reaffirmed`, `timing`, or `replaced`), and a note in the company's terms. Put the actual, if one exists, on `actual`. Status is computed in `lib/guidance.ts`. It is not stored, so a hand edit cannot silently mark something "on track."

## Refresh the public feeds

```bash
npm run fetch:prices
npm run fetch:spot
npm run fetch:satellite
```

`fetch:satellite` needs `gdalwarp` (`apt install gdal-bin`). Daily closes are manually verified; no live quote feed is configured.

Price scripts retain one observation per UTC day, including unchanged prices. The chart starts with the first stored observation; it does not backfill unknown historical rates.

Regional spot GPU prices use Nebius's documented public REST API, without credentials or page scraping. `fetch:spot` stores current quotes and hourly mean-price history for the available part of the last 30 days. It also retains one observed quote snapshot per UTC day for up to 365 days. The daily Actions workflow runs this independently of the other feeds and preserves the last good cache on a failed refresh. The pricing page focuses on token traffic and regional spot history. Flat catalog series and series with fewer than three observed dates are omitted; current catalog prices remain in the product tables. Daily quote snapshots are archived without a separate chart. See [spot-price data and coverage](docs/nebius-spot-prices.md). Run `npm run test:spot` and `npm run test:pricing` for cache and presentation checks.

For public token volume, set the repository Actions secret `OPENROUTER_API_KEY` (an ordinary OpenRouter API key), then run the Refresh public data workflow. The usage fetcher collects the previous 90 days of daily public rankings, retaining up to 365 days locally. It stores no API key and makes no inference calls. Source: [OpenRouter rankings](https://openrouter.ai/rankings), CC BY 4.0. This is aggregate OpenRouter demand, not Nebius-specific traffic. Local refresh: `node scripts/fetch-openrouter-usage.mjs` with the key in the environment.

The token chart now stacks the supported all-provider dataset with exact raw-count inspection, coverage and missing-day labels. Nebius-routed daily history remains unavailable pending a verified provider-level source. See [data availability and cache contract](docs/openrouter-token-data.md) for evidence, limits and the request budget. Run `npm run test:usage` for the cache and chart calculation checks.

Satellite scenes are Copernicus Sentinel-2 L2A. Search hits the public Planetary Computer STAC API and the Copernicus Data Space STAC API. Pixel download from Copernicus Data Space needs an account. `CDSE_CLIENT_ID` and `CDSE_CLIENT_SECRET` are reserved in `.env.example` and are not used yet. Crops are rendered from Planetary Computer, which mirrors the same archive. Each image is labeled with the scene acquisition time. Resolution is 10 meters.

Token Factory's robots.txt allows only the public catalog API. The GPU fetcher requests the markdown form of the docs page. OpenRouter's robots.txt allows the API.

GitHub Actions owns scheduled refreshes. Price, spot and token caches refresh daily; satellite imagery is monthly. Cached pricing is validated before publication. Vercel Cron schedules were removed because serverless invocations cannot commit the repository data. The legacy `/api/cron/[job]` handler does not refresh production data.

Copy `.env.example` to `.env.local` for local keys. `.env.local` is gitignored.

## Deploy on Vercel and point nbismodel.com at it

The domain is already registered at an outside registrar. Vercel hosts the app.

1. Push this repository to the Git host Vercel should watch.
2. Import the repository in Vercel. Framework preset: Next.js. No runtime environment variables are required for the site. `OPENROUTER_API_KEY` remains an Actions secret, never a browser or Vercel client value.
3. Deploy. The production build is `npm run build`.
4. In the Vercel project, open Domains and add `nbismodel.com` and `www.nbismodel.com`. Vercel shows the DNS records to create.
5. At the registrar, add those records. Vercel currently asks for an `A` record on the apex and a `CNAME` from `www` to `cname.vercel-dns.com`. Use the values on the Vercel screen if they differ from any example you have seen elsewhere.
6. Wait until Vercel reports the domain as valid and the certificate is issued. Avoid a registrar proxy that blocks the HTTP challenge Vercel uses for the certificate.

The GitHub Action needs permission to push.

## Models

The short-term band is a zero-drift lognormal range. The starting price is the December 1, 2026 close of $103.64, entered manually. Realized volatility is calculated from 21 dated closing prices and is about 171.2%. Implied volatility is user-entered. This is not a directional forecast.

The long-term model is version 4.5.0. Present value is unlevered free cash flow on today's shares: about $3 bear, $96 base and $488 bull. The overview headline is the one-year unlevered DCF roll, about $57 bear, $200 base and $602 bull, against the December 1, 2026 close of $103.64. It is not investment advice. Weights are 35% bear, 45% base, and 20% bull. The FY2028 EBITDA bridge, about $10 / $27 / $263, is a cross-check. Bear 2027 capex is $20 billion, with no extra pre-build; base and bull pre-build credits are about $10 billion, matching management's December 1 split of the $40–45 billion plan. The research base is about $12.69B FY2027 revenue and $25.34B FY2028 revenue. The DCF base is about $13.14B FY2027 revenue and $35.99B FY2028 revenue, above the company's $12–13B preliminary FY2027 outlook and inside a ±25% band around $12B. See the methodology page for assumptions and limitations.

### Hand-entered close

The December 1, 2026 close of $103.64 is the close shown on the overview and in the dilution panel. It is not used to compute the headline value. It is not live and may be out of date. The discount clock for the present-value model remains November 24, 2026.

## Production checks

`npm run test:site` starts the production build on a temporary local port and checks every page, internal link/anchor, canonical URL, saved image and favicon, sitemap and custom 404. It never requests refresh routes or external APIs. Run `npm run test:usage`, `npm run test:spot`, `npm run test:pricing` and `npm run test:models` for data and input behavior.

Node 22 is pinned for local/CI/deployment parity. Next 15.5.29 remains on its supported maintenance line. Dependency overrides pin patched PostCSS 8.5.34 and compatible cross-spawn 7.1.x while upstream dependencies lag; see [PostCSS advisory](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) and [cross-spawn advisory](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). `npm audit` must remain clear. Plan the Next major upgrade before the [15.x maintenance deadline](https://nextjs.org/support-policy).

The overview is a summary. Canonical financial history, guidance revisions, valuation diagnostics and pricing catalogs live on their own pages. Source/coverage caveats remain next to the relevant metrics. The OpenRouter raw-token chart is unchanged; unsupported Nebius-specific traffic estimates are not presented as sourced history.
