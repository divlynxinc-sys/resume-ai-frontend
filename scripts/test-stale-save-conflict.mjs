import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

const resume = (id, summary = "Saved summary") => ({
  id, title: "Mine", status: "draft", template_id: null, created_at: "2026-12-01T09:00:00Z", updated_at: "2026-12-01T10:00:00Z",
  content: { info: {}, experience: [], education: [], skills: [], summary, job_description: {}, custom: {} },
});
const typeSummary = async (page, click, sleep, value) => {
  await click("Summary");
  await sleep(300);
  const boxes = await page.$$("textarea");
  await boxes.at(-1).click({ count: 3 });
  await boxes.at(-1).type(value);
};

let stale = false;
await withApp(
  (method, path) => {
    if (method === "PATCH" && stale) return { status: 409, body: { detail: { code: "resume_conflict", message: "changed" } } };
    if (method === "PATCH") return { body: { updated_at: "2026-12-01T10:05:00Z" } };
    if (path === "/resumes/7") return { body: resume(7) };
  },
  async ({ page, go, click, calls, sleep, text }) => {
    const bases = () => calls.filter((c) => c.method === "PATCH").map((c) => c.query.get("base_updated_at"));
    await go("/resumes?id=7");
    await typeSummary(page, click, sleep, "First edit");
    await click("Save & Next");
    await sleep(800);
    await typeSummary(page, click, sleep, "Second edit");
    stale = true;
    await click("Save & Next");
    await sleep(800);
    assert.deepEqual(bases(), ["2026-12-01T10:00:00Z", "2026-12-01T10:05:00Z"]);
    assert.match(await text(), /changed somewhere else/);
    const boxes = await page.$$("textarea");
    assert.equal(await boxes.at(-1).evaluate((b) => b.value), "Second edit", "the unsaved edit must stay on screen");
    await click("Load latest version");
    await sleep(2000);
    assert.doesNotMatch(await text(), /changed somewhere else/);
  },
);
console.log("PASS a stale editor is told, and keeps its text until it reloads");
