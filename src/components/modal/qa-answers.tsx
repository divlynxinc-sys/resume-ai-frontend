import { useEffect, useMemo, useRef, useState } from "react";
import {
  FileText,
  Sparkles,
  Copy,
  Check,
  Download,
  Square,
  AlertCircle,
  ChevronDown,
  MessageSquare,
  HelpCircle,
} from "lucide-react";
import html2pdf from "html2pdf.js";
import SiteNavbar from "../layout/site-navbar";
import PageWithSidebar from "../layout/page-with-sidebar";
import { AppButton } from "@/components/ui/AppButton";
import { qaAnswersService, resumeService } from "@/services";
import { usePlan } from "@/contexts/PlanContext";
import { useJobDescriptionImport } from "@/hooks/use-job-description-import";
import { JobDescriptionLinkPanel, JobDescriptionModeToggle } from "@/components/shared/job-description-source";
import GeneratingLoader from "./generating-loader";

type Tone = "professional" | "enthusiastic" | "concise" | "warm";
type ResumeSource = "saved" | "paste";
type InterviewType = "screening" | "behavioral" | "technical" | "manager";

interface ResumeOption {
  id: number;
  title: string;
  updatedAt?: string;
}

const MAX_CUSTOM_QUESTIONS = 15;

const TONES: { value: Tone; label: string; desc: string }[] = [
  { value: "professional", label: "Professional", desc: "Polished and confident" },
  { value: "enthusiastic", label: "Enthusiastic", desc: "Warm and energetic" },
  { value: "concise", label: "Concise", desc: "Tight and direct" },
  { value: "warm", label: "Warm", desc: "Conversational and sincere" },
];

const INTERVIEW_TYPES: { value: InterviewType; label: string; desc: string }[] = [
  { value: "screening", label: "Screening", desc: "Recruiter / HR round" },
  { value: "behavioral", label: "Behavioral", desc: "STAR stories, collaboration, ownership" },
  { value: "technical", label: "Technical", desc: "Fundamentals, trade-offs, problem solving" },
  { value: "manager", label: "Manager", desc: "Scope, delivery, stakeholders, impact" },
];

function ResumePicker({
  source,
  setSource,
  resumes,
  loadingResumes,
  selectedId,
  setSelectedId,
  resumeText,
  setResumeText,
}: {
  source: ResumeSource;
  setSource: (s: ResumeSource) => void;
  resumes: ResumeOption[];
  loadingResumes: boolean;
  selectedId: number | null;
  setSelectedId: (id: number | null) => void;
  resumeText: string;
  setResumeText: (s: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium text-[var(--app-fg)]">
        <span className="grid size-8 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)]">
          <FileText className="size-4" />
        </span>
        Resume source
      </div>

      <div className="inline-flex items-center rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-2)] p-1 text-xs">
        <button
          onClick={() => setSource("saved")}
          className={
            "px-3 py-1.5 rounded-md transition-colors " +
            (source === "saved"
              ? "bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium"
              : "text-[var(--app-fg-muted)] hover:text-[var(--app-fg)]")
          }
        >
          From My Resumes
        </button>
        <button
          onClick={() => setSource("paste")}
          className={
            "px-3 py-1.5 rounded-md transition-colors " +
            (source === "paste"
              ? "bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium"
              : "text-[var(--app-fg-muted)] hover:text-[var(--app-fg)]")
          }
        >
          Paste resume text
        </button>
      </div>

      {source === "saved" ? (
        <div className="relative">
          <select
            aria-label="Saved resume"
            value={selectedId ?? ""}
            onChange={(e) => setSelectedId(e.target.value ? Number(e.target.value) : null)}
            disabled={loadingResumes}
            className="w-full appearance-none rounded-lg border border-[var(--app-border-strong)] bg-[var(--btn-secondary-bg)] px-3 py-2.5 pr-10 text-sm text-[var(--app-fg)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15 disabled:opacity-60"
          >
            <option value="">
              {loadingResumes
                ? "Loading your resumes…"
                : resumes.length
                  ? "Select a resume…"
                  : "No saved resumes — paste one instead"}
            </option>
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--app-fg-soft)]" />
        </div>
      ) : (
        <textarea
          aria-label="Resume text"
          value={resumeText}
          onChange={(e) => setResumeText(e.target.value)}
          placeholder="Paste your resume here — name, contact info, summary, experience, education, skills…"
          rows={8}
          className="w-full rounded-lg border border-[var(--app-border-strong)] bg-[var(--btn-secondary-bg)] px-3 py-2.5 text-sm text-[var(--app-fg)] placeholder:text-[var(--app-fg-soft)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15 resize-y"
        />
      )}
    </div>
  );
}

function ToneSelect({ tone, setTone }: { tone: Tone; setTone: (t: Tone) => void }) {
  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-[var(--app-fg)]">Tone</div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {TONES.map((t) => {
          const active = tone === t.value;
          return (
            <button
              key={t.value}
              onClick={() => setTone(t.value)}
              className={
                "rounded-lg border px-3 py-2.5 text-left transition-all " +
                (active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[var(--shadow-soft)]"
                  : "border-[var(--app-border)] bg-[var(--btn-secondary-bg)] hover:border-[var(--app-border-strong)] hover:bg-[var(--btn-secondary-hover)]")
              }
            >
              <div
                className={
                  "text-sm font-medium " +
                  (active ? "text-[var(--accent-text)]" : "text-[var(--app-fg)]")
                }
              >
                {t.label}
              </div>
              <div className="text-xs text-[var(--app-fg-muted)] mt-0.5">{t.desc}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function InterviewTypeSelect({
  value,
  onChange,
}: {
  value: InterviewType;
  onChange: (v: InterviewType) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-[var(--app-fg)]">Interview type</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {INTERVIEW_TYPES.map((t) => {
          const active = value === t.value;
          return (
            <button
              key={t.value}
              onClick={() => onChange(t.value)}
              className={
                "rounded-lg border px-3 py-2.5 text-left transition-all " +
                (active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-[var(--shadow-soft)]"
                  : "border-[var(--app-border)] bg-[var(--btn-secondary-bg)] hover:border-[var(--app-border-strong)] hover:bg-[var(--btn-secondary-hover)]")
              }
            >
              <div
                className={
                  "text-sm font-medium " +
                  (active ? "text-[var(--accent-text)]" : "text-[var(--app-fg)]")
                }
              >
                {t.label}
              </div>
              <div className="text-xs text-[var(--app-fg-muted)] mt-0.5">{t.desc}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

type DownloadFormat = "pdf" | "docx" | "txt";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildTextHtml(title: string, content: string, opts: { wordCompat: boolean }): string {
  const paragraphs = content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const renderParagraph = (p: string) => {
    const inner = opts.wordCompat ? escapeHtml(p).replace(/\n/g, "<br />") : escapeHtml(p);
    return `<p style="margin:0 0 12pt 0;${opts.wordCompat ? "" : "white-space:pre-wrap;"}">${inner}</p>`;
  };

  const wordNs = opts.wordCompat
    ? ' xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"'
    : "";

  return `<!DOCTYPE html><html${wordNs}><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="font-family:Georgia,serif;color:#1a1a1a;line-height:1.6;font-size:11pt;max-width:760px;margin:0 auto;padding:40px 50px;">
${paragraphs.map(renderParagraph).join("\n")}
</body></html>`;
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function DownloadMenu({
  disabled,
  onPick,
}: {
  disabled: boolean;
  onPick: (fmt: DownloadFormat) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (!ref.current) return;
      const target = e.target as Node;
      if (!ref.current.contains(target)) setOpen(false);
    };
    window.addEventListener("mousedown", handler);
    return () => window.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        className={
          "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors " +
          (disabled
            ? "opacity-60 cursor-not-allowed border-[var(--app-border)] text-[var(--app-fg-muted)]"
            : "border-[var(--app-border)] text-[var(--app-fg)] hover:bg-[var(--app-surface-2)]")
        }
      >
        <Download className="size-4" />
        Download
        <ChevronDown className="size-3" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-36 rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--shadow-pop)] overflow-hidden z-20">
          {[
            { id: "pdf", label: "PDF" },
            { id: "docx", label: "Word" },
            { id: "txt", label: "Text" },
          ].map((it) => (
            <button
              key={it.id}
              onClick={() => {
                setOpen(false);
                onPick(it.id as DownloadFormat);
              }}
              className="w-full text-left px-3 py-2 text-xs text-[var(--app-fg)] hover:bg-[var(--app-surface-2)] transition-colors"
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type QAItem = {
  index: number;
  question: string;
  answer: string;
  keyPoints: string[];
  followUp: string;
  raw: string;
};

function parseQa(text: string): QAItem[] {
  const matches = Array.from(text.matchAll(/^===\s*Q(\d+)\s*===\s*$/gm));
  if (!matches.length) return [];
  const items: QAItem[] = [];
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const start = (m.index ?? 0) + m[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index ?? text.length : text.length;
    const segment = text.slice(start, end).trim();
    if (!segment) continue;
    const idx = Number(m[1] ?? i + 1) || i + 1;
    const qMatch = segment.match(/^Question:\s*(.+)$/im);
    const aMatch = segment.match(/^Answer:\s*([\s\S]*?)(?=^Key points:\s*$|^Follow-up:\s*|$)/im);
    const kpMatch = segment.match(/^Key points:\s*([\s\S]*?)(?=^Follow-up:\s*|$)/im);
    const fuMatch = segment.match(/^Follow-up:\s*(.+)$/im);

    const question = (qMatch?.[1] ?? "").trim();
    const answer = (aMatch?.[1] ?? "").trim();
    const keyPointsBlock = (kpMatch?.[1] ?? "").trim();
    const keyPoints = keyPointsBlock
      ? keyPointsBlock
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => (l.startsWith("-") ? l.replace(/^-+\s?/, "") : l))
      : [];
    const followUp = (fuMatch?.[1] ?? "").trim();

    items.push({
      index: idx,
      question: question || `Question ${idx}`,
      answer: answer || segment,
      keyPoints,
      followUp,
      raw: segment,
    });
  }
  return items;
}

function parseQaFallback(text: string): QAItem[] {
  const items: QAItem[] = [];
  const entries = text.split(/\n{2,}(?=Q:)/);
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i].trim();
    if (!entry.startsWith("Q:")) continue;
    const firstNewline = entry.indexOf("\n");
    const question =
      firstNewline === -1 ? entry.slice(2).trim() : entry.slice(2, firstNewline).trim();
    const aIdx = entry.search(/\nA:/i);
    const answer =
      aIdx === -1 ? "" : entry.slice(aIdx + 1).replace(/^A:\s*/i, "").trim();
    if (!question) continue;
    items.push({ index: items.length + 1, question, answer, keyPoints: [], followUp: "", raw: entry });
  }
  return items;
}

export default function QAAnswersScreen() {
  const { isPaid, isLoading: planLoading, openUpgradeModal } = usePlan();
  const [source, setSource] = useState<ResumeSource>("saved");
  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    try { const v = sessionStorage.getItem("qa_selected_id"); return v ? Number(v) : null; } catch { return null; }
  });
  const [resumeText, setResumeText] = useState("");

  const [jobDescription, setJobDescription] = useState(() => {
    try { return sessionStorage.getItem("qa_jd") ?? ""; } catch { return ""; }
  });
  const {
    mode: jdMode, setMode: setJdMode, url: jdUrl, setUrl: setJdUrl,
    fetching: jdFetching, error: jdFetchError, importedFrom: jdImportedFrom,
    fetchFromLink: fetchJdFromLink, clearImportedNote: clearJdImportedNote,
  } = useJobDescriptionImport(setJobDescription);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [tone, setTone] = useState<Tone>("professional");
  const [interviewType, setInterviewType] = useState<InterviewType>("screening");
  const [focus, setFocus] = useState("");
  const [questionCount, setQuestionCount] = useState(10);
  const [customQuestions, setCustomQuestions] = useState("");

  const [output, setOutput] = useState(() => {
    try { return sessionStorage.getItem("qa_output") ?? ""; } catch { return ""; }
  });
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setLoadingResumes(true);
    resumeService
      .list({ limit: 50 })
      .then((data: any) => {
        const items = Array.isArray(data) ? data : data?.items ?? [];
        const opts: ResumeOption[] = items.map((r: any) => ({
          id: Number(r?.id),
          title: r?.title ?? "Untitled Resume",
          updatedAt: r?.updated_at,
        }));
        setResumes(opts);
        setSelectedId((prev) => {
          if (prev !== null && opts.some((r) => r.id === prev)) return prev;
          if (opts.length === 1) return opts[0].id;
          return null;
        });
        if (opts.length === 0) setSource("paste");
      })
      .catch(() => {
        setResumes([]);
        setSource("paste");
      })
      .finally(() => setLoadingResumes(false));
  }, []);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem("qa_output", output); } catch {}
  }, [output]);

  useEffect(() => {
    try { sessionStorage.setItem("qa_jd", jobDescription); } catch {}
  }, [jobDescription]);

  useEffect(() => {
    try {
      if (selectedId !== null) sessionStorage.setItem("qa_selected_id", String(selectedId));
      else sessionStorage.removeItem("qa_selected_id");
    } catch {}
  }, [selectedId]);

  const questionsArray = useMemo(() => {
    const lines = customQuestions
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    return lines.length ? lines : undefined;
  }, [customQuestions]);
  const tooManyCustomQuestions = (questionsArray?.length ?? 0) > MAX_CUSTOM_QUESTIONS;

  const canGenerate = useMemo(() => {
    if (streaming) return false;
    if (!jobDescription.trim()) return false;
    if (questionCount < 5 || questionCount > 15) return false;
    if (tooManyCustomQuestions) return false;
    if (source === "saved") return selectedId !== null;
    return resumeText.trim().length > 0;
  }, [streaming, jobDescription, questionCount, tooManyCustomQuestions, source, selectedId, resumeText]);

  const parsedItems = useMemo(() => {
    if (streaming) return [];
    const primary = parseQa(output);
    if (primary.length > 0) return primary;
    return parseQaFallback(output);
  }, [output, streaming]);

  const handleGenerate = async () => {
    if (!canGenerate || planLoading) return;
    if (!isPaid) {
      openUpgradeModal("Interview answers are a paid feature. Upgrade to generate answers tailored to your target role.");
      return;
    }
    setError(null);
    setOutput("");
    setCopied(false);
    setStreaming(true);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      await qaAnswersService.generate(
        {
          resume_id: source === "saved" ? selectedId ?? undefined : undefined,
          resume_text: source === "paste" ? resumeText : undefined,
          job_description: jobDescription,
          tone,
          company: company.trim() || undefined,
          role: role.trim() || undefined,
          interview_type: interviewType,
          focus: focus.trim() || undefined,
          question_count: questionCount,
          questions: questionsArray,
        },
        {
          signal: ctrl.signal,
          onToken: (chunk) => setOutput((prev) => prev + chunk),
          onDone: () => setStreaming(false),
          onError: (err) => {
            if (err.name !== "AbortError") setError(err.message);
            setStreaming(false);
          },
        }
      );
    } catch {
      /* handled via onError */
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setStreaming(false);
  };

  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard denied */
    }
  };

  const handleDownload = (fmt: DownloadFormat) => {
    if (!output) return;
    const stamp = new Date().toISOString().slice(0, 10);
    const baseName = `qa-prep-${stamp}`;

    if (fmt === "txt") {
      saveBlob(new Blob([output], { type: "text/plain;charset=utf-8" }), `${baseName}.txt`);
      return;
    }

    if (fmt === "docx") {
      const html = buildTextHtml("Interview Answers", output, { wordCompat: true });
      saveBlob(new Blob(["﻿", html], { type: "application/msword" }), `${baseName}.doc`);
      return;
    }

    const html = buildTextHtml("Interview Answers", output, { wordCompat: false });
    const wrapper = document.createElement("div");
    wrapper.innerHTML = html;
    const body = wrapper.querySelector("body");
    const node = document.createElement("div");
    node.innerHTML = body ? body.innerHTML : html;
    Object.assign(node.style, {
      fontFamily: "Georgia, serif",
      color: "#1a1a1a",
      lineHeight: "1.6",
      fontSize: "11pt",
      maxWidth: "760px",
      margin: "0 auto",
      padding: "40px 50px",
    } satisfies Partial<CSSStyleDeclaration>);

    html2pdf()
      .set({
        margin: [10, 10, 10, 10],
        filename: `${baseName}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      })
      .from(node)
      .save();
  };

  return (
    <div className="min-h-svh bg-[var(--app-bg)] text-[var(--app-fg)]">
      <SiteNavbar />
      <PageWithSidebar activeRoute="qa-answers">
        <main className="px-2 pb-16">
          <div className="mx-auto max-w-6xl">
            <div>
              <div className="text-xs font-medium tracking-[0.16em] uppercase text-[var(--accent-text)]">
                AI Prep
              </div>
              <h1 className="font-display text-3xl md:text-4xl font-light tracking-tight text-[var(--app-fg)] mt-1.5">
                Interview <span className="italic">answers</span>
              </h1>
              <p className="text-[var(--app-fg-muted)] mt-2 text-sm max-w-xl">
                Generate tailored interview answers grounded in your resume and the job description.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-5 space-y-6 shadow-[var(--shadow-soft)]">
                <ResumePicker
                  source={source}
                  setSource={setSource}
                  resumes={resumes}
                  loadingResumes={loadingResumes}
                  selectedId={selectedId}
                  setSelectedId={setSelectedId}
                  resumeText={resumeText}
                  setResumeText={setResumeText}
                />

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-medium text-[var(--app-fg)]">
                      Job description <span className="text-red-500">*</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <JobDescriptionModeToggle
                        mode={jdMode}
                        onChange={setJdMode}
                        activeClassName="bg-[var(--accent-soft)] text-[var(--accent-text)]"
                        inactiveClassName="bg-[var(--btn-secondary-bg)] text-[var(--app-fg-muted)]"
                      />
                      {jdMode === "paste" && <div className="text-xs text-[var(--app-fg-soft)]">{jobDescription.length} chars</div>}
                    </div>
                  </div>
                  {jdMode === "link" ? (
                    <JobDescriptionLinkPanel
                      url={jdUrl}
                      onUrlChange={setJdUrl}
                      fetching={jdFetching}
                      error={jdFetchError}
                      onFetch={fetchJdFromLink}
                      inputClassName="w-full rounded-lg border border-[var(--app-border-strong)] bg-[var(--btn-secondary-bg)] px-3 py-2.5 text-sm text-[var(--app-fg)] placeholder:text-[var(--app-fg-soft)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                      buttonClassName="shrink-0 rounded-lg bg-[var(--btn-primary-bg)] px-4 text-sm font-medium text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] disabled:cursor-not-allowed disabled:opacity-40"
                    />
                  ) : (
                    <>
                      <textarea
                        aria-label="Job description"
                        value={jobDescription}
                        onChange={(e) => { setJobDescription(e.target.value); clearJdImportedNote(); }}
                        placeholder="Paste the full job description — responsibilities, qualifications, all of it."
                        rows={6}
                        className="w-full rounded-lg border border-[var(--app-border-strong)] bg-[var(--btn-secondary-bg)] px-3 py-2.5 text-sm text-[var(--app-fg)] placeholder:text-[var(--app-fg-soft)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15 resize-y"
                      />
                      {jdImportedFrom && <p className="text-xs text-[var(--app-fg-soft)]">Imported from {jdImportedFrom} — feel free to edit.</p>}
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label htmlFor="qa-company" className="text-xs font-medium text-[var(--app-fg-muted)]">
                      Company (optional)
                    </label>
                    <input
                      id="qa-company"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="e.g. Acme Inc."
                      className="w-full rounded-lg border border-[var(--app-border-strong)] bg-[var(--btn-secondary-bg)] px-3 py-2.5 text-sm text-[var(--app-fg)] placeholder:text-[var(--app-fg-soft)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="qa-role" className="text-xs font-medium text-[var(--app-fg-muted)]">
                      Role (optional)
                    </label>
                    <input
                      id="qa-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="e.g. Frontend Engineer"
                      className="w-full rounded-lg border border-[var(--app-border-strong)] bg-[var(--btn-secondary-bg)] px-3 py-2.5 text-sm text-[var(--app-fg)] placeholder:text-[var(--app-fg-soft)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                    />
                  </div>
                </div>

                <InterviewTypeSelect value={interviewType} onChange={setInterviewType} />

                <ToneSelect tone={tone} setTone={setTone} />

                <div className="space-y-2">
                  <label htmlFor="qa-focus" className="text-xs font-medium text-[var(--app-fg-muted)]">
                    Focus (optional)
                  </label>
                  <input
                    id="qa-focus"
                    value={focus}
                    onChange={(e) => setFocus(e.target.value)}
                    placeholder="e.g. React, system design, leadership, backend APIs…"
                    className="w-full rounded-lg border border-[var(--app-border-strong)] bg-[var(--btn-secondary-bg)] px-3 py-2.5 text-sm text-[var(--app-fg)] placeholder:text-[var(--app-fg-soft)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="qa-question-count" className="text-sm font-medium text-[var(--app-fg)]">Number of answers</label>
                    <div className="text-xs text-[var(--app-fg-soft)]">{questionCount}</div>
                  </div>
                  <input
                    id="qa-question-count"
                    type="range"
                    min={5}
                    max={15}
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                  <div className="text-xs text-[var(--app-fg-soft)]">
                    Includes common questions plus job-specific ones.
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label htmlFor="qa-custom-questions" className="text-sm font-medium text-[var(--app-fg)]">
                      Custom questions (optional)
                    </label>
                    <p id="qa-custom-questions-hint" className="text-xs text-[var(--app-fg-soft)]">
                      Up to {MAX_CUSTOM_QUESTIONS}, one per line
                    </p>
                  </div>
                  <textarea
                    id="qa-custom-questions"
                    aria-invalid={tooManyCustomQuestions || undefined}
                    aria-describedby={tooManyCustomQuestions ? "qa-custom-questions-hint qa-custom-questions-error" : "qa-custom-questions-hint"}
                    value={customQuestions}
                    onChange={(e) => setCustomQuestions(e.target.value)}
                    placeholder="e.g. Tell me about a time you handled a production incident…"
                    rows={4}
                    className="w-full rounded-lg border border-[var(--app-border-strong)] bg-[var(--btn-secondary-bg)] px-3 py-2.5 text-sm text-[var(--app-fg)] placeholder:text-[var(--app-fg-soft)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15 resize-y"
                  />
                  {tooManyCustomQuestions && (
                    <p id="qa-custom-questions-error" role="alert" className="text-sm text-[var(--app-fg)]">
                      Remove extra questions to continue. The limit is {MAX_CUSTOM_QUESTIONS}.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <AppButton
                    variant="primary"
                    size="lg"
                    disabled={!canGenerate || planLoading}
                    onClick={handleGenerate}
                    className="flex-1"
                  >
                    {streaming ? (
                      <>
                        <Square className="size-4" />
                        Generating…
                      </>
                    ) : (
                      <>
                        <Sparkles className="size-4" />
                        Generate answers
                      </>
                    )}
                  </AppButton>

                  {streaming && (
                    <button
                      onClick={handleStop}
                      className="inline-flex items-center gap-2 rounded-lg border border-[var(--app-border)] px-3 py-2.5 text-sm text-[var(--app-fg)] hover:bg-[var(--app-surface-2)] transition-colors"
                    >
                      <Square className="size-4" />
                      Stop
                    </button>
                  )}
                </div>

                {error && (
                  <div className="rounded-xl border border-[var(--pastel-rose)]/50 bg-[var(--pastel-rose)]/20 p-3 text-sm text-[var(--app-fg)] flex items-start gap-2">
                    <AlertCircle className="size-4 mt-0.5 text-[#B85273]" />
                    <div>
                      <div className="font-medium">Couldn’t generate answers</div>
                      <div className="text-xs text-[var(--app-fg-muted)] mt-0.5">{error}</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] shadow-[var(--shadow-soft)] flex flex-col min-h-[520px] overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--app-border)] px-5 py-3.5 bg-[var(--app-surface)]">
                  <div className="text-sm font-medium text-[var(--app-fg)] flex items-center gap-2">
                    <span className="grid size-8 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)]">
                      <MessageSquare className="size-4" />
                    </span>
                    Output
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopy}
                      disabled={!output}
                      className={
                        "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors " +
                        (!output
                          ? "opacity-60 cursor-not-allowed border-[var(--app-border)] text-[var(--app-fg-muted)]"
                          : "border-[var(--app-border)] text-[var(--app-fg)] hover:bg-[var(--app-surface-2)]")
                      }
                    >
                      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                    <DownloadMenu disabled={!output} onPick={handleDownload} />
                  </div>
                </div>

                <div className="flex-1 overflow-auto bg-[var(--app-bg)]/20 px-5 py-4">
                  {!output && !streaming ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10">
                      <div className="size-12 grid place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-text)] mb-4">
                        <HelpCircle className="size-5" />
                      </div>
                      <div className="text-sm font-medium text-[var(--app-fg)]">Your answers will appear here</div>
                      <div className="text-xs text-[var(--app-fg-muted)] mt-1.5 max-w-xs">
                        Pick a resume, paste the job description, and click Generate.
                      </div>
                    </div>
                  ) : streaming && !output ? (
                    <GeneratingLoader label="Writing your answers…" className="p-4" />
                  ) : parsedItems.length > 0 && !streaming ? (
                    <div className="p-4 space-y-3">
                      {parsedItems.map((it) => (
                        <div
                          key={it.index}
                          className="rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 break-words">
                              <div className="text-xs font-medium tracking-[0.12em] uppercase text-[var(--app-fg-soft)]">
                                Q{it.index}
                              </div>
                              <div className="mt-1 text-sm font-medium text-[var(--app-fg)]">
                                {it.question}
                              </div>
                            </div>
                            <button
                              onClick={async () => {
                                try {
                                  const parts = [
                                    `Question: ${it.question}`,
                                    "",
                                    `Answer:\n${it.answer}`,
                                    it.keyPoints.length ? `\nKey points:\n- ${it.keyPoints.join("\n- ")}` : "",
                                    it.followUp ? `\nFollow-up: ${it.followUp}` : "",
                                  ];
                                  await navigator.clipboard.writeText(parts.filter(Boolean).join("\n"));
                                } catch {
                                  /* clipboard denied */
                                }
                              }}
                              className="inline-flex items-center gap-2 rounded-lg border border-[var(--app-border)] px-3 py-2 text-xs font-medium text-[var(--app-fg)] hover:bg-[var(--app-surface-2)] transition-colors shrink-0"
                            >
                              <Copy className="size-4" />
                              Copy
                            </button>
                          </div>

                          <div className="mt-3 space-y-3">
                            <div className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-[var(--app-fg)]">
                              {it.answer}
                            </div>
                            {it.keyPoints.length > 0 && (
                              <div className="rounded-lg border border-[var(--app-border)] bg-[var(--app-surface-2)] p-3">
                                <div className="text-xs font-medium text-[var(--app-fg)]">Key points</div>
                                <ul className="mt-2 space-y-1">
                                  {it.keyPoints.map((p, idx) => (
                                    <li
                                      key={idx}
                                      className="text-xs text-[var(--app-fg-muted)] flex items-start gap-2 leading-snug"
                                    >
                                      <span className="mt-[6px] size-1 rounded-full bg-[var(--accent)]/60 shrink-0" />
                                      <span>{p}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {it.followUp && (
                              <div className="text-xs text-[var(--app-fg-muted)]">
                                <span className="font-medium text-[var(--app-fg)]">Follow-up:</span>{" "}
                                {it.followUp}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="min-h-full rounded-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-5 py-5">
                      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--app-fg)]">
                        {output}
                        {streaming && (
                          <span className="inline-block w-1.5 h-4 ml-0.5 align-middle bg-[var(--accent)] animate-pulse" />
                        )}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </PageWithSidebar>
    </div>
  );
}
