import type { Incident, MonitorState } from "./types";

/** Versão segura para visitantes sem login (app público ou pré-visualização). */
export function redactMonitorState(state: MonitorState): MonitorState {
  const nodes = {} as MonitorState["nodes"];
  for (const sys of Object.keys(state.nodes) as Array<keyof MonitorState["nodes"]>) {
    nodes[sys] = {};
    for (const [id, n] of Object.entries(state.nodes[sys] ?? {})) {
      const status = n.status;
      let msg = n.msg;
      if (status === "falha" || status === "atencao") {
        msg = "Há um alerta neste componente; abra com login da equipe ou use a janelinha no Windows.";
      } else if (status === "desconhecido") {
        msg = "Sem leitura recente.";
      }
      nodes[sys][id] = { status, msg, checkedAt: n.checkedAt };
    }
  }

  const incidents: Incident[] = [];

  return {
    ...state,
    nodes,
    incidents,
    offsets: {},
    scans: state.scans.map((s) => ({
      ...s,
      summary: s.summary.includes("falha") || s.summary.includes("aten")
        ? "Há alertas abertos (detalhe restrito)."
        : s.summary,
    })),
  };
}

export function stripSensitiveFields(state: MonitorState): MonitorState {
  return {
    ...state,
    offsets: {},
    incidents: state.incidents.map((inc) => {
      const { evidence: _, ...rest } = inc;
      return rest;
    }),
  };
}