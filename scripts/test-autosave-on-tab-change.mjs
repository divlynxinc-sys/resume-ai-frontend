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

await withApp(
  (method, path) => path === "/resumes/7" ? { body: resume(7) } : undefined,
  async ({ page, go, click, calls, sleep, text }) => {
    const writes = () => calls.filter((c) => c.method === "PATCH");
    await go("/resumes?id=7");
    for (const tab of ["Summary", "Skills", "Experience"]) { await click(tab); await sleep(300); }
    assert.equal(writes().length, 0, "unchanged tabs must not write");
    await typeSummary(page, click, sleep, "Typed before switching");
    await click("Skills");
    await sleep(800);
    assert.equal(writes().length, 1);
    assert.equal(writes()[0].query.get("section"), "summary");
    assert.equal(JSON.parse(writes()[0].body), "Typed before switching");
    await click("Personal Info");
    await sleep(300);
    await page.type("::-p-xpath(//*[normalize-space(text())='Full Name']/following::input[1])", "Only a name");
    await click("Skills");
    await sleep(800);
    assert.equal(writes().length, 1, "an incomplete section must not be sent");
    assert.match(await text(), /Personal info is not saved yet/);
  },
);
console.log("PASS leaving a tab saves it, or says it is not saved");
