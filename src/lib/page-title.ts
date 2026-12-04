const TITLES: Record<string, string> = {
  "/pricing": "Pricing",
  "/terms": "Terms of Service",
  "/privacy": "Privacy Policy",
  "/cookie-policy": "Cookie Policy",
  "/security": "Security",
  "/enterprise": "Enterprise",
  "/faq": "FAQ",
  "/forgot-password": "Forgot password",
  "/reset-password": "Reset password",
  "/login": "Sign in",
  "/signup": "Create an account",
  "/onboarding": "Welcome",
  "/dashboard": "Dashboard",
  "/resumes": "Resume Builder",
  "/templates": "Resume Templates",
  "/tailoring": "Resume Tailoring",
  "/cover-letter": "Cover Letter",
  "/hr-email-drafts": "HR Email Drafts",
  "/qa-answers": "Interview Answers",
  "/subscribe": "Subscribe",
  "/success": "Payment Status",
  "/account": "Account Settings",
  "/user-profile": "Account Settings",
  "/interview": "Interview",
  "/ai-chat": "Juno AI Chat",
  "/my-resumes": "My Resumes",
  "/user-details": "Profile Details",
  "/help-center": "Help Center",
  "/documentation": "Documentation",
  "/analytics": "Analytics",
  "/resume-generated": "Resume Generated",
  "/resume-comparison": "Resume Comparison",
};

export function getPageTitle(pathname: string): string | null {
  const path = pathname.toLowerCase().replace(/\/+$/, "") || "/";
  // These pages manage their own SEO metadata, including article-specific titles.
  if (path === "/" || path === "/ats-checker" || /^\/blog(?:\/[^/]+)?$/.test(path)) return null;
  const interview = path === "/ai-interviews" || /^\/ai-interviews\/(?:new|[^/]+\/(?:ready|live|processing|report))$/.test(path);
  const title = interview ? "AI Interviews" : (TITLES[path] ?? "Page not found");
  return `${title} — Jobsynk AI`;
}
