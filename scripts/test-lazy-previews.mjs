import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

// My Resumes fetches a card's content only when the card comes near the screen, and only once.
const stamp = new Date().toISOString();
const items = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, title: `Resume ${i + 1}`, updated_at: stamp, status: "draft" }));
const content = (id) => ({ info: { full_name: `Person ${id}` }, experience: [], education: [], skills: [], summary: "", job_description: {}, custom: {} });

await withApp(
  (method, path, url) => {
    const one = path.match(/^\/resumes\/(\d+)$/);
    if (one) return { body: { ...items[one[1] - 1], template_id: null, content: content(one[1]), created_at: stamp } };
    if (path === "/resumes") {
      const offset = Number(url.searchParams.get("offset") || 0), limit = Number(url.searchParams.get("limit") || 50);
      return { body: { items: items.slice(offset, offset + limit), total: items.length } };
    }
  },
  async ({ page, go, calls, sleep }) => {
    const fetched = () => calls.filter((c) => c.method === "GET" && /^\/resumes\/\d+$/.test(c.path)).map((c) => c.path);
    const rendered = () => page.evaluate(() => [...document.querySelectorAll('iframe[title="Resume preview"]')]
      .filter((f) => f.style.display === "block").length);
    await go("/my-resumes");
    await sleep(1500);
    const cards = await page.evaluate(() => document.querySelectorAll('iframe[title="Resume preview"]').length);
    const first = fetched().length;
    assert.ok(cards >= 20, `only ${cards} cards`);
    assert.ok(first > 0 && first <= 12, `${first} requests before scrolling`);
    assert.equal(await rendered(), first, "a visible card did not render");

    for (let i = 0; i < 40; i++) {
      await page.mouse.wheel({ deltaY: 500 });
      await sleep(150);
    }
    await sleep(2000);
    const all = fetched();
    const total = await page.evaluate(() => document.querySelectorAll('iframe[title="Resume preview"]').length);
    assert.equal(new Set(all).size, total, "some cards never loaded");
    assert.equal(all.length, new Set(all).size, "a card was fetched twice");
    assert.equal(await rendered(), total);

    for (let i = 0; i < 40; i++) await page.mouse.wheel({ deltaY: -500 });
    await sleep(1200);
    assert.equal(fetched().length, all.length, "scrolling back fetched again");
  },
);
console.log("PASS resume previews load as cards come into view");
