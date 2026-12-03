import { Link } from "react-router-dom";
import { useEffect, useState, type MouseEvent } from "react";
import { pricingPreviewRemaining, pricingPreviewStart } from "@/lib/launch-offer";
import { useTheme } from "@/contexts/ThemeContext";

export default function LaunchOfferBanner({ showCta = true }: { showCta?: boolean }) {
  const { theme } = useTheme();
  const [minutes, setMinutes] = useState(7 * 24 * 60);
  useEffect(() => {
    const start = pricingPreviewStart(Date.now(), () => window.localStorage);
    const update = () => setMinutes(Math.ceil(pricingPreviewRemaining(Date.now(), start) / 60_000));
    update();
    const timer = window.setInterval(update, 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const isDark = theme === "dark";

  const scrollToPricing = (event: MouseEvent<HTMLAnchorElement>) => {
    const pricing = document.getElementById("pricing");
    if (!pricing) return;
    event.preventDefault();
    window.history.replaceState(null, "", "/#pricing");
    pricing.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      className="flex min-h-9 flex-wrap items-center justify-center gap-x-5 gap-y-1 border-b px-4 py-2 text-center text-[13px]"
      style={{
        backgroundColor: isDark ? "#232743" : "#ECEEFB",
        borderColor: isDark ? "rgba(255,255,255,0.08)" : "#D9DDF7",
        color: isDark ? "#F4F5FF" : "#29358F",
      }}
    >
      <span className="font-medium">
        Pricing preview{" "}
        <strong className="font-semibold" role="timer" aria-label="Pricing preview window">
          {Math.floor(minutes / 1440)}d {Math.floor(minutes % 1440 / 60)}h {minutes % 60}m
        </strong>
      </span>
      <span>Preview refreshes every 4 days. Current offers appear at checkout.</span>
      {showCta && (
        <Link
          to="/#pricing"
          onClick={scrollToPricing}
          className="inline-flex items-center gap-1 font-semibold underline decoration-current/30 underline-offset-4 transition-opacity hover:opacity-70"
          style={{ color: "inherit" }}
        >
          View plans <span aria-hidden="true">&rarr;</span>
        </Link>
      )}
    </div>
  );
}
