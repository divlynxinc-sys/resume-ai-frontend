// Browser harness for UI regression scripts: real app, mocked API.
// Needs `npm run dev` (SMOKE_BASE_URL, default http://localhost:5173) and Chrome/Edge (CHROME_PATH).
import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

const BASE = process.env.SMOKE_BASE_URL || "http://localhost:5173";
const chrome = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean).find((p) => existsSync(p));

const DEFAULTS = {
  "GET /profile/me": { id: "1", name: "Test User", email: "test@example.com", role: "user", credits_remaining: 0, onboarding_completed: true },
  "GET /settings/account/summary": { current_plan: null, credits_remaining: 0 },
};

/**
 * `api(method, path, url, request)` returns `{status, body}` or undefined for the default.
 * `run` receives helpers; every API call is recorded in `calls`.
 */
export async function withApp(api, run, { googleCredential } = {}) {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1366, height: 900 });
    const calls = [];
    await page.evaluateOnNewDocument(() => {
      if (sessionStorage.getItem("_seeded")) return;
      sessionStorage.setItem("_seeded", "1");
      localStorage.setItem("accessToken", "test-access");
      localStorage.setItem("refreshToken", "test-refresh");
    });
    await page.setRequestInterception(true);
    page.on("request", async (request) => {
      const url = new URL(request.url());
      if (googleCredential && url.origin === "https://accounts.google.com" && url.pathname === "/gsi/client") {
        return request.respond({ status: 200, contentType: "text/javascript", body:
          `window.google = { accounts: { oauth2: { initTokenClient: ({ callback }) => ({ requestAccessToken: () => callback({ access_token: ${JSON.stringify(googleCredential)} }) }) } } };` });
      }
      if (/googlesyndication|doubleclick|challenges\.cloudflare/.test(url.host)) return request.abort();
      if (!url.pathname.startsWith("/api/")) return request.continue();
      const method = request.method();
      const path = url.pathname.slice(4);
      calls.push({ method, path, query: url.searchParams, body: request.postData() });
      const reply = (await api(method, path, url, request)) ?? { body: DEFAULTS[`${method} ${path}`] ?? {} };
      request.respond({ status: reply.status ?? 200, contentType: "application/json", body: JSON.stringify(reply.body ?? {}) });
    });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    await run({
      page,
      calls,
      sleep,
      go: async (route) => { await page.goto(BASE + route, { waitUntil: "networkidle2" }); await sleep(500); },
      text: () => page.evaluate(() => document.body.innerText),
      click: async (label) => {
        const found = await page.evaluate((label) => {
          const el = [...document.querySelectorAll("button, a")].find(
            (b) => (b.innerText.trim() || b.getAttribute("aria-label") || b.title || "") === label,
          );
          el?.click();
          return Boolean(el);
        }, label);
        if (!found) throw new Error(`No button labelled "${label}"`);
      },
    });
  } finally {
    await browser.close();
  }
}
