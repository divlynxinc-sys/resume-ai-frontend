import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

// Cancelling the upload dialog returns to the start choice and creates nothing.
const writes = (calls) => calls.filter((c) => c.method !== "GET" && c.path.startsWith("/resumes"));

await withApp(
  () => undefined,
  async ({ page, go, text, click, calls, sleep }) => {
    await go("/resumes");
    for (let round = 1; round <= 3; round++) {
      await click("Build upon existing");
      await sleep(300);
      assert.match(await text(), /Upload your/i);
      if (round === 3) {
        // A chosen file is forgotten on cancel.
        await (await page.$('input[type="file"]')).uploadFile("package.json");
        await sleep(200);
      }
      await click("Cancel");
      await sleep(800);
      assert.match(await text(), /How would you like to start\?/, "start choice did not come back");
      assert.doesNotMatch(await text(), /Upload your/i);
    }
    await click("Build upon existing");
    await sleep(300);
    assert.doesNotMatch(await text(), /Please upload a PDF or DOCX file|package\.json/);
    assert.deepEqual(writes(calls).map((c) => `${c.method} ${c.path}`), []);
  },
);
console.log("PASS cancelling the upload creates nothing");
