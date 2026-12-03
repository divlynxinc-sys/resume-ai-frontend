import { useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { useGoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/contexts/AuthContext";
import { settingsService, type DeleteAccountProof } from "@/services/settings";

function GoogleDeleteButton({ busy, onProof, onError }: { busy: boolean; onProof: (proof: DeleteAccountProof) => void; onError: (message: string) => void }) {
  const confirm = useGoogleLogin({
    prompt: "select_account",
    onSuccess: (token) => onProof({ google_credential: token.access_token }),
    onError: () => onError("Google confirmation was not completed."),
    onNonOAuthError: () => onError("Google confirmation was not completed."),
  });
  return (
    <button type="button" disabled={busy} onClick={() => confirm()}
      className="mt-4 w-full rounded-lg border border-[var(--app-border-strong)] px-4 py-2.5 text-sm font-medium disabled:opacity-60">
      Confirm with Google and delete
    </button>
  );
}

/** Deleting is irreversible, so the owner confirms with their password or with Google. */
export default function DeleteAccountDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showPassword = user?.has_password !== false;
  const showGoogle = user?.google_linked === true && Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const remove = async (proof: DeleteAccountProof) => {
    setBusy(true);
    setError(null);
    try {
      await settingsService.deleteAccount(proof);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Delete failed. Please try again.");
      setBusy(false);
      return;
    }
    await logout();
    navigate("/login");
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(26,26,26,0.35)] p-4 backdrop-blur-[2px]">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        className="w-full max-w-md rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6 text-[var(--app-fg)] shadow-[var(--shadow-pop)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (showPassword && password && !busy) remove({ password });
        }}
      >
        <h3 id="delete-account-title" className="font-display text-2xl font-light tracking-tight">Delete account?</h3>
        <p className="mt-4 text-sm leading-relaxed text-[var(--app-fg-muted)]">
          This permanently deletes your account and account data. This action cannot be undone.
        </p>
        {!showPassword && !showGoogle && (
          <p role="alert" className="mt-4 text-sm">
            No supported confirmation method is available for your account. <Link to="/forgot-password" className="underline">Set a password by email</Link> and return here to confirm deletion. If you cannot access that email, <a href="mailto:support@jobsynk.ai" className="underline">contact support</a>.
          </p>
        )}
        {showPassword && (
          <label className="mt-4 block text-sm">
            Enter your password to confirm
            <input
              type="password"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[var(--app-border-strong)] bg-[var(--app-surface-2)] px-3 py-2 text-sm"
            />
          </label>
        )}
        {showGoogle && <GoogleDeleteButton busy={busy} onProof={remove} onError={setError} />}
        {error && <p role="alert" className="mt-3 text-sm text-rose-500">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-[var(--app-border-strong)] px-4 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            Cancel
          </button>
          {showPassword && (
            <button
              type="submit"
              disabled={busy || !password}
              className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Deleting..." : "Delete Account"}
            </button>
          )}
        </div>
      </form>
    </div>,
    document.body,
  );
}
