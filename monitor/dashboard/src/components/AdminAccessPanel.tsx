"use client";

import { KeyRound, Loader2 } from "lucide-react";
import { useState } from "react";
import { uiStrings } from "@/lib/i18n/ui-strings";
import { useLocale } from "@/lib/locale-context";

interface Props {
  onUnlocked: () => void | Promise<void>;
}

export function AdminAccessPanel({ onUnlocked }: Props) {
  const { locale } = useLocale();
  const ui = uiStrings(locale);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin-auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        if (data.error === "not_configured") setError(ui.adminLoginNotReady);
        else if (data.error === "rate_limited") setError(ui.adminLoginRateLimited);
        else setError(ui.adminLoginWrong);
        return;
      }
      setPassword("");
      await onUnlocked();
    } catch {
      setError(ui.adminLoginWrong);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative z-20 border-b border-violet-300/15 bg-violet-400/[0.07] px-5 py-4">
      <div className="mx-auto flex max-w-lg flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-1 gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-400/15 text-violet-200">
            <KeyRound size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-violet-50">{ui.adminLoginTitle}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-violet-100/75">{ui.adminLoginHint}</p>
          </div>
        </div>
        <form onSubmit={submit} className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={ui.adminPasswordPlaceholder}
            className="w-full rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-300/40 focus:outline-none sm:w-44"
          />
          <button
            type="submit"
            disabled={busy || !password}
            className="flex items-center justify-center gap-2 rounded-xl bg-violet-500/90 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-400 disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : null}
            {ui.adminLoginSubmit}
          </button>
        </form>
      </div>
      {error ? <p className="mx-auto mt-2 max-w-lg text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}