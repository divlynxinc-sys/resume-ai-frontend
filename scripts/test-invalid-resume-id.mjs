import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

await withApp(() => undefined, async ({ go, text, calls }) => {
  for (const id of ["abc", "0", "-1", "1.5", ""]) {
    await go(`/resumes?id=${id}`);
    assert.match(await text(), /start from scratch/i, `?id=${id} opened a dead editor`);
  }
  assert.ok(!calls.some((c) => /^\/resumes\/(abc|0|-1|1\.5)/.test(c.path)), "an invalid id was requested");
});
console.log("PASS invalid resume ids open the start dialog");
