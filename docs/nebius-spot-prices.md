# Nebius regional spot GPU prices

Sources checked December 3, 2026:

- [Nebius spot-price page supplied by the user](https://nebius.com/spot-prices?historyGpus=B300&historyRange=7d&period=7d).
- [Official guide: current and historical spot prices](https://docs.nebius.com/signup-billing/spot-prices).
- [Published service contract](https://github.com/nebius/api/blob/main/nebius/billing/v1alpha1/spot_price_service.proto).
- [Compute list-price document](https://docs.nebius.com/compute/resources/pricing).

The page links to the official guide, which documents public REST endpoints requiring no authentication:

| Endpoint | Coverage |
| --- | --- |
| `GET https://api.nebius.cloud/billing/v1alpha1/spot-price` | One current quote per SKU (GPU platform and region), with the effective time, USD value, GPU-hour unit and source snapshot time. |
| `GET https://api.nebius.cloud/billing/v1alpha1/spot-price/list-series` | Up to 30 days of history, with 1-hour buckets; 15-minute buckets are limited to intervals no longer than 7 days. Pagination counts SKU series, not points. |

We use these documented endpoints directly. No website markup, private console endpoint, account token, inference API, or OpenRouter key is involved. Public discovery search did not identify the Nebius endpoints; the vendor's own linked guide and published contract supplied them. Unrelated third-party GPU indices were not used.

## What the site shows

The GPU page compares up to two GPU-region SKUs across 1-, 7- or 30-day windows. Each historical point is Nebius's `METHOD_AVG_PRICE` with `GRANULARITY_HOUR_1`: a mean of the prices in that hour, **not weighted by time**. The source timestamp marks the **end** of the bucket. We do not present it as a paid price, daily average, settlement price or continuously valid instantaneous quote. The inspector retains the source decimal string; coordinates use JavaScript numbers.

GPU tabs and a region selector lead to one hourly spot chart, with an optional comparison. Saved quotes and inspected hourly averages are labeled separately. The plot uses rounded, readable axis intervals. Windows end at the last cached completed hour, shown under the chart, so opening a daily cache later in the day does not default to an unavailable future hour. Source/cache age over 26 hours is flagged. Missing hours within the saved window remain null rather than zero; lines only join adjacent observed hours. Per-market coverage and the hourly averaging method are available under Source and coverage.

The GPU detail page keeps current quotes and effective timestamps in an expandable table. Published list rates and floors are also expandable. The overview omits those tables. The one-point daily quote chart and model-availability chart have been removed. Flat catalog histories are omitted; price-change charts require at least three observed UTC dates and a recorded value change. Existing cached history and daily quote archiving are retained. The OpenRouter token chart is unchanged.

The initial history request is aligned to completed hours and starts 719 hours before its end, safely within the API's 30-day lookback. A 30-day chart expects 720 hourly observations, so its first bucket may be missing. We do not fabricate that hour or fetch a partial hour to disguise the coverage gap. The rolling intraday cache is replaced by the latest validated source window. Separately, daily quote snapshots retain up to 365 observed days going forward, with one entry per UTC date. Those daily quotes are not reconstructed from historical hourly averages.

Published on-demand rates, advertised preemptible floors and flat L40S preemptible prices remain in the existing list-price data and charts. They are not used as regional spot quotes. No assumed ceiling is applied: current compute documentation says spot prices can exceed listed on-demand rates, while the marketing prices page contains a different ceiling statement. We retain actual API prices and keep list rates separate. A quote does not establish available capacity, utilization or realized revenue.

## Refresh and safety

Run `npm run fetch:spot`. The existing daily GitHub Actions workflow calls the same script as an independent step. Its optional `spot_only` input skips the other feeds, including OpenRouter. `usage_only` continues to skip spot pricing. No new schedule or secret is required.

Normally two public GET requests are made per successful daily refresh: current quotes and hourly series. Each endpoint permits at most 10 pages of 100 SKUs, with repeated-token detection, 30-second request deadlines and a 5 MB per-response validation limit. There are no redirects or automatic request retries. A successful same-UTC-day rerun uses the cache. Visitor traffic never calls Nebius. OpenRouter API usage and the existing $100 allowance are unaffected.

Both responses must validate before the cache is published. Checks cover identity, unique SKU IDs, USD/GPU-hour units, finite nonnegative decimal strings, source timestamps, exact hourly bucket bounds and duplicate timestamps. Source `snapshotTime` is retained (the earliest across pagination, following Nebius's documented semantics). A timeout, bad status, unsupported unit, malformed or empty response, invalid bucket, pagination loop or corrupt existing cache fails without truncating or overwriting the previous cache. Writes use a temporary file and atomic rename. Generated JSON is compact to avoid tens of thousands of formatting-only lines.

## Validation

Run `npm run test:spot`, `npm run test:usage`, `npm run test:pricing`, `npm run validate` and `npm run build`. Unit and rendering tests cover source parsing, UTC boundaries, missing versus zero prices, separate current and hourly values, exact decimal preservation, pagination, daily deduplication and retention, same-day caching, last-good preservation, catalog chart filtering and plot gaps. Browser verification covers market comparison, time-window controls, UTC inspection, narrow layouts and console errors.
