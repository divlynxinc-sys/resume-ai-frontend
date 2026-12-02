/**
 * Single source of truth for the three real, purchasable plan prices.
 *
 * The backend's `GET /pricing/plans` also returns retired legacy plans
 * (`starter` $9.99, `premium`, `pro`) that are no longer sold, and its DB
 * prices for weekly/monthly/three_months don't match what checkout actually
 * charges (kept in sync with the Polar products manually, separately from
 * this static display list). Deriving "plans start at $X" from that API
 * response picked the retired $9.99 plan as the cheapest, a price nobody
 * shown it could actually pay. Both the pricing page and the upsell
 * popup/banner now read this one list instead, so they can't drift apart.
 */
export const PLAN_PRICES: Record<"weekly" | "monthly" | "three_months", number> = {
  weekly: 12.99,
  monthly: 29.99,
  three_months: 64.99,
};
