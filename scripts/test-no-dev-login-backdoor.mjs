// Round 2 item #3: hardcoded dev login in production.
//
// Static regression guard -- fails the build/CI if the dev-bypass credential
// pair, the fake token it set, or the fake admin session it produced ever
// comes back into the source the browser ships. This is a static source
// check rather than a live-browser one because the whole point is that NONE
// of these strings should exist in the shipped bundle at all.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const FORBIDDEN = ["dev-bypass-token", "dev-bypass-refresh", "Pass@123", "DEV_BYPASS_TOKEN", "DEV_USER"];
const ROOTS = ["src", "scripts"];
const SKIP_FILE = "test-no-dev-login-backdoor.mjs";

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) yield* walk(full);
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry)) yield full;
  }
}

let failures = [];
for (const root of ROOTS) {
  for (const file of walk(root)) {
    if (file.endsWith(SKIP_FILE)) continue;
    const text = readFileSync(file, "utf8");
    for (const needle of FORBIDDEN) {
      if (text.includes(needle)) failures.push(`${file}: contains "${needle}"`);
    }
  }
}

if (failures.length) {
  console.error("FAIL -- dev-login backdoor strings found:");
  for (const f of failures) console.error("  " + f);
  process.exit(1);
}
console.log("PASS -- no dev-login backdoor strings in src/ or scripts/");
