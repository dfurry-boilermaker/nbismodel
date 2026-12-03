#!/usr/bin/env node
// Exercise the built application without fetching external feeds or invoking refresh routes.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";

async function pages(directory = "app") {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = directory + "/" + entry.name;
    if (entry.isDirectory() && !entry.name.startsWith("[") && entry.name !== "api") result.push(...await pages(path));
    else if (entry.name === "page.tsx") result.push(directory.slice(3) || "/");
  }
  return result;
}
const portProbe = createServer();
portProbe.listen(0, "127.0.0.1");
await once(portProbe, "listening");
const port = portProbe.address().port;
await new Promise(resolve => portProbe.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], { stdio: ["ignore", "pipe", "pipe"] });
let output = "";
server.stdout.on("data", chunk => { output = (output + chunk).slice(-8000); });
server.stderr.on("data", chunk => { output = (output + chunk).slice(-8000); });
const get = path => fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error(`Preview exited: ${output}`);
    try { if ((await get("/robots.txt")).ok) { ready = true; break; } } catch { /* startup */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(ready, `Production server did not start: ${output}`);
  const routes = await pages();
  const documents = new Map();
  await Promise.all(routes.map(async route => {
    const response = await get(route);
    assert.equal(response.status, 200, route);
    const html = await response.text();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    assert.equal((visible.match(/<h1\b/g) ?? []).length, 1, `${route}: exactly one page heading`);
    assert.match(visible, /<title>[^<]+<\/title>/, `${route}: title`);
    const canonical = visible.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
    assert.ok(canonical, `${route}: canonical missing`);
    assert.equal(new URL(canonical).href, new URL(route, "https://nbismodel.com").href, `${route}: canonical`);
    assert.doesNotMatch(visible, /\b(?:NaN|Infinity|undefined)\b/, `${route}: invalid rendered values`);
    documents.set(route, visible);
  }));
  let links = 0;
  for (const [route, html] of documents) {
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(ids.length, new Set(ids).size, `${route}: duplicate IDs`);
    for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
      const url = new URL(href.replaceAll("&amp;", "&"), origin + route);
      if (url.origin !== origin) continue;
      assert.ok(documents.has(url.pathname), `${route}: missing page ${url.pathname}`);
      if (url.hash) assert.ok(documents.get(url.pathname).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `${route}: missing anchor ${url.pathname}${url.hash}`);
      links++;
    }
  }
  const missing = await get("/page-that-does-not-exist");
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /Page not found/);
  const sitemap = await (await get("/sitemap.xml")).text();
  for (const route of routes.filter(route => route !== "/disclaimer")) assert.ok(sitemap.includes(`https://nbismodel.com${route === "/" ? "/" : route}</loc>`), `Sitemap missing ${route}`);
  const centers = JSON.parse(await readFile("data/data-centers.json", "utf8"));
  const assets = new Set(["/favicon.ico", "/icon.png", "/apple-icon.png", "/favicon.png", "/world-land.svg", ...centers.sites.flatMap(site => site.scenes.map(scene => scene.file))]);
  for (const asset of assets) assert.equal((await get(asset)).status, 200, asset);
  console.log(`Production check passed: ${routes.length} pages, ${links} internal links, ${assets.size} assets, sitemap and custom 404.`);
} catch (error) {
  console.error(output);
  throw error;
} finally {
  const exited = once(server, "exit");
  server.kill("SIGTERM");
  if (server.exitCode === null) await exited;
}
