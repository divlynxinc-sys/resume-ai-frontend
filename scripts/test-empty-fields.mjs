// Empty dates and fields must leave nothing behind in any template.
// Needs a local Chrome/Edge (CHROME_PATH).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import puppeteer from "puppeteer-core";

const { outputFiles: [bundle] } = await build({
  entryPoints: [fileURLToPath(new URL("../src/lib/resume-templates/index.ts", import.meta.url))],
  bundle: true, format: "esm", write: false,
});
const { renderTemplate } = await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));
const chrome = [process.env.CHROME_PATH, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", "/usr/bin/google-chrome"]
  .filter(Boolean).find((p) => existsSync(p));

const SLUGS = ["classic-professional", "compact-single-column", "creative-bold", "left-sidebar", "modern-minimal"];
const role = (fields) => ({ role: "", company: "", location: "", startDate: "", endDate: "", bullets: ["Did work."], ...fields });
const school = (fields) => ({ school: "", degree: "", field: "", location: "", endDate: "", ...fields });
const resume = (experiences, education) => ({
  candidate_info: { name: "Jamie Lee", email: "jamie@example.com", phone: "1", linkedin: "", portfolio: "" },
  resume: { summary: "Engineer.", projects: [], skills: [], experiences, education },
});

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  const blocks = async (slug, data) => {
    await page.setContent(renderTemplate(slug, data), { waitUntil: "load" });
    return page.evaluate(() => ({
      text: document.body.innerText.replace(/\s+/g, " "),
      lines: [...document.querySelectorAll("[class$='-block'], .edu-item")].flatMap((e) => e.innerText.split(/\r?\n/)).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean),
    }));
  };
  const check = (slug, { lines }, label) => {
    for (const line of lines) {
      assert.doesNotMatch(line, /^[,·—–\-|]|[,·•—–|]$| - $|^in\b|\bin$/i, `${slug} ${label}: dangling "${line}"`);
      assert.doesNotMatch(line, /,\s*,|[·—–]\s*[·—–]/, `${slug} ${label}: doubled separator "${line}"`);
    }
  };

  for (const slug of SLUGS) {
    const plainDate = "Term <Spring> & 2025";
    const html = renderTemplate(slug, resume([], [school({ school: "NUST", endDate: plainDate })]));
    assert.ok(html.includes("Term &lt;Spring&gt; &amp; 2025"), `${slug}: date must be escaped`);
    assert.ok(!html.includes(plainDate), `${slug}: date must stay text in generated HTML`);

    const bare = await blocks(slug, resume(
      [role({ role: "Intern", company: "NoDates Ltd" }), role({ role: "Solo" }), role({ company: "Nameless Co" }), role({ role: "Remote", location: "Lahore" })],
      [school({ school: "NUST", degree: "BSc" }), school({ school: "LUMS", field: "Physics" }), school({ school: "Only School" }), school({ degree: "MSc" })],
    ));
    assert.doesNotMatch(bare.text, /present/i, `${slug}: printed Present for undated entries`);
    assert.doesNotMatch(bare.text, /BSc in|in Physics|undefined|null/, slug);
    for (const kept of ["Intern", "NoDates Ltd", "Solo", "Nameless Co", "Lahore", "BSc", "NUST", "Physics", "LUMS", "Only School", "MSc"]) {
      assert.ok(bare.text.toLowerCase().includes(kept.toLowerCase()), `${slug}: lost "${kept}"`);
    }
    check(slug, bare, "undated");
    const painted = await page.evaluate(() => [...document.querySelectorAll(".exp-dates, .exp-date, .edu-year")]
      .filter((e) => !e.textContent.trim() && e.getBoundingClientRect().width > 0 && getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)").length);
    assert.equal(painted, 0, `${slug}: empty date badge is drawn`);

    const dated = await blocks(slug, resume(
      [role({ role: "Dev", company: "Co", startDate: "2022-03" }), role({ role: "Old", company: "Co", endDate: "2019-12" }), role({ role: "Mid", company: "Co", startDate: "2018", endDate: "2020" })],
      [school({ school: "NUST", degree: "BSc", field: "Computer Science", endDate: "2019" }), school({ school: "X", degree: "BSc Physics", field: "Physics" })],
    ));
    assert.equal(dated.text.match(/present/gi)?.length, 1, `${slug}: only the current role is Present`);
    assert.match(dated.text, /(Mar|March) 2022 [–-] Present/i, slug);
    assert.match(dated.text, /(Dec|December) 2019/i, slug);
    assert.match(dated.text, /2018 [–-] 2020/, slug);
    assert.match(dated.text, /BSc in Computer Science/i, slug);
    assert.doesNotMatch(dated.text, /Physics in Physics/i, slug);
    check(slug, dated, "dated");
  }
} finally {
  await browser.close();
}
console.log("PASS empty dates and fields leave nothing behind in all templates");
