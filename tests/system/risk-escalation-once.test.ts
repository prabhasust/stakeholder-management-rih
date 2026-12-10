// F-023 T061 (TS-14, TS-15, TS-16; FR-005, FR-012, FR-013, SIM-MCK-05): one escalation, one event, whatever is sent
// twice; and the list of escalated risks.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { EscalationResult, RiskPage } from "../../apps/web/src/features/risks/risk-client";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { laidRisk, riskContractErrors, riskDoors, riskKey, riskLayout } from "../support/risk-doors";
import { users, versionOfRisk } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

const eventsOf = (riskId: string) => system.records.readRows("srih_escalationevents").filter((row) => row._srih_risk_value === riskId);
const historyOf = (riskId: string) => system.records.readRows("srih_riskescalations").filter((row) => row._srih_risk_value === riskId);

async function ready() {
  const token = await system.tokenFor(users().lead);
  const risk = laidRisk("RSK-READY");
  const version = await versionOfRisk(system, token, risk.id);
  const send = (level: "elt" | "board", headers: { key?: string; version?: string } = {}) =>
    riskDoors.change(system, token, "PUT", `/${risk.id}/escalation`, { level }, { version, ...headers });
  return { token, risk, version, send };
}

describe("T061 once only (FR-005, FR-013)", () => {
  it("fr_005 two saves of the same version give one 200, one 412 and one event", async () => {
    const { risk, send } = await ready();
    const replies = await Promise.all([send("elt", { key: randomUUID() }), send("elt", { key: randomUUID() })]);
    expect(replies.map((reply) => reply.status).sort()).toEqual([200, 412]);
    expect(eventsOf(risk.id)).toHaveLength(1);
    expect(historyOf(risk.id)).toHaveLength(1);
  });

  it("sim_con_04 the same request sent again gives the same answer and no second event", async () => {
    const { risk, send } = await ready();
    const key = randomUUID();
    const first = await send("elt", { key });
    const again = await send("elt", { key });
    expect([first.status, again.status]).toEqual([200, 200]);
    expect(again.body).toEqual(first.body);
    expect(eventsOf(risk.id)).toHaveLength(1);
  });

  it("sim_con_04 the same request sent again after the kept replies are gone makes no second event", async () => {
    // A restart forgets every kept reply, so a late repeat arrives as a new request holding the old version.
    const { risk, send } = await ready();
    expect((await send("elt", { key: randomUUID() })).status).toBe(200);
    expect((await send("elt", { key: randomUUID() })).status).toBe(412);
    expect(eventsOf(risk.id)).toHaveLength(1);
  });

  it("fr_013 ELT and then Board give two events; the same level again changes nothing", async () => {
    const { token, risk, send } = await ready();
    expect((await send("elt")).status).toBe(200);
    expect((await send("board", { version: await versionOfRisk(system, token, risk.id) })).status).toBe(200);
    const version = await versionOfRisk(system, token, risk.id);
    const same = await send("board", { version });
    expect(same.status, same.text).toBe(200);
    expect(same.body).toMatchObject({ changed: false, notified: 0, notNotifiedCount: 0, noContactsSet: false } satisfies Partial<EscalationResult>);
    expect(await versionOfRisk(system, token, risk.id)).toBe(version);
    expect(eventsOf(risk.id)).toHaveLength(2);
    expect(historyOf(risk.id)).toHaveLength(2);
  });

  it("sim_mck_05 a store that does not answer in time gives 'could not confirm'", async () => {
    const { send } = await ready();
    system.records.setFault("slow");
    try {
      const reply = await send("elt");
      expect([reply.status, (reply.body as { type: string }).type]).toEqual([503, "urn:srih:problem:outcome_unknown"]);
    } finally {
      system.records.setFault("none");
    }
  }, 60_000);
});

describe("T061 sensitivity of an escalated risk (FR-005)", () => {
  // F-006's scope-change door refuses every caller until F-049 builds it, so nothing can raise a risk's sensitivity
  // yet. This holds that true: when it changes, the test fails and the escalated case has to be written.
  it("fr_005 no door raises the sensitivity of an escalated risk yet, and no event is made by asking", async () => {
    const risk = laidRisk("RSK-ESC-ELT");
    const token = await system.tokenFor(users().lead);
    const before = eventsOf(risk.id).length;
    const reply = await callBackend(system, token, "POST", `/api/v1/records/risk/${risk.id}/scope-change`, {
      body: { version: await versionOfRisk(system, token, risk.id), scope: "network", sensitivity: "restricted" },
      headers: { "idempotency-key": randomUUID() },
    });
    expect(reply.status, reply.text).toBe(403);
    expect(eventsOf(risk.id)).toHaveLength(before);
  });
});

describe("T061 the escalated list (FR-012)", () => {
  async function escalatedIds(profile: string, query = ""): Promise<string[]> {
    const reply = await callBackend(system, await system.tokenFor(users()[profile]), "GET", `/api/v1/risks/escalated${query}`);
    expect(reply.status, reply.text).toBe(200);
    expect(riskContractErrors("RiskPage", reply.body)).toEqual([]);
    return (reply.body as unknown as RiskPage).rows.map((row) => row.id);
  }

  it("fr_012 lists the escalated risks the user may open, newest first, and by level", async () => {
    const newestFirst = riskLayout().risks.filter((risk) => risk.escalation !== null)
      .sort((first, second) => second.escalation!.on.localeCompare(first.escalation!.on));
    // The lead's whole list comes from the key: it also holds the escalated risk F-026 added (ACV-RSK-ESC), which the risk plan does not.
    const keyed = riskKey().entries.filter((entry) => entry.seededUser === users().lead)
      .flatMap((entry) => entry.register.filter((view) => JSON.stringify(view.filter) === JSON.stringify({ escalated: true })));
    expect(keyed.length).toBeGreaterThan(0);
    expect(keyed[0].ids).toEqual(expect.arrayContaining(newestFirst.map((risk) => risk.id)));
    expect(await escalatedIds("lead")).toEqual(keyed[0].ids);
    expect(await escalatedIds("lead", "?level=board")).toEqual(newestFirst.filter((risk) => risk.escalation!.level === "board").map((risk) => risk.id));
    expect(await escalatedIds("retailOwner")).toEqual(newestFirst.filter((risk) => risk.scope === "retail-facing").map((risk) => risk.id));
  });

  it("fr_012 a cleared risk leaves the list", async () => {
    const token = await system.tokenFor(users().lead);
    const risk = laidRisk("RSK-ESC-ELT");
    const version = await versionOfRisk(system, token, risk.id);
    const cleared = await riskDoors.change(system, token, "POST", `/${risk.id}/escalation/clear`, { note: "Answered." }, { version });
    expect(cleared.status, cleared.text).toBe(200);
    expect(await escalatedIds("lead")).not.toContain(risk.id);
  });
});
