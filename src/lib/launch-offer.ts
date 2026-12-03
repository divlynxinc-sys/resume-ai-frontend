import type { CheckoutOffer } from "@/services/pricing";

const DAY_MS = 24 * 60 * 60 * 1000;
const PREVIEW_KEY = "jobsynk.pricingPreviewStartedAt";

export function pricingPreviewStart(now: number, getStorage: () => Pick<Storage, "getItem" | "setItem">): number {
  try {
    const storage = getStorage();
    const saved = Number(storage.getItem(PREVIEW_KEY));
    if (Number.isFinite(saved) && saved > 0 && saved <= now) return saved;
    storage.setItem(PREVIEW_KEY, String(now));
  } catch {
    // Use this visit's start when browser storage is unavailable.
  }
  return now;
}

export function pricingPreviewRemaining(now: number, start: number): number {
  return 7 * DAY_MS - Math.max(0, now - start) % (4 * DAY_MS);
}

export function currentCheckoutOffer(offer: CheckoutOffer | undefined, now = Date.now()) {
  return offer && offer.percent_off > 0 && offer.percent_off <= 100 &&
    (!offer.ends_at || Date.parse(offer.ends_at) > now) ? offer : undefined;
}
