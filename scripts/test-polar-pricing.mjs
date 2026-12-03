import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

const catalog = {
  plans: [
    { slug: "weekly", price: 13.49 },
    { slug: "monthly", price: 29.99 },
    { slug: "three_months", price: 64.99 },
    { slug: "starter", price: 9.99 },
  ],
  offers: { weekly: { percent_off: 50, ends_at: null } },
};
let offline = false;

await withApp((method, path) => {
  if (method === "GET" && path === "/pricing/catalog") {
    return offline ? { status: 503, body: {} } : { body: catalog };
  }
}, async ({ page, go, text }) => {
  await go("/pricing");
  await page.waitForFunction(() => document.body.innerText.includes("$13.49"));
  assert.match(await text(), /50% off at new subscription checkout/);
  assert.doesNotMatch(await text(), /\$9\.99|offer ends|offer expires/i);
  const timer = '[role="timer"]';
  assert.equal(await page.$eval(timer, (node) => node.textContent.trim()), "7d 0h 0m");

  await page.evaluate(() => {
    const anchor = Number(localStorage.getItem("jobsynk.pricingPreviewStartedAt"));
    sessionStorage.setItem("test-pricing-anchor", String(anchor));
    Date.now = () => anchor + 3 * 24 * 60 * 60 * 1000;
  });
  await page.waitForFunction((selector) => document.querySelector(selector)?.textContent.trim() === "4d 0h 0m", {}, timer);
  await page.evaluateOnNewDocument(() => {
    const anchor = Number(sessionStorage.getItem("test-pricing-anchor"));
    if (anchor) Date.now = () => anchor + 4 * 24 * 60 * 60 * 1000;
  });
  offline = true;
  await page.reload({ waitUntil: "networkidle2" });
  await page.waitForFunction(() => document.body.innerText.includes("$12.99"));
  assert.equal(await page.$eval(timer, (node) => node.textContent.trim()), "7d 0h 0m");
  assert.doesNotMatch(await text(), /50% off at new subscription checkout/);
});

console.log("PASS pricing uses the catalog, falls back to base prices, and refreshes the preview after four days");
