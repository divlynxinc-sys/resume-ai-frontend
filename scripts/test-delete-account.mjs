import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

// Deleting an account needs the owner's password or a Google confirmation.
const me = { id: "1", name: "Test User", email: "test@example.com", role: "user", credits_remaining: 0, onboarding_completed: true };
const open = (page) => page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.innerText.trim() === "Delete Account").click());
const dialog = (page) => page.evaluate(() => {
  const d = document.querySelector("[role=dialog]");
  if (!d) return null;
  const submit = d.querySelector("button[type=submit]");
  return {
    password: Boolean(d.querySelector("input[type=password]")),
    google: d.innerText.includes("Confirm with Google"),
    submitDisabled: submit ? submit.disabled : null,
    text: d.innerText,
  };
});
const deletes = (calls) => calls.filter((c) => c.method === "DELETE" && c.path === "/settings/account");
const google = { googleCredential: "fresh-google-token" };

await withApp(
  (method, path, _url, request) => {
    if (path === "/profile/me") return { body: { ...me, has_password: true, google_linked: false } };
    if (method === "DELETE" && path === "/settings/account") {
      return JSON.parse(request.postData()).password === "right-password"
        ? { status: 200, body: {} }
        : { status: 400, body: { detail: "The password is incorrect." } };
    }
  },
  async ({ page, go, calls, sleep }) => {
    await go("/account");
    await open(page);
    await sleep(300);
    let d = await dialog(page);
    assert.deepEqual([d.password, d.google, d.submitDisabled], [true, false, true]);
    await page.keyboard.press("Enter");
    await sleep(300);
    assert.equal(deletes(calls).length, 0, "deleted without a password");

    await page.type("[role=dialog] input[type=password]", "wrong-password");
    await page.keyboard.press("Enter");
    await sleep(800);
    assert.match((await dialog(page)).text, /The password is incorrect\./);
    assert.equal(new URL(page.url()).pathname, "/account");
    assert.equal(await page.evaluate(() => localStorage.getItem("accessToken")), "test-access", "a wrong password signed the user out");

    await page.click("[role=dialog] input[type=password]", { count: 3 });
    await page.type("[role=dialog] input[type=password]", "right-password");
    await page.click("[role=dialog] button[type=submit]");
    await sleep(1500);
    assert.deepEqual(JSON.parse(deletes(calls).at(-1).body), { password: "right-password" });
    assert.equal(new URL(page.url()).pathname, "/login");
    assert.equal(await page.evaluate(() => localStorage.getItem("accessToken")), null);
  },
  google,
);

await withApp(
  (method, path) => {
    if (path === "/profile/me") return { body: { ...me, has_password: false, google_linked: true } };
    if (method === "DELETE" && path === "/settings/account") return { status: 200, body: {} };
  },
  async ({ page, go, calls, sleep }) => {
    await go("/account");
    await page.waitForFunction(() => window.google?.accounts?.oauth2, { timeout: 20000 });
    await open(page);
    await sleep(500);
    const d = await dialog(page);
    assert.deepEqual([d.password, d.google, d.submitDisabled], [false, true, null]);
    assert.equal(deletes(calls).length, 0);
    await page.evaluate(() => [...document.querySelectorAll("[role=dialog] button")].find((b) => b.innerText.includes("Google")).click());
    await sleep(1500);
    assert.deepEqual(JSON.parse(deletes(calls).at(-1).body), { google_credential: "fresh-google-token" });
    assert.equal(new URL(page.url()).pathname, "/login");
  },
  google,
);
await withApp(
  (_method, path) => {
    if (path === "/profile/me") return { body: { ...me, has_password: false, google_linked: false } };
  },
  async ({ page, go, calls }) => {
    await go("/account");
    await open(page);
    await page.waitForSelector('[role="dialog"] a[href="mailto:support@jobsynk.ai"]');
    const d = await dialog(page);
    assert.deepEqual([d.password, d.google, d.submitDisabled], [false, false, null]);
    assert.equal(deletes(calls).length, 0);
    await page.click('[role="dialog"] a[href="/forgot-password"]');
    await page.waitForSelector('#forgot-password-email');
    assert.equal(new URL(page.url()).pathname, "/forgot-password");
  },
  google,
);
console.log("PASS accounts use available proofs or receive a support path without deleting");
