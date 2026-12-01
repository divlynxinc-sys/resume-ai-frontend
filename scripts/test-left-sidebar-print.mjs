// Renders the Left Sidebar template in headless Chrome and checks the real PDF.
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

const data = (roles) => ({
  candidate_info: { name: "Jamie Lee", email: "jamie@example.com", phone: "1", linkedin: "", portfolio: "" },
  resume: {
    summary: "Engineer.", projects: [], education: [{ school: "NUST", degree: "BSc", field: "CS", location: "", endDate: "2019" }],
    skills: [{ category: "Skills", skills: ["Python", "SQL"] }],
    experiences: Array.from({ length: roles }, (_, i) => ({ role: `Role ${i}`, company: "C", location: "", startDate: "2020", endDate: "2021",
      bullets: Array(5).fill("Improved latency by introducing caching, query tuning and asynchronous processing across services.") })),
  },
});

const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  const pages = async (roles) => {
    await page.setContent(renderTemplate("left-sidebar", data(roles)), { waitUntil: "load" });
    const pdf = Buffer.from(await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true })).toString("latin1");
    return (pdf.match(/\/Type\s*\/Page[^s]/g) || []).length;
  };
  assert.equal(await pages(1), 1, "a short resume must fit on one page");
  assert.equal(await pages(3), 1, "three short roles must fit on one page");
  assert.ok((await pages(10)) >= 2, "a long resume must continue onto further pages");
  const html = renderTemplate("left-sidebar", data(1));
  assert.ok(!html.includes(">Resume</div>"), "stray tagline");
  assert.ok(html.indexOf("Jamie Lee</h1>") < html.indexOf("jamie@example.com"), "name must lead the sidebar");
} finally {
  await browser.close();
}
console.log("PASS Left Sidebar prints without an extra page or stray text");
