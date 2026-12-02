// One password rule on signup, reset and change. Needs `npm run dev` (SMOKE_BASE_URL) and Chrome/Edge.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { withApp } from "./ui-harness.mjs";

const { outputFiles: [bundle] } = await build({
  entryPoints: [fileURLToPath(new URL("../src/lib/password-policy.ts", import.meta.url))],
  bundle: true, format: "esm", write: false,
});
const { passwordProblem, passwordRules, COMMON_PASSWORDS } = await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));

// Same value as the API's test: the two copies of the list must not drift.
assert.equal(createHash("sha256").update([...COMMON_PASSWORDS].sort().join("\n")).digest("hex"), "38da829a5161a634a70a8cfcf4db1aa5b6fb07e49bd4e95d7f05cf882fba59c6");
for (const [password, reason] of [["", "blank"], ["        ", "blank"], ["short7!", "at least 8"], ["  ab    ", "at least 8"], ["AaAaAaAa", "single character"],
  ["PASSWORD123", "too common"], ["Password1!", "too common"], ["  qwerty123  ", "too common"], ["x1".repeat(65), "at most 128"], ["\u{1F600}\u{1F680}\u{1F600}\u{1F680}", "at least 8"]]) {
  assert.match(passwordProblem(password) ?? "", new RegExp(reason), JSON.stringify(password));
}
for (const password of ["correct horse battery staple", "qzmvplrt", " padded passphrase ", "\u{1F600}\u{1F680}".repeat(4), "ab".repeat(64)]) {
  assert.equal(passwordProblem(password), null, password);
  assert.ok(passwordRules.every((rule) => rule.test(password)), password);
}

const me = { id: "1", name: "Test User", email: "test@example.com", role: "user", credits_remaining: 0, onboarding_completed: true };
const fill = async (page, selector, value) => {
  await page.click(selector, { count: 3 });
  await page.type(selector, value);
};
const sent = (calls, path) => calls.filter((c) => c.method === "POST" && c.path === path);

// Reset screen: refused locally, then a server refusal is shown as itself, then success.
let refuse = true;
await withApp(
  (method, path) => {
    if (path === "/auth/reset-password") return refuse ? { status: 422, body: { detail: [{ type: "password_policy", msg: "Server says no." }] } } : { body: { message: "ok" } };
  },
  async ({ page, go, text, click, calls, sleep }) => {
    await go("/reset-password?token=abc");
    assert.match(await text(), /Common passwords are refused/);
    for (const [value, reason] of [["password123", /too common/], ["        ", /cannot be blank/]]) {
      await fill(page, "#reset-new-password", value);
      await fill(page, "#reset-confirm-password", value);
      await click("Reset password");
      await sleep(300);
      assert.match(await text(), reason);
    }
    assert.equal(sent(calls, "/auth/reset-password").length, 0);
    await fill(page, "#reset-new-password", "correct horse battery staple");
    await fill(page, "#reset-confirm-password", "correct horse battery staple");
    await click("Reset password");
    await sleep(800);
    assert.match(await text(), /Server says no\./);
    assert.doesNotMatch(await text(), /invalid or has expired/i);
    refuse = false;
    await click("Reset password");
    await sleep(800);
    assert.match(await text(), /password has been reset/i);
  },
);

// Settings: the same rule before anything is sent.
await withApp(
  (method, path) => {
    if (path === "/profile/me") return { body: me };
    if (path === "/profile/change-password") return { body: me };
  },
  async ({ page, go, text, click, calls, sleep }) => {
    await go("/account");
    assert.match(await text(), /Common passwords are refused/);
    const attempt = async (value) => {
      for (const [placeholder, v] of [["Current password", "old-password-1"], ["New password", value], ["Confirm password", value]]) {
        await fill(page, `input[placeholder="${placeholder}"]`, v);
      }
      await click("Update Password");
      await sleep(600);
    };
    await attempt("aaaaaaaa");
    assert.match(await text(), /Do not repeat a single character/);
    assert.equal(sent(calls, "/profile/change-password").length, 0);
    await attempt("correct horse battery staple");
    assert.equal(sent(calls, "/profile/change-password").length, 1);
  },
);

// Signup: composition rules are gone, weak passwords are still stopped before a code is sent.
await withApp(
  (method, path) => {
    if (path === "/profile/me") return { status: 401, body: { detail: "no" } };
  },
  async ({ page, go, text, sleep }) => {
    await page.evaluateOnNewDocument(() => { localStorage.clear(); });
    await go("/signup");
    const box = 'input[name="signup-password"]';
    await page.focus(box);
    await page.type(box, "Password1!");
    await sleep(200);
    let shown = await text();
    assert.match(shown, /Not a common password/);
    assert.doesNotMatch(shown, /uppercase|special character|One number/i);
  },
);
console.log("PASS one password rule on signup, reset and change");
