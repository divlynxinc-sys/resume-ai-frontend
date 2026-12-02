import assert from "node:assert/strict";
import { withApp } from "./ui-harness.mjs";

const LEAK = "POLAR_ACCESS_TOKEN not configured";
await withApp(
  (method, path) => path === "/payments/polar/sync" ? { status: 503, body: { detail: LEAK } }
    : path === "/interview-credits/sync" ? { status: 503, body: { detail: LEAK } } : undefined,
  async ({ go, text, sleep }) => {
    await go("/success");
    assert.doesNotMatch(await text(), /all set|now active|Payment Successful/i, "success claimed before confirmation");
    await sleep(21000);
    const body = await text();
    assert.match(body, /Payment not confirmed yet/);
    assert.doesNotMatch(body, /all set|now active|Payment Successful|POLAR/i);
    await go("/success?purchase=interview_credits");
    assert.doesNotMatch(await text(), /Payment Successful|POLAR|Thanks for your purchase/i);
  },
);
await withApp(
  (method, path) => path === "/payments/polar/sync" ? { body: { current_plan: "Monthly" } } : undefined,
  async ({ go, text }) => {
    await go("/success");
    assert.match(await text(), /Your Monthly plan is now active/);
  },
);
console.log("PASS success is shown only after a confirmed payment");
