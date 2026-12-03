import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

const posts = (calls) => calls.filter((c) => c.method === "POST" && c.path.startsWith("/auth/logout")).map((c) => c.path);

await withApp(() => undefined, async ({ go, click, calls, sleep }) => {
  await go("/dashboard");
  await click("Logout");
  await sleep(300);
  await click("Log out");
  await sleep(800);
  assert.deepEqual(posts(calls), ["/auth/logout"]);
});
await withApp(() => undefined, async ({ page, go, click, calls, sleep }) => {
  await go("/account");
  await click("Sign out of all devices");
  await sleep(800);
  assert.deepEqual(posts(calls), ["/auth/logout-all"]);
  assert.equal(await page.evaluate(() => localStorage.getItem("accessToken")), null);
});
console.log("PASS logout ends one session; sign out everywhere is separate");
