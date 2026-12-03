import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const { outputFiles: [bundle] } = await build({
  stdin: {
    contents: [
      'export * from "./src/lib/plan-prices";',
      'export * from "./src/lib/launch-offer";',
    ].join("\n"),
    resolveDir: fileURLToPath(new URL("../", import.meta.url)),
  },
  bundle: true,
  format: "esm",
  write: false,
});
const { currentCheckoutOffer, minPaidPlanPrice, paidPlanPrice, pricingPreviewRemaining, pricingPreviewStart } =
  await import("data:text/javascript;base64," + Buffer.from(bundle.contents).toString("base64"));

const catalog = { plans: [
  { slug: "monthly", price: 29.99 },
  { slug: "weekly", price: 13.49 },
  { slug: "starter", price: 9.99 },
] };
assert.equal(paidPlanPrice("weekly", catalog), 13.49);
assert.equal(minPaidPlanPrice(catalog), 13.49);
assert.equal(minPaidPlanPrice({ plans: [{ slug: "monthly", price: 29.99 }] }), 29.99);
assert.equal(minPaidPlanPrice({ plans: [] }), null);
assert.equal(minPaidPlanPrice(null), 12.99);

const day = 24 * 60 * 60 * 1000;
const start = Date.UTC(2026, 11, 4);
const entries = new Map();
const storage = {
  getItem: (key) => entries.get(key) ?? null,
  setItem: (key, value) => entries.set(key, value),
};
assert.equal(pricingPreviewStart(start, () => storage), start);
assert.equal(pricingPreviewStart(start + 2 * day, () => storage), start);
assert.equal(pricingPreviewRemaining(start, start), 7 * day);
assert.equal(pricingPreviewRemaining(start + 3 * day, start), 4 * day);
assert.equal(pricingPreviewRemaining(start + 4 * day, start), 7 * day);
assert.equal(pricingPreviewRemaining(start + 9 * day, start), 6 * day);
assert.equal(currentCheckoutOffer({ percent_off: 50, ends_at: null }, start).percent_off, 50);
assert.equal(currentCheckoutOffer({ percent_off: 50, ends_at: new Date(start).toISOString() }, start), undefined);
assert.equal(currentCheckoutOffer(undefined, start), undefined);
console.log("PASS shared catalog prices, legacy exclusion, reload-safe preview, and Polar offer expiry");
