import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

let refreshes = 0;
const seen = (request) => request.headers().authorization;
await withApp(
  async (method, path, url, request) => {
    if (path === "/auth/refresh") {
      refreshes += 1;
      await new Promise((r) => setTimeout(r, 400));
      return { body: { access_token: "new-access", refresh_token: "new-refresh" } };
    }
    if (seen(request) === "Bearer test-access") return { status: 401, body: { detail: "expired" } };
  },
  async ({ page, go, sleep }) => {
    await go("/account");
    await sleep(1500);
    assert.equal(refreshes, 1, `expected one refresh for many 401s, got ${refreshes}`);
    assert.equal(await page.evaluate(() => localStorage.getItem("accessToken")), "new-access");
    assert.ok(page.url().endsWith("/account"));
  },
);
console.log("PASS parallel 401s share one refresh");
