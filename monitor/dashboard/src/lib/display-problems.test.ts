import assert from "node:assert/strict";
import {
  displayStatusForNode,
  nodeDisplay,
  openIncidentsOnNode,
  systemProblemCounts,
} from "./display-problems";
import type { Incident, NodeState } from "./types";

function inc(partial: Partial<Incident> & Pick<Incident, "id" | "node" | "summary">): Incident {
  return {
    system: "igsystem",
    severity: "atencao",
    firstSeen: "2026-12-17T08:00:00-03:00",
    lastSeen: "2026-12-18T10:30:00-03:00",
    count: 1,
    open: true,
    ...partial,
  };
}

const sheetsUnknown: NodeState = {
  status: "desconhecido",
  msg: "Conta Google Sheets (sem teste de token nesta varredura).",
  checkedAt: "2026-12-18T11:00:00-03:00",
};

const sheetsFailInc = inc({
  id: "igsystem:sheets:invalid_grant",
  node: "sheets",
  severity: "falha",
  summary: "A chave do Google foi recusada.",
  hourly: true,
});

assert.equal(
  displayStatusForNode(sheetsUnknown, [sheetsFailInc], true),
  "falha",
  "open hourly failure keeps sheets visible as falha when node is desconhecido",
);
assert.equal(displayStatusForNode(sheetsUnknown, [sheetsFailInc], false), "desconhecido", "public view uses raw node");

const nd = nodeDisplay(sheetsUnknown, [sheetsFailInc], "igsystem", "sheets", true);
assert.equal(nd.status, "falha");
assert.equal(nd.hourlyOnly, true);

const incidents: Incident[] = [
  sheetsFailInc,
  inc({ id: "igsystem:worker:run_failed", node: "worker", summary: "Run #199 falhou." }),
  inc({ id: "igsystem:mls:lander_missing", node: "mls", summary: "847 landers." }),
];

const counts = systemProblemCounts(
  {
    worker: { status: "atencao", msg: "run", checkedAt: "" },
    mls: { status: "atencao", msg: "mls", checkedAt: "" },
    sheets: sheetsUnknown,
    web: { status: "ok", msg: "ok", checkedAt: "" },
  },
  incidents,
  "igsystem",
  true,
);
assert.equal(counts.falhas, 1);
assert.equal(counts.atencoes, 2);

assert.equal(openIncidentsOnNode(incidents, "igsystem", "sheets").length, 1);

console.log("display-problems.test.ts: ok");