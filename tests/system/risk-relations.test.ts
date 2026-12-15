// F-023 T074 (TS-19; FR-016, FS-INT-03): relating a risk to an issue or an interaction, and ending the relation.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { RiskRecordView } from "../../apps/web/src/features/risks/risk-client";
import { hubRowId } from "../../data/synthetic/hub-records";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { laidRisk, riskContractErrors } from "../support/risk-doors";
import { addTo, bodyOf, endOn, fieldOf } from "../support/risk-linking";
import { storedState } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

const relate = (profile: string, riskId: string, table: "issue" | "interaction", record: string) =>
  addTo(system, profile, riskId, "/related", { table, record });

/** A Retail-facing issue: the Network-only engager may not open it. */
const retailIssue = () => String(system.records.readRows("srih_issues").find((row) => row.srih_scope === 100000001)!.srih_issueid);

async function relatedByOwner(riskId: string) {
  const record = hubRowId("issue", 1);
  const reply = await relate("engagerOwner", riskId, "issue", record);
  expect(reply.status, reply.text).toBe(201);
  expect(riskContractErrors("RiskRecordView", reply.body)).toEqual([]);
  return (reply.body as unknown as RiskRecordView).related.find((each) => each.id === record)!;
}

describe("TS-19 relating (FR-016)", () => {
  it("fr_016 the owner relates an issue and an interaction, shown with title and status", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    expect((await relatedByOwner(risk.id)).title).toContain("Synthetic issue");
    const reply = await relate("engagerOwner", risk.id, "interaction", hubRowId("interaction", 1));
    expect(reply.status, reply.text).toBe(201);
    const view = reply.body as unknown as RiskRecordView;
    expect(view.related.find((each) => each.table === "interaction")?.title).toContain("Synthetic meeting");
    expect(view.counts).toMatchObject({ issues: 1, interactions: 1 });
  });

  it("fr_019 a hidden record and a missing one are refused with one body", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const before = storedState(system);
    const hidden = await relate("engagerOwner", risk.id, "issue", retailIssue());
    const missing = await relate("engagerOwner", risk.id, "issue", randomUUID());
    expect(fieldOf(hidden)).toEqual([400, "record"]);
    expect(bodyOf(hidden)).toEqual(bodyOf(missing));
    expect(storedState(system)).toBe(before);
  });

  it("fs_int_03 the same record is not related twice", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    await relatedByOwner(risk.id);
    const before = storedState(system);
    expect(fieldOf(await relate("lead", risk.id, "issue", hubRowId("issue", 1)))).toEqual([400, "relation"]);
    expect(storedState(system)).toBe(before);
  });
});

describe("TS-19 ending and who may (FR-016)", () => {
  it("fr_016 the owner ends a relation, which is kept as archived", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const relation = await relatedByOwner(risk.id);
    const stored = system.records.readRows("srih_riskrelations").length;
    const reply = await endOn(system, "engagerOwner", risk.id, `/related/${relation.relationId}`, relation.version);
    expect(reply.status, reply.text).toBe(200);
    expect((reply.body as unknown as RiskRecordView).related).toEqual([]);
    expect(system.records.readRows("srih_riskrelations")).toHaveLength(stored);
  });

  it("fr_016 an engager who is not the owner may neither add nor end", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const relation = await relatedByOwner(risk.id);
    const before = storedState(system);
    expect((await relate("relOwner", risk.id, "interaction", hubRowId("interaction", 1))).status).toBe(403);
    expect((await endOn(system, "relOwner", risk.id, `/related/${relation.relationId}`, relation.version)).status).toBe(403);
    expect(storedState(system)).toBe(before);
  });

  it("fr_009 an archived risk takes no relation change", async () => {
    const risk = laidRisk("RSK-ARCHIVED");
    const before = storedState(system);
    expect(fieldOf(await relate("lead", risk.id, "issue", hubRowId("issue", 1)))).toEqual([400, "state"]);
    expect(fieldOf(await endOn(system, "lead", risk.id, `/related/${randomUUID()}`, "1"))).toEqual([400, "state"]);
    expect(storedState(system)).toBe(before);
  });

  it("fr_016 another risk's relation is not ended through this risk", async () => {
    const relation = await relatedByOwner(laidRisk("RSK-OWN-ENGAGER").id);
    const before = storedState(system);
    expect((await endOn(system, "lead", laidRisk("RSK-OWN-SELEAD").id, `/related/${relation.relationId}`, relation.version)).status).toBe(404);
    expect(storedState(system)).toBe(before);
  });
});
