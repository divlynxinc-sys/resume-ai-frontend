// Round 2 item #11: no security headers on the site.
//
// Static check on vercel.json -- there's no local Vercel deployment to send a
// real curl -I against, so this asserts the config that produces those
// headers in production is actually present and shaped correctly.
import { readFileSync } from "node:fs";

const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
const rule = (config.headers || []).find((h) => h.source === "/(.*)");

function get(key) {
  return rule?.headers?.find((h) => h.key === key)?.value;
}

const checks = [
  ["X-Content-Type-Options", (v) => v === "nosniff"],
  ["Referrer-Policy", (v) => v === "strict-origin-when-cross-origin"],
  ["X-Frame-Options", (v) => v === "DENY"],
  ["Content-Security-Policy-Report-Only", (v) =>
    typeof v === "string" &&
    v.includes("pagead2.googlesyndication.com") &&   // AdSense
    v.includes("challenges.cloudflare.com") &&         // Turnstile
    v.includes("fonts.gstatic.com") &&                 // Google Fonts
    v.includes("vitals.vercel-insights.com")],         // Vercel Analytics
];

let failed = false;
for (const [key, ok] of checks) {
  const value = get(key);
  const pass = value !== undefined && ok(value);
  console.log(`${pass ? "PASS" : "FAIL"}  ${key}${pass ? "" : `  (got: ${JSON.stringify(value)})`}`);
  if (!pass) failed = true;
}

if (!rule) {
  console.log("FAIL  no headers rule matching source \"/(.*)\" in vercel.json");
  failed = true;
}

process.exit(failed ? 1 : 0);
