import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const load = async (path) => {
  const { outputFiles: [bundle] } = await build({
    entryPoints: [fileURLToPath(new URL(path, import.meta.url))], bundle: true, format: "esm", write: false,
  });
  return import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));
};
const { scopeCssToResumeRoot } = await load("../src/lib/resume-templates/utils.ts");
const { renderTemplate, TEMPLATES } = await load("../src/lib/resume-templates/index.ts");

const out = scopeCssToResumeRoot(".page { padding: 40px; } @media print { @page { margin: 1mm; } html, body { margin: 0; } .page { padding: 0; } }");
assert.match(out, /@media print \{[\s\S]*\.resume-root \.page \{ padding: 0; \}/, "print rules must be as specific as screen rules");
assert.match(out, /html, \.resume-root, body/, "print rules for html/body must still reach the document");
assert.match(out, /@page \{ margin: 1mm; \}/, "@page must pass through unchanged");

const data = {
  candidate_info: { name: "A", email: "a@example.com", phone: "1", linkedin: "", portfolio: "" },
  resume: { summary: "s", projects: [], education: [], skills: [],
    experiences: [{ role: "r", company: "c", location: "", startDate: "2020", endDate: "2021", bullets: ["b"] }] },
};
for (const slug of Object.keys(TEMPLATES)) {
  const html = renderTemplate(slug, data);
  assert.match(html, /\.section-title \{ break-after: avoid;/, `${slug}: headings can be stranded`);
  assert.match(html, /\.exp-block \{ break-inside: auto;/, `${slug}: long entries cannot split`);
}
console.log("PASS print rules are scoped and every template shares the page-break policy");
