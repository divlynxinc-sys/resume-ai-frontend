import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

const all = Array.from({ length: 58 }, (_, i) => ({ id: i + 1, title: `Resume ${String(i).padStart(2, "0")}`, updated_at: new Date().toISOString(), status: "draft" }));

await withApp(
  (method, path, url) => {
    if (path !== "/resumes" || method !== "GET") return;
    const q = (url.searchParams.get("q") || "").toLowerCase();
    const hits = all.filter((r) => r.title.toLowerCase().includes(q));
    const offset = Number(url.searchParams.get("offset") || 0);
    return { body: { items: hits.slice(offset, offset + Number(url.searchParams.get("limit") || 50)), total: hits.length } };
  },
  async ({ page, go, text, click, sleep }) => {
    await go("/my-resumes");
    assert.doesNotMatch(await text(), /Resume 57/);
    await click("Load more (8 left)");
    await sleep(800);
    assert.match(await text(), /Resume 57/, "the last resume is unreachable");
    assert.doesNotMatch(await text(), /Load more/);
    await page.type('input[placeholder^="Search resumes"]', "Resume 55");
    await sleep(1200);
    assert.match(await text(), /Resume 55/);
    assert.doesNotMatch(await text(), /Resume 01/);
  },
);
console.log("PASS all resumes reachable by load more and server search");
