import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

const sent = [];
await withApp((method, route, _url, request) => {
  if (method === "POST" && route === "/auth/forgot-password") {
    const { turnstile_token: token } = JSON.parse(request.postData());
    assert.ok(token);
    assert.equal(sent.includes(token), false);
    sent.push(token);
    return sent.length === 2 ? { status: 503, body: { detail: "Fixture temporary error" } } : { body: {} };
  }
}, async ({ page, go, click }) => {
  await page.evaluateOnNewDocument(() => {
    let id = 0;
    window.turnstile = {
      render(_element, options) {
        id += 1;
        const token = `test-challenge-${id}`;
        queueMicrotask(() => options.callback(token));
        return token;
      },
      remove() {},
    };
  });
  await go("/forgot-password");
  await page.type("#forgot-password-email", "local@example.com");
  const ready = () => page.waitForSelector('button[type="submit"]:enabled');
  await ready();
  await click("Send reset link");
  await page.waitForFunction(() => document.body.innerText.includes("Send another link"));
  await ready();
  await click("Send another link");
  await page.waitForFunction(() => document.body.innerText.includes("Fixture temporary error"));
  await ready();
  await click("Send reset link");
  await page.waitForFunction(() => document.body.innerText.includes("Send another link"));
  assert.equal(sent.length, 3);
});

console.log("PASS successful resend and retry after failure each use a fresh Turnstile challenge");
