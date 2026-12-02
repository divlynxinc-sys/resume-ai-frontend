import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

await withApp(
  (method, path) => path === "/settings/preferences"
    ? { body: { theme: "light", email_notifications: true, two_factor_enabled: true } } : undefined,
  async ({ go, text, click, calls, sleep }) => {
    await go("/account");
    assert.doesNotMatch(await text(), /two-factor/i, "Settings still offers a protection that does not exist");
    await click("Save Preferences");
    await sleep(500);
    const patch = calls.find((c) => c.method === "PATCH" && c.path === "/settings/preferences");
    assert.ok(patch, "preferences were not saved");
    assert.ok(!("two_factor_enabled" in JSON.parse(patch.body)), "the unused flag is still written");
  },
);
console.log("PASS no two-factor switch, flag not written");
