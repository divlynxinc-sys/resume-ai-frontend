import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const { outputFiles: [bundle] } = await build({
  stdin: {
    contents: [
      'export { uniqueSkills } from "./src/lib/resume-skills";',
      'export { blankResume, mapContentToLocal, toTemplateInput } from "./src/components/modal/resume-builder.helpers";',
      'export { resumeContentToTemplateInput } from "./src/lib/resume-export";',
    ].join("\n"),
    resolveDir: fileURLToPath(new URL("../", import.meta.url)),
  },
  define: { "import.meta.env": "{}" },
  bundle: true, format: "esm", write: false,
});
const { uniqueSkills, blankResume, mapContentToLocal, toTemplateInput, resumeContentToTemplateInput } = await import(
  "data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64")
);
const values = [" Python ", "Python", "", "react", "REACT", "C#", "C++", null];
const expected = ["Python", "react", "C#", "C++"];
assert.deepEqual(uniqueSkills(values), expected);
assert.deepEqual(uniqueSkills(["Python", "python", "SQL"]), ["Python", "SQL"]);
const content = { info: {}, skills: values, experience: [], education: [], job_description: {}, custom: {}, summary: "" };
assert.deepEqual(toTemplateInput(mapContentToLocal(content, blankResume)).resume.skills[0].skills, expected);
assert.deepEqual(resumeContentToTemplateInput(content).resume.skills[0].skills, expected);
console.log("PASS skill entry, existing drafts and exports keep the first unique spelling");
