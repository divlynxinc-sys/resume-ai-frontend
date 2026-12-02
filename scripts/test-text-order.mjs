// The PDF text layer (what an ATS reads) must follow the visual order: each heading before its section.
// Needs a local Chrome/Edge (CHROME_PATH).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import puppeteer from "puppeteer-core";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const { outputFiles: [bundle] } = await build({
  entryPoints: [fileURLToPath(new URL("../src/lib/resume-templates/index.ts", import.meta.url))],
  bundle: true, format: "esm", write: false,
});
const { renderTemplate } = await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));
const chrome = [process.env.CHROME_PATH, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", "/usr/bin/google-chrome"]
  .filter(Boolean).find((p) => existsSync(p));

const role = (i) => ({ role: `ROLEMARK${i}`, company: "Company", location: "", startDate: "2020", endDate: "2021", bullets: Array(8).fill("Improved latency across services with caching and query tuning.") });
const data = (roles) => ({
  candidate_info: { name: "Jamie Lee", email: "jamie@example.com", phone: "1", linkedin: "", portfolio: "" },
  resume: {
    summary: "SUMMARYMARK text.", experiences: Array.from({ length: roles }, (_, i) => role(i)),
    projects: [{ title: "PROJECTMARK", link: "", bullets: ["x"] }],
    education: [{ school: "SCHOOLMARK", degree: "BSc", field: "CS", location: "", endDate: "2019" }],
    skills: [{ category: "Tools", skills: ["SKILLMARK"] }],
  },
});

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  for (const roles of [1, 9]) {
    await page.setContent(renderTemplate("modern-minimal", data(roles)), { waitUntil: "load" });
    const bytes = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true });
    const pdf = await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      text += (await (await pdf.getPage(i)).getTextContent()).items.map((item) => item.str).join(" ") + " ";
    }
    const upper = text.toUpperCase().replace(/\s+/g, " ");
    const order = ["JAMIE LEE", "SUMMARY ", "SUMMARYMARK", "EXPERIENCE", "ROLEMARK0", `ROLEMARK${roles - 1}`, "PROJECT ", "PROJECTMARK", "EDUCATION", "SCHOOLMARK", "SKILLS", "SKILLMARK"];
    const at = order.map((mark) => upper.indexOf(mark));
    assert.ok(at.every((p) => p >= 0), `missing text: ${order.filter((_, i) => at[i] < 0)}`);
    assert.deepEqual(at, [...at].sort((a, b) => a - b), `out of order on ${pdf.numPages} page(s): ${upper.slice(0, 600)}`);
    if (roles === 9) assert.ok(pdf.numPages >= 2);
  }
  // The rule under each heading is still drawn, below the label.
  const rules = await page.evaluate(() => [...document.querySelectorAll(".section-title")].map((t) => {
    const label = t.querySelector(".section-label").getBoundingClientRect(), rule = t.querySelector(".section-rule").getBoundingClientRect();
    return rule.height >= 1 && rule.width > 500 && rule.top >= label.bottom - 1 && rule.top - label.bottom < 10;
  }));
  assert.ok(rules.length >= 5 && rules.every(Boolean), "heading rules moved");
} finally {
  await browser.close();
}
console.log("PASS Modern Minimal text follows the visual order");
