import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

await withApp(
  (method, path) => path === "/profile/change-password"
    ? { body: { access_token: "fresh-access", refresh_token: "fresh-refresh", token_type: "bearer" } } : undefined,
  async ({ page, go, click, sleep }) => {
    await go("/account");
    for (const [name, value] of [["Current password", "OldPassw0rd!"], ["New password", "NewPassw0rd!"], ["Confirm password", "NewPassw0rd!"]]) {
      await page.click(`input[placeholder="${name}"]`);
      await page.type(`input[placeholder="${name}"]`, value);
    }
    await click("Update Password");
    await sleep(1000);
    assert.deepEqual(
      await page.evaluate(() => [localStorage.getItem("accessToken"), localStorage.getItem("refreshToken")]),
      ["fresh-access", "fresh-refresh"],
    );
  },
);
console.log("PASS the new token pair is stored after a password change");
