import test from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { CapitalEfficiency } from "../components/capital-efficiency";
import assert from "node:assert/strict";
import { priceBand, realizedVol } from "../lib/vol";
import { formatOptionalPerMillion } from "../lib/utils";

const input = { price: 100, annualVol: .8, horizonDays: 5, z: 1.96 };
test("volatility rejects non-finite and nonpositive inputs", () => {
  for (const key of Object.keys(input)) for (const value of [NaN, Infinity, -Infinity, -1, 0]) {
    assert.ok("error" in priceBand({ ...input, [key]: value }));
  }
});
test("extreme volatility does not render Infinity as a forecast", () => {
  assert.ok("error" in priceBand({ ...input, annualVol: 1e6 }));
});
test("a valid band is ordered and grows with the horizon", () => {
  const short = priceBand(input), long = priceBand({ ...input, horizonDays: 20 });
  assert.ok(!("error" in short) && !("error" in long));
  if (!("error" in short) && !("error" in long)) assert.ok(long.low < short.low && short.low < 100 && short.high > 100 && long.high > short.high);
});
test("realized volatility requires a valid contiguous series", () => {
  const closes = Array.from({ length: 21 }, (_, i) => 100 + i % 3);
  assert.ok(realizedVol(closes)! > 0);
  assert.equal(realizedVol(closes.slice(0, 19)), null);
  for (const bad of [0, -1, NaN, Infinity]) assert.equal(realizedVol(closes.map((v,i) => i === 10 ? bad : v)), null);
});
test("unknown endpoint prices remain unavailable while an observed zero is free", () => {
  for (const value of [null, undefined, NaN, Infinity, -1]) assert.equal(formatOptionalPerMillion(value), "Unavailable");
  assert.equal(formatOptionalPerMillion(0), "$0");
  assert.equal(formatOptionalPerMillion(.000001), "$1.00");
});

test("SVG chart tooltips hydrate as a single text node", () => {
  const markup = renderToString(createElement(CapitalEfficiency));
  const titles = [...markup.matchAll(/<title>([\s\S]*?)<\/title>/g)];
  assert.ok(titles.length > 0);
  for (const [, title] of titles) assert.doesNotMatch(title, /<!--/, "SVG title must not contain React text separators");
});
