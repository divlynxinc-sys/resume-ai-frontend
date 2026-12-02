import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

// When the server refuses a section as invalid, the user is told why.
const stamp = new Date().toISOString();
const content = { info: {}, experience: [], education: [], skills: [], summary: "", job_description: {}, custom: {} };
const resume = { id: 7, title: "T", template_id: null, status: "draft", content, created_at: stamp, updated_at: stamp };
const reason = "summary: String should have at most 20000 characters";
let status = 422;

await withApp(
  (method, path) => {
    if (method === "PATCH" && path === "/resumes/7/content") return { status, body: { detail: status === 422 ? reason : "upstream trace" } };
    if (path === "/resumes/7") return { body: resume };
  },
  async ({ page, go, text, click, sleep }) => {
    for (const [code, expected] of [[422, `Summary was not saved: ${reason}. Your edits are still here.`], [500, "Summary was not saved. Your edits are still here."]]) {
      status = code;
      await page.evaluate(() => localStorage.removeItem("resumeDraft:7")).catch(() => {});
      await go("/resumes?id=7");
      await click("Summary");
      await page.waitForSelector("textarea");
      const boxes = await page.$$("textarea");
      await boxes.at(-1).type("Edited " + code);
      await click("Skills");
      await sleep(1200);
      const shown = await text();
      assert.ok(shown.includes(expected), `missing: ${expected}\n${shown.slice(-400)}`);
      if (code === 500) assert.doesNotMatch(shown, /upstream trace/);
    }
  },
);
console.log("PASS a refused save says why");
