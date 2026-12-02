import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

await withApp(() => undefined, async ({ go, text }) => {
  for (const route of ["/analytics", "/resume-comparison", "/resume-generated", "/ai-chat", "/interview", "/documentation"]) {
    await go(route);
    assert.match(await text(), /404|not found/i, `${route} still renders a mock page`);
  }
  await go("/dashboard");
  assert.doesNotMatch(await text(), /404/);
});
console.log("PASS mock routes show the 404 page");
