# OpenRouter token data: scope and availability

Documentation checked on December 3, 2026. This is a blocker report as well as the cache contract.

## Nebius provider history is blocked

The requested reference is the **Tokens processed on OpenRouter** chart on the [Nebius Token Factory provider page](https://openrouter.ai/provider/nebius). It represents traffic routed through that provider, stacked by model. We have not verified a documented public API that returns the historical `(UTC date, provider, model, raw tokens)` series behind that chart. The site therefore reports Nebius routed volume, model mix, growth and period totals as **unavailable**.

Evidence from OpenRouter's own documentation:

| Source | Available data | Why it does not supply Nebius-wide history |
| --- | --- | --- |
| [Daily rankings API](https://openrouter.ai/docs/api/api-reference/datasets/daily-token-totals-for-top-50-models) | Top 50 models per UTC day plus an aggregated `other` row; `total_tokens = prompt_tokens + completion_tokens` | Row key is `(date, model_permaslug)`. Documented filters include period, modality, context, category and language, but no routing provider. |
| [Providers API](https://openrouter.ai/docs/api/api-reference/providers/list-all-providers) | Provider name, slug, location and policy URLs | No historical token series. |
| [Model endpoints API](https://openrouter.ai/docs/api/api-reference/endpoints/list-all-endpoints-for-a-model) | Provider availability, prices and recent operational metrics | Throughput is a rate, not daily token volume. Model availability does not establish who routed that model's traffic. |
| [User activity API](https://openrouter.ai/docs/api/api-reference/analytics/get-user-activity-grouped-by-endpoint) | Authenticated account/workspace activity grouped by endpoint for 30 completed UTC days; management key required | This is account activity, not all traffic handled by Nebius. We do not fetch or publish it. |
| [API reference index](https://openrouter.ai/docs/_llms/api-reference.txt), [Data API guide](https://openrouter.ai/docs/cookbook/administration/data-api) | Published public dataset contracts | No verified public provider daily-history contract was found in these sources. This is a finding about the documentation reviewed, not a claim that no private/export data exists. |

No guessed provider filter, internal website endpoint, screenshot digitization, synthetic history, or model-catalog attribution is used. To unblock the requested chart, obtain a documented provider-level API or a licensed, dated provider export from OpenRouter with provider identity, token definition, UTC day boundaries, completeness and revision semantics. Validate that contract before adding any provider observations.

## Supported chart

The shipped stacked chart is explicitly **all-provider public OpenRouter traffic**, not Nebius traffic. It uses the existing rankings cache, with 7/30/90-day views. The eight models with the largest sum of *individually observed* counts in the selected window receive separate colors; remaining named models and the source's `other` bucket complete every observed stack. No individual value is assigned to a model absent from a day's top 50: the inspector says unknown, and its traffic cannot be separated from `other`. Never filter the current Nebius catalog and relabel those totals as Nebius usage.

Days end at the most recently completed UTC calendar day, including after a cached deployment becomes stale. Missing days have a baseline marker and no bar; zero observations remain actual zero observations. Trailing 7/30-day totals, 7-day moving average and week-over-week growth require complete calendar periods. Growth is unavailable when the prior total is zero. Counts do not measure spend, revenue, paid tokens, Token Factory's direct traffic, or GPU utilization. Tokenizers differ between providers.

## Cache and request budget

`node scripts/fetch-openrouter-usage.mjs` runs in the existing daily GitHub Actions workflow. Only that step receives the existing `OPENROUTER_API_KEY` repository secret. There is no frontend key, runtime OpenRouter request, paid model call, or inference health check. The `usage_only` workflow input permits a branch-scoped data refresh for verification without refreshing other feeds.

- One allowlisted GET to `/api/v1/datasets/rankings-daily` per attempted refresh, with explicit completed-day UTC start/end bounds and `period=day`. No pagination, redirects or automatic request retries. Successful same-UTC-day reruns use the cache. At the normal daily schedule this is about 365 authenticated dataset calls per year; failed/manual retries can add calls. Website visitor volume adds none.
- The [Data API guide](https://openrouter.ai/docs/cookbook/administration/data-api) specifies 30 requests/minute per key and 500/day per account. The documentation reviewed does not specify a per-dataset-request charge. This implementation makes no inference calls and adds no inference spend; it does not verify billing, change the existing $100 annual cap, or promise that future provider pricing cannot change. Keep that cap in place.
- Every response is validated before publication: calendar dates, exact requested window, decimal integer strings, unique day/model keys, at most 50 models, and 50 models whenever an `other` row is present. Empty, malformed, HTTP-error, timeout and redirect responses preserve the previous file. Raw response bodies and exception text are never logged.
- Schema 2 stores integer counts as decimal strings, sums with `BigInt`, retains `other` explicitly, and saves source `as_of`, resolved bounds and version with each observed day. Floating point is used only for chart coordinates, the average line and percentage growth. The exact inspector and period totals use integer arithmetic.
- Overlapping days replace previous observations (including genuine source corrections), not append duplicates. A missing response day preserves any previously cached observation and its original metadata; no new observation is invented. Keep the latest 365 calendar days, with gaps intact. Write to a temporary file then atomically rename it, so a failure cannot truncate the good cache. Workflow concurrency and bounded Git rebase/push retries protect publication; a merge conflict fails rather than choosing data silently.
- The existing schema 1 cache remains readable. Only safe numeric integers are migrated; its unnamed remainder is exactly `total - sum(named models)`. Its missing per-day metadata remains null and is labeled legacy. We do not invent source metadata. The next successful API refresh replaces overlapping legacy days with source decimal strings and metadata.

Attribution is displayed next to the chart: `Source: OpenRouter (openrouter.ai/rankings), as of <meta.as_of>. Licensed under CC BY 4.0.` The inspector also displays each day's own source metadata, so retained older observations are identifiable.

## Verification

Run `npm run test:usage`, `npm run validate` and `npm run build`. The token suite checks exact counts beyond JavaScript's safe integer range, scope rejection, source validation, duplicate/invalid dates, missing and zero behavior, stack reconciliation, complete-period calculations, cache retention, corrections, idempotency, failure preservation and secret-safe errors. Browser checks cover desktop and mobile window selection, date inspection, keyboard/touch behavior, empty history, missing days and stale coverage.
