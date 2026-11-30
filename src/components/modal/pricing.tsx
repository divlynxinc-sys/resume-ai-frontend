import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { FiCheck } from "react-icons/fi";
import SiteNavbar from "../layout/site-navbar";
import SiteFooter from "../layout/site-footer";
import PageWithSidebar from "../layout/page-with-sidebar";
import LaunchOfferBanner from "../layout/launch-offer-banner";
import { useAuth } from "@/contexts/AuthContext";
import { usePlan } from "@/contexts/PlanContext";
import { pricingService } from "@/services";
import { settingsService } from "@/services/settings";
import { LAUNCH_OFFER, isLaunchOfferActive, launchOfferPriceLabel } from "@/lib/launch-offer";
import { PLAN_PRICES } from "@/lib/plan-prices";
import { InterviewCreditsAddon } from "../shared/interview-credits";

type PlanProps = {
  title: string;
  slug: string;
  price: string;
  /** Pre-discount price, shown struck through next to `price` during the launch offer. */
  originalPrice?: string;
  subtitle?: string;
  blurb?: string;
  button: string;
  features: string[];
  highlight?: boolean;
  label?: string;
  /** Money-back / free-trial line shown under the price (e.g. "7-day free trial"). */
  trialNote?: string;
  labelClassName?: string;
  pop?: boolean;
  popMode?: "hover" | "always";
};

function PlanCard({
  title,
  slug,
  price,
  originalPrice,
  subtitle,
  blurb,
  button,
  features,
  highlight,
  label,
  trialNote,
  isCurrent,
  hasActiveSubscription,
  onSwitch,
  showAction = true,
}: PlanProps & {
  isCurrent?: boolean;
  hasActiveSubscription?: boolean;
  onSwitch?: (slug: string, title: string, price: string, subtitle?: string) => void;
  showAction?: boolean;
}) {
  const navigate = useNavigate();
  const isSwitchTarget = !!hasActiveSubscription && !isCurrent;
  return (
    <div data-landing-reveal className="relative group transition-all duration-300">
      <div
        className="relative rounded-2xl px-5 py-6 sm:px-7 sm:py-8 h-full flex flex-col text-left transition-all duration-300 bg-[var(--app-surface)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]"
        style={{
          color: "var(--app-fg)",
          border: isCurrent
            ? "2px solid #10B981"
            : highlight
            ? "2px solid var(--accent)"
            : "1px solid var(--app-border)",
        }}
      >
        {isCurrent ? (
          <div
            className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full text-[10px] font-semibold tracking-[0.14em] uppercase px-3 py-1 bg-emerald-500"
            style={{ color: "#ffffff" }}
          >
            Current plan
          </div>
        ) : label ? (
          <div
            className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full text-[10px] font-semibold tracking-[0.14em] uppercase px-3 py-1 bg-[var(--accent)]"
            style={{ color: "#ffffff" }}
          >
            {label}
          </div>
        ) : null}
        <div>
          <div
            className="font-display text-2xl font-medium tracking-tight"
            style={{ color: "var(--app-fg)" }}
          >
            {title}
          </div>
          {blurb ? (
            <p
              className="mt-2 text-sm leading-relaxed"
              style={{ color: "var(--app-fg-muted)" }}
            >
              {blurb}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap items-baseline gap-1.5">
            {originalPrice && (
              <span
                className="font-display text-2xl font-light tracking-tight line-through"
                style={{ color: "var(--app-fg-muted)" }}
              >
                {originalPrice}
              </span>
            )}
            <span
              className="font-display text-4xl sm:text-5xl font-light tracking-tight"
              style={{ color: "var(--app-fg)" }}
            >
              {price}
            </span>
            {subtitle ? (
              <span
                className="text-sm"
                style={{ color: "var(--app-fg-muted)" }}
              >
                {subtitle}
              </span>
            ) : null}
          </div>
          {trialNote ? (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {trialNote}
            </div>
          ) : null}
        </div>

        <ul className="mt-7 space-y-3 text-sm flex-1">
          {features.map((f) => (
            <li
              key={f}
              className="flex items-start gap-2.5"
              style={{ color: "var(--app-fg-muted)" }}
            >
              <FiCheck
                className="mt-0.5 shrink-0"
                style={{ color: "var(--accent)" }}
              />
              <span>{f}</span>
            </li>
          ))}
        </ul>

        {showAction && <button
          onClick={() => {
            if (isCurrent) return;
            if (isSwitchTarget) {
              onSwitch?.(slug, title, price, subtitle);
              return;
            }
            try {
              sessionStorage.setItem("selectedPlan", JSON.stringify({ title, slug, price, subtitle }));
            } catch {}
            const isAuthed = !!localStorage.getItem("accessToken");
            navigate(isAuthed ? "/subscribe" : "/login?next=/subscribe");
          }}
          disabled={isCurrent}
          className="mt-7 w-full rounded-lg px-5 py-3 text-sm font-medium transition-colors disabled:cursor-default"
          style={
            isCurrent
              ? { backgroundColor: "var(--app-surface-2)", color: "var(--app-fg-muted)", border: "1px solid var(--app-border)", cursor: "default" }
              : highlight
              ? { backgroundColor: "var(--accent)", color: "#ffffff", cursor: "pointer" }
              : { backgroundColor: "var(--app-surface)", color: "var(--app-fg)", border: "1px solid var(--app-border-strong)", cursor: "pointer" }
          }
        >
          {isCurrent ? "Current plan" : isSwitchTarget ? "Switch to this plan" : button}
        </button>}
      </div>
    </div>
  );
}

type PlanData = {
  title: string;
  slug: string;
  price: string;
  subtitle?: string;
  blurb?: string;
  button: string;
  features: string[];
  highlight?: boolean;
  label?: string;
  trialNote?: string;
};

const FEATURE_LIST = [
  "AI resume tailoring",
  "Cover letters in your voice",
  "Recruiter outreach emails",
  "Interview answer prep",
  "All templates + ATS insights",
];

const defaultPlans: PlanData[] = [
  {
    title: "Weekly",
    slug: "weekly",
    price: `$${PLAN_PRICES.weekly}`,
    subtitle: "/ week",
    blurb: "One focused week of the full toolkit.",
    button: "Get Weekly",
    features: FEATURE_LIST,
    trialNote: "1-day money-back guarantee",
  },
  {
    title: "Monthly",
    slug: "monthly",
    price: `$${PLAN_PRICES.monthly}`,
    subtitle: "/ month",
    blurb: "Best for an active job search across many roles.",
    button: "Get Monthly",
    features: FEATURE_LIST,
    highlight: true,
    label: "Most Popular",
    trialNote: "1-day money-back guarantee",
  },
  {
    title: "3 months",
    slug: "three_months",
    price: `$${PLAN_PRICES.three_months}`,
    subtitle: "/ 3 months",
    blurb: "Best value for a longer search — save vs monthly.",
    button: "Get 3 months",
    features: FEATURE_LIST,
    trialNote: "7-day free trial · 100% money-back",
  },
];

type PendingSwitch = {
  slug: string;
  title: string;
  price: string;
  subtitle?: string;
};

export function PricingSection({ showPlanActions = true }: { showPlanActions?: boolean } = {}) {
  const { currentPlan } = usePlan();
  const [plans, setPlans] = useState<PlanData[]>(defaultPlans);
  const [currentPlanName, setCurrentPlanName] = useState<string | null>(currentPlan);

  const [pendingSwitch, setPendingSwitch] = useState<PendingSwitch | null>(null);
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  useEffect(() => {
    setCurrentPlanName(currentPlan);
  }, [currentPlan]);

  // Backend-driven plans use a different schema (credit-based). Until the
  // backend matches the new time-based plan structure, keep the static
  // defaults so the landing/pricing pages stay consistent.
  useEffect(() => {
    if (false as boolean) {
      pricingService.listPlans().then((data) => {
        if (data && data.length > 0) {
          setPlans(data.map((p) => ({
            title: p.name,
            slug: p.slug,
            price: p.price === 0 ? "Free" : `$${p.price}`,
            subtitle: `/ ${p.credits} credits`,
            button: `Get ${p.name}`,
            features: p.features,
            highlight: p.is_popular,
            label: p.is_popular ? "Most Popular" : undefined,
          })));
        }
      }).catch(() => {});
    }
  }, []);

  // Fetch the user's current plan so we can mark the right card. Only when
  // logged in — anonymous visitors see the regular CTA buttons.
  useEffect(() => {
    if (!localStorage.getItem("accessToken")) return;

    let cancelled = false;
    const fetchPlan = () => {
      settingsService
        .getAccountSummary()
        .then((res) => {
          if (cancelled) return;
          setCurrentPlanName(res.current_plan);
        })
        .catch(() => {});
    };

    fetchPlan();
    const onPlanUpdated = () => fetchPlan();
    window.addEventListener("plan-updated", onPlanUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener("plan-updated", onPlanUpdated);
    };
  }, []);

  const normalizedCurrent = (currentPlanName || "").trim().toLowerCase();
  const hasActiveSubscription = !!normalizedCurrent;

  // Launch offer: show the discounted price with the original struck through.
  // Polar charges the discounted amount (backend pre-applies POLAR_DISCOUNT_ID).
  const offerActive = isLaunchOfferActive();
  const displayPlans = offerActive
    ? plans.map((p) => ({
        ...p,
        price: launchOfferPriceLabel(p.price),
        originalPrice: p.price,
      }))
    : plans.map((p) => ({ ...p, originalPrice: undefined as string | undefined }));

  const handleSwitchRequest = (slug: string, title: string, price: string, subtitle?: string) => {
    setSwitchError(null);
    setPendingSwitch({ slug, title, price, subtitle });
  };

  const confirmSwitch = async () => {
    if (!pendingSwitch) return;
    setSwitching(true);
    setSwitchError(null);
    try {
      const res = await pricingService.switchSubscription(pendingSwitch.slug);
      setCurrentPlanName(res.current_plan);
      window.dispatchEvent(new CustomEvent("plan-updated"));
      setPendingSwitch(null);
    } catch (err) {
      setSwitchError(err instanceof Error ? err.message : "Failed to switch plan.");
    } finally {
      setSwitching(false);
    }
  };

  return (
    <section id="pricing" className="mx-auto max-w-6xl scroll-mt-24 px-4 sm:px-6 pt-4 pb-20 text-center">
      <div className="text-xs font-medium tracking-[0.18em] uppercase text-[var(--accent-text)] mb-3">Pricing</div>
      <h1 className="font-display text-3xl md:text-5xl font-light tracking-tight text-[var(--app-fg)] leading-tight">
        Pick a plan, <span className="italic">land the role.</span>
      </h1>
      <p className="mt-5 max-w-2xl mx-auto text-[var(--app-fg-muted)] leading-relaxed">
        The resume builder and ATS checker are free forever. A plan unlocks the AI toolkit —
        tailoring, cover letters, recruiter outreach, and interview answers — plus every template.
      </p>

      {/* AI Interview credits: compact, above the plans so it's seen first and the plans still show below. */}
      <div className="mt-9">
        <InterviewCreditsAddon />
      </div>

      {offerActive && (
        <div
          className="mt-9 inline-flex items-center rounded-full border border-indigo-500/40 bg-indigo-500/10 px-4 py-1.5 text-sm font-medium"
          style={{ color: "var(--app-fg)" }}
        >
          {LAUNCH_OFFER.label}: {LAUNCH_OFFER.percentOff}% off every plan — applied automatically at checkout, no code needed.
        </div>
      )}

      <div className={`${offerActive ? "mt-10" : "mt-12"} grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 items-stretch max-w-5xl mx-auto`}>
        {displayPlans.map((plan) => (
          <PlanCard
            key={plan.title}
            title={plan.title}
            slug={plan.slug}
            price={plan.price}
            originalPrice={plan.originalPrice}
            subtitle={plan.subtitle}
            blurb={plan.blurb}
            button={plan.button}
            features={plan.features}
            highlight={plan.highlight}
            label={plan.label}
            trialNote={plan.trialNote}
            isCurrent={!!normalizedCurrent && plan.title.trim().toLowerCase() === normalizedCurrent}
            hasActiveSubscription={hasActiveSubscription}
            onSwitch={handleSwitchRequest}
            showAction={showPlanActions}
          />
        ))}
      </div>

      <p className="mt-8 text-sm" style={{ color: "var(--app-fg-muted)" }}>
        No coupon codes, no countdown timers, no "limited spots" — and the free tier stays free.
      </p>

      {pendingSwitch && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
          <div
            className="w-full max-w-md rounded-2xl p-6 text-left"
            style={{
              backgroundColor: "var(--app-surface)",
              border: "1px solid var(--app-border)",
              boxShadow: "var(--shadow-pop)",
              color: "var(--app-fg)",
            }}
          >
            <h3 className="text-lg font-semibold">Switch to {pendingSwitch.title}?</h3>
            <p className="mt-2 text-sm" style={{ color: "var(--app-fg-muted)" }}>
              You're currently on the <strong>{currentPlanName}</strong> plan. Switching to{" "}
              <strong>{pendingSwitch.title}</strong> ({pendingSwitch.price}
              {pendingSwitch.subtitle ? ` ${pendingSwitch.subtitle}` : ""}) will update your existing
              subscription. Polar will prorate the difference on your next invoice — no second
              checkout, no double-charge.
            </p>
            {switchError && (
              <div className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-300">
                {switchError}
              </div>
            )}
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setPendingSwitch(null)}
                disabled={switching}
                className="rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60"
                style={{
                  backgroundColor: "var(--btn-secondary-bg)",
                  border: "1px solid var(--btn-secondary-border)",
                  color: "var(--btn-secondary-text)",
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmSwitch}
                disabled={switching}
                className="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                style={{ backgroundColor: "var(--accent)" }}
              >
                {switching ? "Switching…" : `Switch to ${pendingSwitch.title}`}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}

export default function PricingScreen() {
  const { isAuthenticated, isLoading } = useAuth();
  // isAuthenticated starts false while the profile fetch is in flight, so a
  // logged-in user with a slow network would see the public layout flash
  // before swapping to the sidebar. If a token is already stored, assume the
  // app layout while auth resolves instead. Guarded by typeof window so the
  // prerendered build (no window) still emits the public layout.
  const hasToken = typeof window !== "undefined" && !!localStorage.getItem("accessToken");
  const showAppLayout = isAuthenticated || (isLoading && hasToken);

  if (!showAppLayout) {
    return (
      <div className="min-h-screen w-full bg-[var(--app-bg)] text-white">
        <SiteNavbar marketingMode />
        <PricingSection />
        <SiteFooter publicOnly />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[var(--app-bg)] text-white">
      <SiteNavbar />
      <PageWithSidebar mainClassName="">
        <PricingSection />
      </PageWithSidebar>
    </div>
  );
}
