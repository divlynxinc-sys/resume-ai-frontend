import { useState, useEffect, useRef, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { AppButton } from "@/components/ui/AppButton";
import { createPortal } from "react-dom";
import {
  Home,
  FileText,
  LayoutGrid,
  Wand2,
  Settings,
  HelpCircle,
  MessagesSquare,
  LogOut,
  Edit2,
  Download,
  Trash,
  Crown,
  ChevronRight,
  Plus,
  Search,
  ScanSearch,
  Mail,
  BotMessageSquare,
  MicVocal,
} from "lucide-react";
import SiteNavbar from "../layout/site-navbar";
import PageWithSidebar from "../layout/page-with-sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { usePlan } from "@/contexts/PlanContext";
import { useToast } from "@/contexts/ToastContext";
import { dashboardService } from "@/services";
import { resumeService } from "@/services/resume";
import { downloadResumeHtmlAsPdf, resumeContentToHtml } from "@/lib/resume-export";
import { readResumeDraft, removeResumeDraft } from "@/components/modal/resume-builder.helpers";
import { FREE_TEMPLATE_SLUG, isTemplateLockedForFree } from "@/lib/template-access";

export function Sidebar({ activeRoute, collapsed = false }: { activeRoute?: string; collapsed?: boolean }) {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { isPaid, openUpgradeModal } = usePlan();
  const current = (activeRoute ?? window.location.pathname.replace(/^\//, "")) || "dashboard";
  // Sidebar rotating tips
  const tips: { title: string; icon: ReactNode; points: string[]; link?: string }[] = [
    {
      title: "ATS Tips",
      icon: <FileText className="size-4" />,
      points: ["Use job keywords", "Keep layout simple", "Avoid images and tables"],
      link: "/tailoring",
    },
    {
      title: "Juno AI",
      icon: <MessagesSquare className="size-4" />,
      points: ["Ask for better wording", "Generate bullet points", "Iterate quickly in chat"],
      link: "/ai-chat",
    },
    {
      title: "Resume Builder",
      icon: <Wand2 className="size-4" />,
      points: ["Start from a template", "Fill core sections", "Export or share"],
      link: "/templates",
    },
    {
      title: "Pro status",
      icon: <Crown className="size-4" />,
      points: [
        "Green Pro labels mean your subscription is active",
        "Pro Plans also turns green when Pro is enabled",
        "Green sidebar tools are unlocked and ready to use",
      ],
      link: "/pricing",
    },
  ];
  const [tipIndex, setTipIndex] = useState(0);
  const nextTip = () => setTipIndex((i) => (i + 1) % tips.length);
  const currentTip = tips[tipIndex];

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const doLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <aside className={`${collapsed ? "w-16" : "w-64"} shrink-0 border-r border-[var(--app-border)] bg-[var(--app-bg)] text-[var(--app-fg)] flex flex-col h-full transition-all duration-300 ease-in-out`}>
      {showLogoutModal && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(26,26,26,0.35)] backdrop-blur-[2px] p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 shadow-[var(--shadow-pop)]">
            <h3 className="font-display text-xl text-[var(--app-fg)]">Log out?</h3>
            <p className="mt-2 text-sm text-[var(--app-fg-muted)]">Are you sure you want to log out of your account?</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-[var(--app-fg-muted)] hover:bg-[var(--app-surface-2)] hover:text-[var(--app-fg)] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  doLogout();
                  setShowLogoutModal(false);
                }}
                className="rounded-lg bg-[var(--pastel-rose)] px-4 py-2 text-sm font-medium text-[#B85273] hover:opacity-80 transition-opacity"
              >
                Log out
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      <nav className={`${collapsed ? "px-2" : "px-3"} py-5 flex flex-col gap-1`}>
        <NavItem icon={<Home className="size-4" />} label="Dashboard" route="dashboard" active={current === "dashboard"} collapsed={collapsed} />
        <NavItem icon={<FileText className="size-4" />} label="My Resumes" route="my-resumes" active={current === "my-resumes"} collapsed={collapsed} />
        <NavItem icon={<LayoutGrid className="size-4" />} label="Templates" route="templates" active={current === "templates"} collapsed={collapsed} />
        <NavItem icon={<ScanSearch className="size-4" />} label="ATS Checker" route="ats-checker" active={current === "ats-checker"} collapsed={collapsed} />
        <NavItem
          icon={<Mail className="size-4" />}
          label="Cover Letter"
          route="cover-letter"
          active={current === "cover-letter"}
          collapsed={collapsed}
          premium
          paidPlanActive={isPaid}
          locked={!isPaid}
          onLockedClick={() => openUpgradeModal("Cover letters are a Pro feature. Upgrade to generate tailored letters for every application.")}
        />
        <NavItem
          icon={<Edit2 className="size-4" />}
          label="Recruiter Outreach"
          route="hr-email-drafts"
          active={current === "hr-email-drafts"}
          collapsed={collapsed}
          premium
          paidPlanActive={isPaid}
          locked={!isPaid}
          onLockedClick={() => openUpgradeModal("Recruiter outreach is a Pro feature. Upgrade to draft emails recruiters actually answer.")}
        />
        <NavItem
          icon={<MessagesSquare className="size-4" />}
          label="Interview Answers"
          route="qa-answers"
          active={current === "qa-answers"}
          collapsed={collapsed}
          premium
          paidPlanActive={isPaid}
          locked={!isPaid}
          onLockedClick={() => openUpgradeModal("Interview Answers is a Pro feature. Upgrade to generate tailored answers for interviews and screening questions.")}
        />
        <NavItem
          icon={<BotMessageSquare className="size-4" />}
          label="Juno AI"
          route="ai-chat"
          active={current === "ai-chat"}
          collapsed={collapsed}
          comingSoon
        />
        <NavItem
          icon={<MicVocal className="size-4" />}
          label="AI Interviews"
          route="ai-interviews"
          active={current === "ai-interviews"}
          collapsed={collapsed}
        />
        <NavItem icon={<Crown className="size-4" />} label="Pro Plans" route="pricing" active={current === "pricing"} collapsed={collapsed} paidPlanActive={isPaid} highlightPaidPlan />
        <NavItem icon={<Settings className="size-4" />} label="Settings" route="account" active={current === "account"} collapsed={collapsed} />
        <NavItem icon={<HelpCircle className="size-4" />} label="Help Center" route="help-center" active={current === "help-center"} collapsed={collapsed} />
        <NavItem icon={<LogOut className="size-4" />} label="Logout" route="login" onClick={() => setShowLogoutModal(true)} collapsed={collapsed} />
      </nav>
      {!collapsed && (
      <div className="mt-auto px-3 py-4">
        {/* Quick Guide */}
        <div>
          <div className="mb-2 px-1">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--app-fg-soft)]">Quick guide</span>
          </div>

            <div className="group relative overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[linear-gradient(180deg,var(--app-surface),var(--app-surface-2))] p-3.5 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--app-border-strong)] hover:shadow-[var(--shadow-pop)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-[var(--accent)]/50 to-transparent"
              />

              <div className="mb-3 flex items-center gap-2">
                <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-[var(--accent)]/15 bg-[var(--accent-soft)] text-[var(--accent-text)] shadow-sm">
                  {currentTip.icon}
                </div>
                <div className="min-w-0 text-xs font-medium text-[var(--app-fg)]">{currentTip.title}</div>
              </div>

              <ul className="space-y-1.5">
                {currentTip.points.map((p) => (
                  <li
                    key={p}
                    className="flex items-start gap-2 rounded-lg border border-[var(--app-border)]/70 bg-[var(--app-bg)]/25 px-2.5 py-1.5 text-[11px] leading-snug text-[var(--app-fg-muted)]"
                  >
                    <span className="mt-[5px] size-1.5 shrink-0 rounded-full bg-[var(--accent)]/70 shadow-[0_0_0_3px_var(--accent-soft)]" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex items-center justify-between border-t border-[var(--app-border)] pt-2.5">
                <div className="flex items-center gap-1" aria-hidden="true">
                  {tips.map((tip, index) => (
                    <span
                      key={tip.title}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        index === tipIndex ? "w-4 bg-[var(--accent)]" : "w-1.5 bg-[var(--app-border-strong)]"
                      }`}
                    />
                  ))}
                </div>
                <button
                  onClick={nextTip}
                  className="flex items-center gap-1 rounded-full px-2 py-1 text-[10px] text-[var(--app-fg-soft)] transition-colors hover:bg-[var(--app-bg)] hover:text-[var(--app-fg)]"
                >
                  Next <ChevronRight className="size-2.5" />
                </button>
              </div>
          </div>
        </div>
      </div>
      )}
    </aside>
  );
}

function NavItem({
  icon,
  label,
  route,
  active = false,
  onClick,
  premium = false,
  locked = false,
  onLockedClick,
  collapsed = false,
  comingSoon = false,
  paidPlanActive = false,
  highlightPaidPlan = false,
}: {
  icon: ReactNode;
  label: string;
  route: string;
  active?: boolean;
  onClick?: () => void;
  /** Show a "Pro" badge in the corner. */
  premium?: boolean;
  /** If true, clicking opens onLockedClick (upgrade modal) instead of navigating. */
  locked?: boolean;
  onLockedClick?: () => void;
  collapsed?: boolean;
  /** If true, display the item as unavailable and do not navigate. */
  comingSoon?: boolean;
  /** If true, use the active subscription color for the item's icon and label. */
  paidPlanActive?: boolean;
  /** If true, color this item's icon and label when the paid plan is active. */
  highlightPaidPlan?: boolean;
}) {
  const navigate = useNavigate();
  const handleClick = () => {
    if (comingSoon) return;
    if (locked) {
      onLockedClick?.();
      return;
    }
    if (onClick) onClick();
    else navigate(`/${route}`);
  };

  return (
    <button
      onClick={handleClick}
      disabled={comingSoon}
      aria-disabled={locked || comingSoon || undefined}
      aria-label={collapsed ? label : undefined}
      title={comingSoon ? `${label} - coming soon` : locked ? "Premium AI feature — upgrade to unlock" : undefined}
      className={
        `group relative w-full text-left flex items-center ${collapsed ? "justify-center px-0" : "gap-3 px-3"} rounded-lg py-2 text-sm transition-colors ` +
        (paidPlanActive && highlightPaidPlan
          ? "cursor-pointer text-emerald-500 hover:bg-emerald-500/10"
          : comingSoon
            ? "cursor-not-allowed text-[var(--app-fg-soft)]"
            : active
              ? "bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium"
            : locked
            ? "text-[var(--app-fg-soft)] hover:bg-[var(--app-surface-2)]"
            : "cursor-pointer text-[var(--app-fg-muted)] hover:bg-[var(--app-surface-2)] hover:text-[var(--app-fg)]")
      }
    >
      <span className={paidPlanActive && highlightPaidPlan ? "text-emerald-500" : active ? "text-[var(--accent-text)]" : "text-[var(--app-fg-soft)]"}>{icon}</span>
      {!collapsed && <span className={`${locked || comingSoon ? "opacity-70 " : ""}min-w-0 whitespace-nowrap`}>{label}</span>}
      {comingSoon && !collapsed && (
        <span className="ml-auto shrink-0 whitespace-nowrap rounded-full border border-[var(--app-border)] bg-[var(--app-surface-2)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--app-fg-soft)]">
          Coming soon
        </span>
      )}
      {premium && !collapsed && (
        <span
          aria-label="Premium AI feature"
          className={`ml-auto inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] ${
            paidPlanActive
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
              : "border-indigo-400/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300"
          }`}
        >
          <Crown className="size-2.5" />
          Pro
        </span>
      )}
    </button>
  );
}


function HeroCard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const displayName = user?.name ?? user?.email ?? "there";
  return (
    <section className="relative overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 sm:p-7 text-[var(--app-fg)]">
      <div aria-hidden className="pointer-events-none absolute -top-16 -right-16 size-56 rounded-full bg-[var(--pastel-lavender)] blur-3xl opacity-60" />
      <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-[var(--pastel-peach)] blur-3xl opacity-50" />

      <div className="relative flex items-center justify-between gap-6 flex-wrap">
        <div>
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[var(--accent-text)]">Dashboard</p>
          <h2 className="font-display text-3xl md:text-4xl font-light text-[var(--app-fg)] tracking-tight mt-1.5">
            Welcome back, <span className="italic">{displayName}</span>.
          </h2>
          <p className="text-[var(--app-fg-muted)] mt-2 text-sm">Ready to land your dream job? Let's get started.</p>
        </div>
        <AppButton variant="primary" size="lg" onClick={() => navigate("/templates")}>
          <Plus className="size-4" />
          Create New Resume
        </AppButton>
      </div>
    </section>
  );
}

const EMPTY_DASHBOARD_MESSAGES = [
  {
    eyebrow: "Start with your story",
    title: "What are we building today?",
    body: "A focused resume, a sharper story, and a stronger first impression. Pick a template and make the first move.",
  },
  {
    eyebrow: "A fresh beginning",
    title: "Your next opportunity starts here.",
    body: "Bring your experience, and we'll help you shape it into a resume that feels clear, confident, and ready to send.",
  },
  {
    eyebrow: "Make your work count",
    title: "Turn your experience into momentum.",
    body: "Every project, skill, and result can move your story forward. Start building the version recruiters should see.",
  },
  {
    eyebrow: "Ready when you are",
    title: "Let's make your work impossible to overlook.",
    body: "Choose a strong starting point, add what you've accomplished, and we'll help you turn it into a polished resume.",
  },
] as const;

function pickEmptyDashboardMessage() {
  if (typeof window === "undefined") return EMPTY_DASHBOARD_MESSAGES[0];

  try {
    const storageKey = "jobsynk.lastEmptyDashboardMessage";
    const previousIndex = Number.parseInt(window.sessionStorage.getItem(storageKey) ?? "-1", 10);
    const availableIndexes = EMPTY_DASHBOARD_MESSAGES.map((_, index) => index).filter(
      (index) => index !== previousIndex,
    );
    const nextIndex = availableIndexes[Math.floor(Math.random() * availableIndexes.length)] ?? 0;
    window.sessionStorage.setItem(storageKey, String(nextIndex));
    return EMPTY_DASHBOARD_MESSAGES[nextIndex];
  } catch {
    return EMPTY_DASHBOARD_MESSAGES[Math.floor(Math.random() * EMPTY_DASHBOARD_MESSAGES.length)];
  }
}

type DashboardActivityView = "loading" | "empty" | "active";

function RecentActivity({
  onActivityStateChange,
}: {
  onActivityStateChange: (view: DashboardActivityView) => void;
}) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { isPaid } = usePlan();
  const userId = useAuth().user?.id;
  const [searchQuery, setSearchQuery] = useState("");
  const [activities, setActivities] = useState<{ id: number; name: string; date: string }[]>([]);
  const [activityStatus, setActivityStatus] = useState<"loading" | "ready" | "error">("loading");
  const [emptyMessage] = useState(pickEmptyDashboardMessage);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [editingNameId, setEditingNameId] = useState<number | null>(null);
  const [editingNameValue, setEditingNameValue] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);

  const fetchActivities = () => {
    dashboardService.getRecentActivity(10)
      .then((data) => {
        setActivities(
          data.map((item) => ({
            id: item.id,
            name: item.title,
            date: new Date(item.updated_at).toLocaleDateString(),
          }))
        );
        setActivityStatus("ready");
      })
      .catch(() => setActivityStatus("error"));
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  useEffect(() => {
    if (activityStatus === "loading") {
      onActivityStateChange("loading");
    } else if (activityStatus === "ready") {
      onActivityStateChange(activities.length === 0 ? "empty" : "active");
    } else {
      onActivityStateChange("active");
    }
  }, [activities.length, activityStatus, onActivityStateChange]);

  const handleDownload = async (id: number) => {
    setDownloadingId(id);
    try {
      const resume = await resumeService.get(id);
      const draftSlug = readResumeDraft(userId, id)?.templateSlug ?? FREE_TEMPLATE_SLUG;
      const effectiveSlug = isTemplateLockedForFree(draftSlug, isPaid) ? FREE_TEMPLATE_SLUG : draftSlug;
      const html = resumeContentToHtml(resume.content, resume.title, effectiveSlug);
      const fileName = resume.title?.replace(/[^a-zA-Z0-9 ]/g, "").trim() || "Resume";
      await downloadResumeHtmlAsPdf(html, `${fileName}.pdf`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Download failed. Please try again.", "error");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    setLoading(true);
    try {
      await resumeService.delete(id);
      removeResumeDraft(userId, id);
      setActivities((prev) => prev.filter((a) => a.id !== id));
      setDeletingId(null);
      showToast("Resume deleted successfully!");
    } catch {
      /* silently fail */
    } finally {
      setLoading(false);
    }
  };

  const startEditing = (id: number, currentName: string) => {
    setEditingNameId(id);
    setEditingNameValue(currentName);
    setTimeout(() => nameInputRef.current?.select(), 0);
  };

  const commitRename = async () => {
    if (editingNameId === null) return;
    const trimmed = editingNameValue.trim() || "Untitled";
    setActivities((prev) => prev.map((a) => a.id === editingNameId ? { ...a, name: trimmed } : a));
    setEditingNameId(null);
    try {
      await resumeService.update(editingNameId, { title: trimmed });
    } catch { /* silently fail — local state already updated */ }
  };

  const filteredActivities = activities.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (activityStatus === "loading") {
    return (
      <section className="grid min-h-72 place-items-center rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)]">
        <div className="flex items-center gap-2 text-sm text-[var(--app-fg-muted)]">
          <span className="size-2 animate-pulse rounded-full bg-[var(--accent)]" />
          Loading your workspace...
        </div>
      </section>
    );
  }

  if (activityStatus === "ready" && activities.length === 0) {
    return (
      <section className="relative isolate min-h-[430px] overflow-hidden rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] px-6 py-10 sm:px-10 lg:px-14">
        <style>{`
          @keyframes dashboard-resume-text-in {
            from { opacity: 0; transform: translateY(3px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .dashboard-resume-text {
            opacity: 0;
            animation: dashboard-resume-text-in 520ms ease-out forwards;
          }
          @media (prefers-reduced-motion: reduce) {
            .dashboard-resume-text { opacity: 1; animation: none; }
          }
        `}</style>
        <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-[var(--pastel-lavender)] blur-3xl opacity-75" />
        <div aria-hidden className="pointer-events-none absolute -bottom-28 right-0 size-80 rounded-full bg-[var(--pastel-mint)] blur-3xl opacity-70" />
        <div className="relative grid min-h-[350px] items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-xl text-center lg:text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-text)]">
              {emptyMessage.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-4xl font-light leading-tight tracking-tight text-[var(--app-fg)] sm:text-5xl">
              {emptyMessage.title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[var(--app-fg-muted)] sm:text-base">
              {emptyMessage.body}
            </p>
            <AppButton className="mt-7" variant="primary" size="lg" onClick={() => navigate("/templates")}>
              <Plus className="size-4" />
              Build my first resume
            </AppButton>
          </div>

          <div aria-hidden className="relative mx-auto hidden h-[330px] w-full max-w-md lg:block">
            <div className="absolute left-1/2 top-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--accent)]/15 bg-[var(--accent-soft)]/50" />
            <div className="absolute left-12 top-12 h-[262px] w-[190px] -rotate-6 border border-slate-200 bg-slate-100 shadow-[var(--shadow-soft)]" />
            <div className="absolute right-8 top-1 h-[314px] w-[222px] rotate-1 overflow-hidden border border-slate-200 bg-white px-4 py-4 text-slate-700 shadow-[var(--shadow-pop)]">
              <div className="dashboard-resume-text border-b border-slate-200 pb-2.5" style={{ animationDelay: "80ms" }}>
                <div className="text-[14px] font-bold leading-none tracking-tight text-slate-900">Jordan Lee</div>
                <div className="mt-1 text-[6.5px] font-semibold uppercase tracking-[0.16em] text-indigo-600">Product Designer</div>
                <div className="mt-1.5 whitespace-nowrap text-[5.2px] text-slate-500">jordan.lee@email.com · (555) 012-4821 · New York, NY</div>
              </div>

              <div className="dashboard-resume-text mt-2.5" style={{ animationDelay: "190ms" }}>
                <div className="text-[6.5px] font-bold uppercase tracking-[0.14em] text-indigo-600">Profile</div>
                <p className="mt-0.5 text-[5.5px] leading-[1.35] text-slate-600">
                  Product designer creating accessible experiences for fast-growing digital products.
                </p>
              </div>

              <div className="dashboard-resume-text mt-2.5" style={{ animationDelay: "300ms" }}>
                <div className="text-[6.5px] font-bold uppercase tracking-[0.14em] text-indigo-600">Experience</div>
                <div className="mt-1 flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[6.2px] font-bold text-slate-800">Senior Product Designer</div>
                    <div className="text-[5.3px] text-slate-500">Northstar Labs</div>
                  </div>
                  <div className="whitespace-nowrap text-[5px] text-slate-400">2022 — Present</div>
                </div>
                <ul className="mt-1 space-y-0.5 pl-1.5 text-[5.2px] leading-[1.3] text-slate-600">
                  <li>• Improved checkout completion by 24%.</li>
                  <li>• Built a system used by three product teams.</li>
                </ul>
                <div className="mt-1.5 flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[6.2px] font-bold text-slate-800">Product Designer</div>
                    <div className="text-[5.3px] text-slate-500">Fieldwork Studio</div>
                  </div>
                  <div className="whitespace-nowrap text-[5px] text-slate-400">2019 — 2022</div>
                </div>
                <ul className="mt-1 pl-1.5 text-[5.2px] leading-[1.3] text-slate-600">
                  <li>• Shipped research-led tools for 40k users.</li>
                </ul>
              </div>

              <div className="dashboard-resume-text mt-2.5 border-t border-slate-200 pt-2" style={{ animationDelay: "410ms" }}>
                <div className="text-[6.5px] font-bold uppercase tracking-[0.14em] text-indigo-600">Selected project</div>
                <div className="mt-0.5 text-[5.8px] font-semibold text-slate-700">Mobile banking redesign</div>
                <div className="mt-0.5 text-[5.2px] leading-[1.3] text-slate-600">Simplified onboarding and reduced support requests by 18%.</div>
              </div>

              <div className="dashboard-resume-text mt-2.5 grid grid-cols-2 gap-3 border-t border-slate-200 pt-2" style={{ animationDelay: "520ms" }}>
                <div>
                  <div className="text-[6.2px] font-bold uppercase tracking-[0.12em] text-indigo-600">Education</div>
                  <div className="mt-0.5 text-[5.4px] font-semibold text-slate-700">BFA, Interaction Design</div>
                  <div className="text-[4.9px] text-slate-500">Parsons · 2019</div>
                </div>
                <div>
                  <div className="text-[6.2px] font-bold uppercase tracking-[0.12em] text-indigo-600">Skills</div>
                  <div className="mt-0.5 text-[5.1px] leading-[1.35] text-slate-600">Figma · Research · Prototyping · Systems</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
      {/* Delete Confirmation Modal */}
      {deletingId !== null && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-sm rounded-xl border border-white/10 bg-[#0f1629] p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-white">Delete Resume?</h3>
            <p className="mt-2 text-sm text-white/70">
              Are you sure you want to delete this resume? This action cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeletingId(null)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deletingId)}
                disabled={loading}
                className="rounded-lg bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
              >
                {loading ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <div className="px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <h3 className="font-display text-xl font-light text-[var(--app-fg)] tracking-tight">Recent activity</h3>
        <div className="relative w-full sm:w-64 group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="size-3.5 text-white/40 group-focus-within:text-blue-400 transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Search activity..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full rounded-lg border border-white/10 bg-white/[0.05] pl-9 pr-3 py-1.5 text-sm text-white placeholder-white/30 focus:border-blue-500/50 focus:bg-white/[0.08] focus:ring-1 focus:ring-blue-500/20 focus:outline-none transition-all"
          />
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="grid grid-cols-[minmax(0,1fr)_84px] sm:grid-cols-[1fr_160px_160px] px-4 sm:px-6 py-3 text-white/60 text-sm">
          <span>Name</span>
          <span className="hidden sm:block text-right">Last Edited</span>
          <span className="text-right">Actions</span>
        </div>
        {filteredActivities.length > 0 ? (
          filteredActivities.map((row, i) => (
            <div
              key={row.id}
              className={
                "grid grid-cols-[minmax(0,1fr)_84px] sm:grid-cols-[1fr_160px_160px] items-center px-4 sm:px-6 py-3 text-white " +
                (i % 2 === 0 ? "bg-white/[0.02]" : "")
              }
            >
              {editingNameId === row.id ? (
                <input
                  ref={nameInputRef}
                  value={editingNameValue}
                  onChange={(e) => setEditingNameValue(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitRename();
                    if (e.key === "Escape") setEditingNameId(null);
                  }}
                  className="w-full rounded border border-white/20 bg-white/10 px-2 py-0.5 text-sm text-white outline-none focus:border-blue-500/50"
                  autoFocus
                />
              ) : (
                <span
                  className="truncate cursor-default"
                  onDoubleClick={() => startEditing(row.id, row.name)}
                  title="Double-click to rename"
                >
                  {row.name}
                </span>
              )}
              <span className="hidden sm:block text-right text-white/70">{row.date}</span>
              <div className="flex items-center justify-end gap-3 text-white/70">
                <button
                  className="hover:text-white"
                  title="Edit"
                  onClick={() => navigate(`/resumes?id=${row.id}`)}
                >
                  <Edit2 className="size-4" />
                </button>
                <button
                  className="hover:text-white disabled:opacity-50"
                  title="Download"
                  disabled={downloadingId === row.id}
                  onClick={() => handleDownload(row.id)}
                >
                  <Download className="size-4" />
                </button>
                <button
                  className="hover:text-red-400"
                  title="Delete"
                  onClick={() => setDeletingId(row.id)}
                >
                  <Trash className="size-4 text-red-500" />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="px-6 py-8 text-center text-sm text-white/40">
            No matching activity found.
          </div>
        )}
      </div>
    </section>
  );
}

export default function DashboardModal() {
  const [activityView, setActivityView] = useState<DashboardActivityView>("loading");

  return (
    <div className="min-h-svh bg-[var(--app-bg)] text-[var(--app-fg)]">
      <SiteNavbar />
      <PageWithSidebar activeRoute="dashboard" mainClassName="space-y-6">
          {activityView === "active" ? <HeroCard /> : null}
          <RecentActivity onActivityStateChange={setActivityView} />
      </PageWithSidebar>
    </div>
  );
}
