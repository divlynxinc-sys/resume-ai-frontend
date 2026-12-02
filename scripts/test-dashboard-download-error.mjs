import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

const resume = { id: 7, title: "Export Me", updated_at: new Date().toISOString(), status: "draft", content: { info: { full_name: "A" }, experience: [], education: [], skills: [], summary: "", job_description: {}, custom: {} } };

await withApp(
  (method, path) => {
    if (path === "/resumes/export/pdf") return { status: 503, body: { detail: "PDF export is unavailable right now." } };
    if (path === "/resumes/7") return { body: resume };
    if (path === "/dashboard/recent-activity") return { body: [{ resume_id: 7, id: 7, title: "Export Me", updated_at: resume.updated_at, action: "edited" }] };
    if (path === "/resumes") return { body: { items: [resume], total: 1 } };
  },
  async ({ page, go, text, sleep }) => {
    await go("/dashboard");
    await page.evaluate(() => {
      const row = [...document.querySelectorAll("div")].reverse()
        .find((d) => d.innerText?.includes("Export Me") && d.querySelectorAll("button").length >= 3);
      row.querySelectorAll("button")[1].click();
    });
    await sleep(1500);
    assert.match(await text(), /PDF export is unavailable right now\./, "failed download showed no message");
  },
);
console.log("PASS a failed dashboard download is reported");
