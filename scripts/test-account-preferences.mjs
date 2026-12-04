import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

let dark = true;
await withApp((method, route, _url, request) => {
  if (route !== "/settings/preferences") return;
  if (method === "PATCH") {
    const update = JSON.parse(request.postData());
    assert.equal(typeof update.dark_mode, "boolean");
    assert.equal("theme" in update, false);
    dark = update.dark_mode;
  }
  return { body: { dark_mode: dark, email_notifications: true } };
}, async ({ page, go, calls, click }) => {
  await go("/user-profile");
  await page.waitForFunction(() => location.pathname === "/account" &&
    document.documentElement.classList.contains("dark"));
  const toggle = await page.waitForFunction(() => [...document.querySelectorAll("div")].find(
    (node) => node.textContent === "Use the darker app theme.",
  )?.parentElement?.parentElement?.querySelector("button"));
  await toggle.asElement().click();
  await click("Save Preferences");
  await page.waitForFunction(() => document.body.innerText.includes("Preferences saved."));
  assert.equal(calls.filter(({ method, path }) => method === "PATCH" && path === "/settings/preferences").length, 1);
  assert.equal(dark, false);
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  await page.reload();
  await page.waitForFunction(() => document.documentElement.classList.contains("light"));
});

console.log("PASS legacy settings URL redirects and dark_mode persists through the API");
