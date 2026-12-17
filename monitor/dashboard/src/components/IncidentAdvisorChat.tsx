"use client";

import { Loader2, MessageSquare, Send, X } from "lucide-react";
import { useCallback, useState } from "react";
import type { MapNode } from "@/lib/maps";
import type { Incident } from "@/lib/types";
import type { SystemId } from "@/lib/types";

interface Props {
  system: SystemId;
  node: MapNode;
  incident: Incident;
  teamView: boolean;
}

interface ChatLine {
  role: "user" | "assistant" | "error";
  text: string;
}

function buildPrompt(system: SystemId, node: MapNode, inc: Incident): string {
  const lines = [
    "Contexto do mapa Hive (incidente aberto). Responda em português.",
    `Sistema: ${system === "igsystem" ? "IGsystem" : "Content Pipeline"}`,
    `Componente: ${node.label} (${node.id})`,
    `Resumo: ${inc.summary}`,
    `Gravidade: ${inc.severity === "falha" ? "falha" : "atenção"}`,
    `Primeira vez: ${inc.firstSeen}`,
    `Última vez: ${inc.lastSeen}`,
    `Ocorrências: ${inc.count}`,
  ];
  if (inc.evidence) {
    lines.push("", "Trecho de log (já sanitizado):", inc.evidence.slice(0, 2000));
  }
  lines.push("", "Explique o que provavelmente significa, o que verificar e quais arquivos ou variáveis estão envolvidos (sem pedir segredos).");
  return lines.join("\n");
}

export function IncidentAdvisorChat({ system, node, incident, teamView }: Props) {
  const [panelOpen, setPanelOpen] = useState(false);
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [continuationToken, setContinuationToken] = useState<string | undefined>();
  const [bootstrapped, setBootstrapped] = useState(false);

  const send = useCallback(
    async (text: string, isBootstrap: boolean) => {
      if (!text.trim() || busy) return;
      setBusy(true);
      if (!isBootstrap) {
        setLines((prev) => [...prev, { role: "user", text: text.trim() }]);
        setInput("");
      }
      try {
        const res = await fetch("/api/advisor", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            message: text.trim(),
            sessionId,
            continuationToken,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          reply?: string;
          error?: string;
          sessionId?: string;
          continuationToken?: string;
        };
        if (!res.ok || !data.ok || !data.reply) {
          setLines((prev) => [...prev, { role: "error", text: data.error ?? "Não foi possível falar com o assessor." }]);
        } else {
          setSessionId(data.sessionId);
          setContinuationToken(data.continuationToken);
          setLines((prev) => [...prev, { role: "assistant", text: data.reply! }]);
        }
      } catch {
        setLines((prev) => [...prev, { role: "error", text: "Erro de rede ao contactar o assessor." }]);
      } finally {
        setBusy(false);
      }
    },
    [busy, continuationToken, sessionId],
  );

  const openPanel = () => {
    setPanelOpen(true);
    if (!bootstrapped) {
      setBootstrapped(true);
      void send(buildPrompt(system, node, incident), true);
    }
  };

  if (!incident.open) return null;

  if (!teamView) {
    return (
      <div className="mt-3 border-t border-white/5 pt-3">
        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs leading-relaxed text-slate-400">
          Entre com sua conta da equipe no Grok Build para perguntar ao assessor sobre este alerta.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-3 border-t border-white/5 pt-3">
      {!panelOpen ? (
        <button
          type="button"
          onClick={openPanel}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/25 bg-sky-400/10 px-3 py-2 text-xs font-medium text-sky-100 transition hover:bg-sky-400/15"
        >
          <MessageSquare size={14} />
          Perguntar sobre este erro
        </button>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-black/30">
          <div className="flex items-center justify-between border-b border-white/5 px-3 py-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Assessor Hive</span>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              className="rounded-full p-1 text-slate-500 hover:bg-white/10 hover:text-slate-300"
              aria-label="Fechar chat"
            >
              <X size={14} />
            </button>
          </div>
          <div className="max-h-52 space-y-2 overflow-y-auto px-3 py-2">
            {lines.length === 0 && busy ? (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 size={14} className="animate-spin" /> Preparando resposta…
              </p>
            ) : null}
            {lines.map((line, i) => (
              <ChatBubble key={i} line={line} />
            ))}
          </div>
          <form
            className="flex gap-2 border-t border-white/5 p-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input, false);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={busy}
              placeholder="Sua pergunta…"
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400/40 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 text-sky-200 disabled:opacity-40"
              aria-label="Enviar"
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function ChatBubble({ line }: { line: ChatLine }) {
  const cls =
    line.role === "user"
      ? "ml-6 bg-sky-500/15 text-sky-50"
      : line.role === "error"
        ? "mr-2 border border-amber-500/30 bg-amber-500/10 text-amber-100"
        : "mr-6 bg-white/[0.06] text-slate-200";
  return <p className={`rounded-xl px-2.5 py-2 text-xs leading-relaxed ${cls}`}>{line.text}</p>;
}