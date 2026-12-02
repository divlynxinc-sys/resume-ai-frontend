import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withApp } from "./ui-harness.mjs";

// Google's ad script belongs only to pages that render an ad unit.
const html = readFileSync("index.html", "utf8");
assert.ok(!html.includes("adsbygoogle.js"), "index.html loads the ad script on every page");
assert.match(html, /<meta name="google-adsense-account" content="ca-pub-\d+" \/>/, "AdSense ownership tag missing");
assert.match(readFileSync("public/ads.txt", "utf8"), /pub-\d+, DIRECT/);

const post = readFileSync("src/content/blog/new-posts.ts", "utf8").match(/slug:\s*["']([^"']+)["']/)?.[1];
const tags = (page) => page.evaluate(() => document.querySelectorAll('script[src*="adsbygoogle.js"]').length);

await withApp(
  (method, path) => {
    if (path === "/resumes") return { body: { items: [], total: 0 } };
    if (path === "/dashboard/recent-activity") return { body: [] };
  },
  async ({ page, go }) => {
    const requested = [];
    page.on("request", (r) => r.url().includes("adsbygoogle.js") && requested.push(r.url()));
    for (const route of ["/dashboard", "/account", "/resumes", "/my-resumes", "/templates", "/pricing", "/terms"]) {
      await go(route);
      assert.equal(await tags(page), 0, `ad script on ${route}`);
    }
    assert.equal(requested.length, 0);
    for (const route of ["/blog", `/blog/${post}`, "/faq"].filter((r) => !r.endsWith("undefined"))) {
      requested.length = 0;
      await go(route);
      assert.equal(await tags(page), 1, `expected exactly one ad script on ${route}`);
      assert.equal(requested.length, 1, `${route} requested it ${requested.length} times`);
    }
    // Moving between ad pages inside the app must not add it again.
    await go("/blog");
    await page.evaluate(() => document.querySelector('a[href^="/blog/"]')?.click());
    await new Promise((r) => setTimeout(r, 1200));
    assert.equal(await tags(page), 1);
  },
);
console.log("PASS the ad script loads only where ad units are");
