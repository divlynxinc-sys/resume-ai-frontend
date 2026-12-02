import assert from "node:assert/strict";
import { writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { withApp } from "./ui-harness.mjs";

// A resume created in the builder is put in the URL, so a reload reopens it.
const stamp = new Date().toISOString();
const blank = { info: {}, experience: [], education: [], skills: [], summary: "", job_description: {}, custom: {} };
const make = (id, content = blank) => ({ id, title: "New Resume", template_id: null, status: "draft", content, created_at: stamp, updated_at: stamp });
const uploaded = { ...blank, summary: "Parsed from the upload." };
let failCreate = false;
const api = (method, path) => {
  if (method === "POST" && path === "/resumes") return failCreate ? { status: 503, body: { detail: "down" } } : { status: 200, body: make(9) };
  if (method === "POST" && path === "/resumes/from-upload") return { status: 200, body: make(11, uploaded) };
  if (path === "/resumes/9") return { body: make(9) };
  if (path === "/resumes/11") return { body: make(11, uploaded) };
};
const creates = (calls) => calls.filter((c) => c.method === "POST" && /^\/resumes(\/from-upload)?$/.test(c.path));
const params = (page) => Object.fromEntries(new URL(page.url()).searchParams);

await withApp(api, async ({ page, go, text, click, calls, sleep }) => {
  await go("/resumes?template=classic-professional");
  await click("Start from scratch");
  await sleep(1000);
  assert.deepEqual(params(page), { template: "classic-professional", id: "9" });
  assert.equal(calls.filter((c) => c.method === "GET" && c.path === "/resumes/9").length, 0, "reloaded the resume it had just created");
  assert.doesNotMatch(await text(), /How would you like to start\?/);

  await page.reload({ waitUntil: "networkidle2" });
  await sleep(800);
  assert.doesNotMatch(await text(), /How would you like to start\?/, "reload offered to create another");
  assert.ok(calls.some((c) => c.method === "GET" && c.path === "/resumes/9"));
  assert.equal(creates(calls).length, 1);

  // The new entry replaced the old one: Back leaves the builder instead of returning to the dialog.
  const before = await page.evaluate(() => history.length);
  await go("/resumes");
  await click("Start from scratch");
  await sleep(1000);
  assert.equal(await page.evaluate(() => history.length), before + 1);
});

const file = join(tmpdir(), "qa47.pdf");
writeFileSync(file, "%PDF-1.4 test");
await withApp(api, async ({ page, go, text, click, calls, sleep }) => {
  await go("/resumes");
  await click("Build upon existing");
  await sleep(300);
  await (await page.$('input[type="file"]')).uploadFile(file);
  await sleep(300);
  await click("Continue");
  await sleep(1200);
  assert.equal(params(page).id, "11");
  await page.reload({ waitUntil: "networkidle2" });
  await sleep(800);
  assert.doesNotMatch(await text(), /How would you like to start\?/);
  assert.equal(creates(calls).length, 1);
});
rmSync(file, { force: true });

await withApp(api, async ({ page, go, text, click, sleep }) => {
  failCreate = true;
  await go("/resumes");
  await click("Start from scratch");
  await sleep(1000);
  assert.match(await text(), /How would you like to start\?/, "a failed create left a dead editor");
  assert.equal(params(page).id, undefined);
});
console.log("PASS new resumes are reopened after a reload");
