import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

/** A minimal valid PDF with `n` blank A4 pages. */
function pdf(n) {
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${n} /Kids [${Array.from({ length: n }, (_, i) => `${i + 3} 0 R`).join(" ")}] >>`,
    ...Array.from({ length: n }, () => "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] >>")];
  let out = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => { const at = out.length; out += `${i + 1} 0 obj\n${body}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  return Buffer.from(`${out}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
}
const resume = { id: 7, title: "Mine", status: "draft", updated_at: "2026-12-01T10:00:00Z",
  content: { info: { full_name: "Jamie Lee" }, experience: [], education: [], skills: [], summary: "Summary", job_description: {}, custom: {} } };
let fail = true;

await withApp(
  async (method, path, url, request) => {
    if (path === "/resumes/7") return { body: resume };
    if (path !== "/resumes/export/pdf") return;
    if (fail) {
      await request.respond({ status: 429, headers: { "Retry-After": "3" }, contentType: "application/json",
        body: JSON.stringify({ detail: { message: "Too many exports. Please wait a moment and try again." } }) });
      return new Promise(() => {});
    }
    await request.respond({ status: 200, contentType: "application/pdf", body: pdf(3) });
    return new Promise(() => {}); // already answered with binary
  },
  async ({ page, go, click, calls, sleep, text }) => {
    const exports = () => calls.filter((c) => c.path === "/resumes/export/pdf").length;
    await go("/resumes?id=7");
    await click("View all pages");
    await page.waitForSelector('[role="alert"] button:disabled');
    assert.match(await text(), /Too many exports/);
    assert.equal(exports(), 1);
    fail = false;
    await page.waitForSelector('[role="alert"] button:enabled');
    await click("Try again");
    await page.waitForFunction(() => document.body.innerText.includes("3 pages, exactly as downloaded"), { timeout: 30000 });
    assert.equal(await page.$$eval("[role=dialog] canvas", (c) => c.length), 3);
    assert.match(JSON.parse(calls.findLast((c) => c.path === "/resumes/export/pdf").body).html, /Jamie Lee/);
    await page.keyboard.press("Escape");
    await sleep(300);
    assert.equal(await page.$("[role=dialog] canvas"), null, "Escape must close the preview");
    const before = exports();
    await click("View all pages");
    await page.waitForFunction(() => document.querySelectorAll("[role=dialog] canvas").length === 3, { timeout: 30000 });
    assert.equal(exports(), before, "unchanged content must not spend another export");
    await page.keyboard.press("Escape");
    await click("Download");
    await click("Download as PDF");
    await sleep(300);
    assert.equal(exports(), before, "downloading the previewed PDF must not spend another export");
  },
);
console.log("PASS every exported page can be previewed");
