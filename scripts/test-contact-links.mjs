import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const { outputFiles: [bundle] } = await build({
  entryPoints: [fileURLToPath(new URL("../src/lib/resume-templates/index.ts", import.meta.url))],
  bundle: true, format: "esm", write: false,
});
const { renderTemplate } = await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));

const data = (linkedin, portfolio) => ({
  candidate_info: { name: "A", email: "a@example.com", phone: "1", linkedin, portfolio },
  resume: { summary: "", experiences: [], projects: [], education: [], skills: [] },
});
for (const slug of ["classic-professional", "creative-bold", "modern-minimal", "left-sidebar"]) {
  for (const [typed, href] of [
    ["https://www.linkedin.com/in/a", "https://www.linkedin.com/in/a"],
    ["http://a.dev", "http://a.dev"],
    ["linkedin.com/in/a", "https://linkedin.com/in/a"],
  ]) {
    const html = renderTemplate(slug, data(typed, ""));
    assert.ok(html.includes(`<a href="${href}">${typed}</a>`), `${slug}: ${typed} did not link to ${href}`);
    assert.ok(!/https?:\/\/https?/.test(html), `${slug}: doubled scheme`);
  }
  assert.ok(!renderTemplate(slug, data('"><script>', "")).includes('"><script>'), `${slug}: unescaped link`);
}
console.log("PASS contact links resolve with or without a scheme");
