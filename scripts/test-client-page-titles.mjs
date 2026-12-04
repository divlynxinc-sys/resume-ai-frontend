import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

await withApp(() => undefined, async ({ page, go }) => {
  await page.evaluateOnNewDocument(() => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
  });
  await go("/");
  await page.waitForFunction(() => document.title.includes("AI Resume Builder"));
  for (const [path, title] of [
    ["/pricing", "Pricing — Jobsynk AI"],
    ["/terms", "Terms of Service — Jobsynk AI"],
    ["/login", "Sign in — Jobsynk AI"],
    ["/unknown", "Page not found — Jobsynk AI"],
  ]) {
    await page.evaluate((destination) => window.dispatchEvent(new CustomEvent("navigate-to", {
      detail: { path: destination },
    })), path);
    await page.waitForFunction((expected) => document.title === expected, {}, title);
    assert.equal(new URL(page.url()).pathname, path);
  }
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("navigate-to", {
    detail: { path: "/blog/federal-resume-two-page-limit-2026" },
  })));
  await page.waitForFunction(() => document.title.includes("Federal Resume"));
});

console.log("PASS client navigation updates page titles and keeps article metadata");
