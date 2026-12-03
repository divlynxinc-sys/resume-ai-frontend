import type { PricingCatalog } from "@/services/pricing";

// Verified Polar base prices for prerendering and when the catalog is unavailable.
export const PLAN_PRICES = {
  weekly: 12.99,
  monthly: 29.99,
  three_months: 64.99,
};

export type PaidPlanSlug = keyof typeof PLAN_PRICES;

export function paidPlanPrice(slug: PaidPlanSlug, catalog: PricingCatalog | null): number {
  const price = catalog?.plans?.find((plan) => plan.slug === slug)?.price;
  return typeof price === "number" && Number.isFinite(price) && price > 0 ? price : PLAN_PRICES[slug];
}

export function minPaidPlanPrice(catalog: PricingCatalog | null): number | null {
  const prices = Array.isArray(catalog?.plans)
    ? catalog.plans.filter((plan) => Object.hasOwn(PLAN_PRICES, plan.slug) &&
      Number.isFinite(plan.price) && plan.price > 0).map((plan) => plan.price)
    : Object.values(PLAN_PRICES);
  return prices.length ? Math.min(...prices) : null;
}
