import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

// Letters of any script must reach the export request and the saved file name.
const title = "\u0633\u064a\u0631\u0629 Jos\u00e9 \u7b80\u5386: v2/final";
const expected = "\u0633\u064a\u0631\u0629 Jos\u00e9 \u7b80\u5386 v2final.pdf";
const resume = { id: 7, title, updated_at: new Date().toISOString(), status: "draft", content: { info: { full_name: "A" }, experience: [], education: [], skills: [], summary: "", job_description: {}, custom: {} } };

await withApp(
  (method, path) => {
    if (path === "/resumes/7") return { body: resume };
    if (path === "/dashboard/recent-activity") return { body: [{ resume_id: 7, id: 7, title, updated_at: resume.updated_at, action: "edited" }] };
    if (path === "/resumes") return { body: { items: [resume], total: 1 } };
  },
  async ({ page, go, calls, sleep }) => {
    await go("/dashboard");
    await page.evaluate((title) => {
      window.__saved = [];
      HTMLAnchorElement.prototype.click = function () { if (this.download) window.__saved.push(this.download); };
      const row = [...document.querySelectorAll("div")].reverse()
        .find((d) => d.innerText?.includes(title) && d.querySelectorAll("button").length >= 3);
      row.querySelectorAll("button")[1].click();
    }, title);
    await sleep(1500);
    const sent = calls.find((c) => c.path === "/resumes/export/pdf");
    assert.ok(sent, "no export request");
    assert.equal(JSON.parse(sent.body).filename, expected);
    assert.deepEqual(await page.evaluate(() => window.__saved), [expected]);
  },
);
console.log("PASS non-Latin resume titles keep their letters in downloads");
