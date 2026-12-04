import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

await withApp(() => undefined, async ({ page, go }) => {
  await go("/dashboard");
  const feature = await page.waitForFunction(() => [...document.querySelectorAll("button")]
    .find((button) => button.innerText.includes("Interview Answers")));
  const trigger = feature.asElement();
  assert.equal(await trigger.evaluate((button) => button.getAttribute("aria-disabled")), null);
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector('dialog[open][aria-labelledby="upgrade-dialog-title"]');
  for (const reverse of [false, false, false, true, true]) {
    if (reverse) await page.keyboard.down("Shift");
    await page.keyboard.press("Tab");
    if (reverse) await page.keyboard.up("Shift");
    assert.equal(await page.evaluate(() => document.activeElement.closest("dialog")?.open), true);
  }
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog[open]", { hidden: true });
  assert.equal(await trigger.evaluate((button) => document.activeElement === button), true);

  await page.evaluate(() => window.dispatchEvent(new CustomEvent("usage-limit-reached", {
    detail: { feature: "qa_answers", message: "Fixture limit" },
  })));
  await page.waitForSelector('dialog[open][aria-labelledby="usage-limit-dialog-title"]');
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog[open]", { hidden: true });
});

console.log("PASS plan dialogs trap focus, close with Escape, and restore the activating button");
