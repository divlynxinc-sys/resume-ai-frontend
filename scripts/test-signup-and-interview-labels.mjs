import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

await withApp((method, route) => {
  if (method === "GET" && route === "/settings/account/summary") {
    return { body: { current_plan: "Monthly", credits_remaining: 0 } };
  }
}, async ({ page, go }) => {
  const network = await page.createCDPSession();
  await network.send("Network.enable");
  await network.send("Network.setBlockedURLs", { urls: ["*accounts.google.com/gsi/client*"] });
  await page.evaluateOnNewDocument(() => {
    if (window.top !== window) return;
    window.turnstile = {
      render(_element, options) {
        queueMicrotask(() => options.callback("local-test-challenge"));
        return "fixture";
      },
      remove() {},
    };
    if (location.pathname === "/signup") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
    } else {
      localStorage.setItem("accessToken", "test-access");
      localStorage.setItem("refreshToken", "test-refresh");
    }
  });
  await go("/signup");
  await page.waitForSelector("#signup-first-name");
  const fields = await page.$$eval("main input:not([type=hidden])", (inputs) =>
    inputs.filter((input) => input.labels?.length === 1).map((input) => input.labels[0].textContent.trim()));
  assert.deepEqual(fields, ["First Name", "Last Name", "Email address", "Password", "Confirm Password"]);
  assert.equal(await page.$$eval('main button[aria-controls]', (buttons) =>
    buttons.filter((button) => button.tabIndex === 0 && button.getAttribute("aria-label")).length), 2);
  assert.equal(await page.$eval('a[href="/privacy"]', (link) => link.textContent.trim()), "Privacy Policy");
  for (const [placeholder, value] of [
    ["First Name", "Local"], ["Last Name", "Tester"], ["Email Address", "local@example.com"],
    ["Password", "LocalFixture7!"], ["Confirm Password", "LocalFixture7!"],
  ]) {
    const selector = `input[placeholder="${placeholder}"]`;
    await page.focus(selector);
    await page.waitForFunction((inputSelector) => !document.querySelector(inputSelector).readOnly, {}, selector);
    await page.type(selector, value);
  }
  const submit = await page.waitForFunction(() => [...document.querySelectorAll("button")]
    .find((button) => !button.disabled && button.innerText.trim() === "Create Account"));
  await submit.asElement().click();
  await page.waitForSelector('input[inputmode="numeric"]');
  assert.deepEqual(await page.$$eval('input[inputmode="numeric"]', (inputs) =>
    inputs.map((input) => input.getAttribute("aria-label"))),
  Array.from({ length: 6 }, (_, index) => `Verification code digit ${index + 1} of 6`));

  await go("/qa-answers");
  await page.waitForSelector("#qa-company");
  assert.equal(await page.$$eval("main input:not([type=hidden]), main textarea, main select", (controls) =>
    controls.filter((control) => !control.labels?.length && !control.getAttribute("aria-label")).length), 0);
});

console.log("PASS signup and Interview Answers fields have associated accessible names");
