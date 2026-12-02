// Long unbroken text must wrap inside the page in every template, without shrinking the rest.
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
const long = (head, ch, n) => head + ch.repeat(n);
const URL_ = long("portfolio.example.com/", "p", 130);
const values = {
  name: long("N", "a", 70), email: long("e", "m", 60) + "@example.com", url: URL_, skill: long("S", "k", 110), role: long("R", "o", 110),
  company: long("C", "c", 110), location: long("L", "x", 90), school: long("U", "u", 110), degree: long("D", "g", 110),
  bullet: long("B", "b", 150), summary: long("https://example.com/", "s", 150), project: long("P", "j", 110), category: long("G", "y", 60), date: long("Q", "d", 45),
};
const data = (v) => ({
  candidate_info: { name: v.name, email: v.email, phone: "1", linkedin: v.url, portfolio: v.url },
  resume: {
    summary: v.summary,
    experiences: [{ role: v.role, company: v.company, location: v.location, startDate: "2020", endDate: "2021", bullets: [v.bullet] },
      { role: "Dev", company: "Co", location: "", startDate: v.date, endDate: v.date, bullets: ["x"] }],
    projects: [{ title: v.project, link: v.url, bullets: ["x"] }],
    education: [{ school: v.school, degree: v.degree, field: "CS", location: v.location, endDate: "2019" }],
    skills: [{ category: v.category, skills: [v.skill, "SQL"] }],
  },
});
const normal = data(Object.fromEntries(Object.keys(values).map((k) => [k, "Plain text"])));
normal.resume.experiences = [{ role: "Software Engineer", company: "Company", location: "Lahore, Pakistan", startDate: "2020-01", endDate: "2021-12", bullets: ["Did work."] }];

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 794, height: 1123 });
  await page.emulateMediaType("print");
  // Every piece of text must sit inside the page and inside its own column.
  const escapes = async (slug, d) => {
    await page.setContent(renderTemplate(slug, d), { waitUntil: "load" });
    return page.evaluate(() => {
      const bad = [];
      const walker = document.createTreeWalker(document.querySelector(".resume-root"), NodeFilter.SHOW_TEXT);
      for (let node; (node = walker.nextNode()); ) {
        if (!node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        let box = node.parentElement;
        while (box && getComputedStyle(box).display.startsWith("inline")) box = box.parentElement;
        const column = node.parentElement.closest(".sidebar") || document.documentElement;
        const limit = Math.min(box.getBoundingClientRect().right, column.getBoundingClientRect().right, 794);
        const right = Math.max(...[...range.getClientRects()].map((r) => r.right), 0);
        if (right > limit + 1.5) bad.push(`${node.textContent.trim().slice(0, 30)} (+${Math.round(right - limit)}px)`);
      }
      return { bad, width: document.documentElement.scrollWidth, text: document.body.innerText.replace(/\s+/g, "") };
    });
  };

  for (const slug of SLUGS) {
    const result = await escapes(slug, data(values));
    assert.deepEqual(result.bad, [], `${slug}: text leaves its column`);
    assert.ok(result.width <= 795, `${slug}: page is ${result.width}px wide, so the export would shrink it`);
    for (const [key, value] of Object.entries(values)) {
      assert.ok(result.text.toLowerCase().includes(value.replace(/\s+/g, "").toLowerCase()), `${slug}: ${key} is incomplete`);
    }
    assert.deepEqual((await escapes(slug, normal)).bad, [], slug);
    const dateLines = await page.evaluate(() =>
      [...document.querySelectorAll(".exp-dates, .exp-date")].map((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).fontSize))));
    assert.ok(dateLines.length && dateLines.every((n) => n <= 2), `${slug}: ordinary dates wrapped (${dateLines})`);
  }
} finally {
  await browser.close();
}
console.log("PASS long unbroken text wraps inside the page in all templates");
