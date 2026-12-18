// F-023 T067 (TS-09; FR-007, FR-021, NFR-DAT-01): changing a risk's owner through the started system: who may, who may
// be named, what the "own" right then does, and what the history keeps.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { auditedHistoryOf } from "../support/register-owners";
import { laidRisk, riskContractErrors, riskDoors } from "../support/risk-doors";
import { pageOf, storedState, users, versionOfRisk } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

const tokenOf = (profile: string) => system.tokenFor(users()[profile]);
const riskRow = (id: string) => system.records.readRows("srih_risks").find((row) => row.srih_riskid === id)!;

async function changeOwner(profile: string, riskId: string, owner: string) {
  const token = await tokenOf(profile);
  const version = await versionOfRisk(system, token, riskId);
  return riskDoors.change(system, token, "PUT", `/${riskId}/owner`, { owner }, { version });
}

describe("TS-09 changing the owner (FR-007)", () => {
  it.each(["lead", "steward", "engagerOwner"])("fr_007 %s, who may change the risk, names another owner", async (profile) => {
    const risk = laidRisk("RSK-READY");
    const reply = await changeOwner(profile, risk.id, users().relOwner);
    expect(reply.status, reply.text).toBe(200);
    expect(riskContractErrors("RiskRecordView", reply.body)).toEqual([]);
    expect(riskRow(risk.id)._srih_responsibleperson_value).toBe(users().relOwner);
  });

  // An engager changes only their own risks, so one who is not the owner is refused like a reader.
  it.each(["relOwner", "execFull", "approver"])("fr_007 %s is refused and nothing changes", async (profile) => {
    const risk = laidRisk("RSK-READY");
    const before = storedState(system);
    expect((await changeOwner(profile, risk.id, users().relOwner)).status).toBe(403);
    expect(storedState(system)).toBe(before);
  });

  it.each(["execFull", "approver", "retailOwner", "relOwnerOnly", "admin"])("fr_007 %s cannot be named owner, and the earlier owner is kept", async (profile) => {
    const risk = laidRisk("RSK-READY");
    const before = storedState(system);
    const reply = await changeOwner("lead", risk.id, users()[profile]);
    expect([reply.status, (reply.body as { field?: string }).field], reply.text).toEqual([400, "owner"]);
    expect(storedState(system)).toBe(before);
  });

  it("fr_007 the own right moves with the owner", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const mayEscalate = async (profile: string) => (await pageOf(system, await tokenOf(profile), risk.id)).riskActions.mayEscalate;
    expect([await mayEscalate("engagerOwner"), await mayEscalate("relOwner")]).toEqual([true, false]);
    expect((await changeOwner("lead", risk.id, users().relOwner)).status).toBe(200);
    expect([await mayEscalate("engagerOwner"), await mayEscalate("relOwner")]).toEqual([false, true]);
    const token = await tokenOf("engagerOwner");
    const refused = await riskDoors.change(system, token, "PUT", `/${risk.id}/escalation`, { level: "elt" }, { version: await versionOfRisk(system, token, risk.id) });
    expect(refused.status).toBe(403);
  });
});

describe("TS-09 the change history (NFR-DAT-01)", () => {
  it("nfr_dat_01 the history says who changed the owner, when, from whom and to whom", async () => {
    const risk = laidRisk("RSK-READY");
    expect((await changeOwner("lead", risk.id, users().relOwner)).status).toBe(200);
    const history = await auditedHistoryOf(system, "risk", risk.id);
    const change = history.find((entry) => (entry.changes ?? []).some((each) => each.field === "responsiblePerson" && each.new === users().relOwner));
    expect(change, "the owner change in the change history").toBeDefined();
    expect(change!.by).toBe(users().lead);
    expect(Date.parse(String(change!.at))).not.toBeNaN();
    expect(change!.changes!.find((each) => each.field === "responsiblePerson")!.earlier).toBe(users().engagerOwner);
  });
});
