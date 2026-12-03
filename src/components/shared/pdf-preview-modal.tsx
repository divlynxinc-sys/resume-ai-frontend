import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { BlobRateLimitError } from "@/lib/api";
import { renderResumePdf } from "@/lib/resume-export";
import { loadPdfjs } from "@/lib/resume-extract";

const PAGE_WIDTH = 794;

/** Every page of the real exported PDF, so page breaks match the download exactly. */
export function PdfPreviewModal({ html, onClose }: { html: string; onClose: () => void }) {
  const pagesRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [retryAt, setRetryAt] = useState<number | null>(null);

  useEffect(() => {
    if (retryAt === null) return;
    const timeout = window.setTimeout(() => setRetryAt(null), Math.max(0, retryAt - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [retryAt]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => opener?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    const container = pagesRef.current;
    setStatus("loading");
    container?.replaceChildren();
    (async () => {
      const [pdfjs, blob] = await Promise.all([loadPdfjs(), renderResumePdf(html)]);
      if (cancelled || !container) return;
      const task = pdfjs.getDocument({ data: await blob.arrayBuffer() });
      destroy = () => void task.destroy();
      const doc = await task.promise;
      if (cancelled) return;
      setPageCount(doc.numPages);
      for (let number = 1; number <= doc.numPages; number += 1) {
        const page = await doc.getPage(number);
        if (cancelled) return;
        const scale = (PAGE_WIDTH / page.getViewport({ scale: 1 }).width) * Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.className = "mx-auto block h-auto w-full rounded-md bg-white shadow-lg";
        canvas.style.maxWidth = `${PAGE_WIDTH}px`;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", `Page ${number} of ${doc.numPages}`);
        container.appendChild(canvas);
        await page.render({ canvas, viewport }).promise;
      }
      if (!cancelled) setStatus("ready");
    })().catch((err: unknown) => {
      if (cancelled) return;
      setError(err instanceof Error ? err.message : "Could not create the preview.");
      setRetryAt(err instanceof BlobRateLimitError ? err.retryAt : null);
      setStatus("error");
    });
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [html, attempt]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Resume pages" className="fixed inset-0 z-[100] flex flex-col bg-black/70 p-3 sm:p-6">
      <div className="mx-auto flex w-full max-w-[860px] items-center justify-between rounded-t-xl border border-[var(--app-border)] bg-[var(--app-surface)] px-4 py-3 text-[var(--app-fg)]">
        <p className="text-sm font-semibold" aria-live="polite">
          {status === "loading" ? "Preparing your PDF…" : status === "error" ? "Preview unavailable"
            : `${pageCount} ${pageCount === 1 ? "page" : "pages"}, exactly as downloaded`}
        </p>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close preview" className="rounded-lg p-1.5 hover:bg-[var(--app-surface-2)]">
          <X className="size-4" />
        </button>
      </div>
      <div className="mx-auto min-h-0 w-full max-w-[860px] flex-1 overflow-y-auto rounded-b-xl bg-[var(--app-surface-2)] p-3 sm:p-6">
        {status === "error" && (
          <div role="alert" className="py-10 text-center text-sm text-[var(--app-fg)]">
            <p>{error}</p>
            <button type="button" disabled={retryAt !== null} onClick={() => setAttempt((n) => n + 1)} className="mt-4 rounded-lg bg-[var(--btn-primary-bg)] px-4 py-2 font-medium text-[var(--btn-primary-text)] disabled:opacity-50">
              Try again
            </button>
          </div>
        )}
        <div ref={pagesRef} className="space-y-4" />
      </div>
    </div>,
    document.body,
  );
}
