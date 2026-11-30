// Round 2 item #8: wrong "plans start at" price.
//
// Static source check: the upsell popup/banner's minimum price must come
// from the same static list pricing.tsx renders, not an independent
// computation (previously: GET /pricing/plans, which also returns retired
// legacy plans still marked active, picking the wrong minimum).
import { readFileSync } from "node:fs";

const planContext = readFileSync(new URL("../src/contexts/PlanContext.tsx", import.meta.url), "utf8");
const pricing = readFileSync(new URL("../src/components/modal/pricing.tsx", import.meta.url), "utf8");

let failed = false;

function check(label, cond) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}`);
  if (!cond) failed = true;
}

check(
  "PlanContext imports the shared PLAN_PRICES list",
  planContext.includes('from "@/lib/plan-prices"') && planContext.includes("PLAN_PRICES"),
);
check(
  "PlanContext no longer derives the minimum from GET /pricing/plans",
  !planContext.includes("pricingService\n      .listPlans()") && !/fetchMinPlanPrice[\s\S]{0,200}listPlans/.test(planContext),
);
check(
  "pricing.tsx builds its displayed prices from the same shared list",
  pricing.includes('from "@/lib/plan-prices"') &&
    pricing.includes("PLAN_PRICES.weekly") &&
    pricing.includes("PLAN_PRICES.monthly") &&
    pricing.includes("PLAN_PRICES.three_months"),
);

const sharedList = readFileSync(new URL("../src/lib/plan-prices.ts", import.meta.url), "utf8");
const prices = [...sharedList.matchAll(/(weekly|monthly|three_months):\s*([\d.]+)/g)].map(([, slug, v]) => [slug, Number(v)]);
check("the shared list has exactly the three real plans", prices.length === 3);
check("weekly is the cheapest of the three (matches the pricing page order)",
  Math.min(...prices.map(([, v]) => v)) === (prices.find(([s]) => s === "weekly") || [])[1]);

process.exit(failed ? 1 : 0);
