// F-023 T025 (TS-38; FR-019, NFR-RF-01): an escalation event and who it names are for the notification feature only.
// No risk reply carries an event or its recipients, and F-013's generic doors refuse the three new tables.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { laidRisk, riskDoors } from "../support/risk-doors";
import { users, versionOfRisk } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const eventIds = () => system.records.readRows("srih_escalationevents").map((row) => String(row.srih_escalationeventid));

/** No event id and no recipient list anywhere in the text of a reply. */
function expectNoEvent(text: string, label: string): void {
  for (const id of eventIds()) expect(text, label).not.toContain(id);
  expect(text, label).not.toMatch(/recipients|escalationevent|"event/i);
}

describe("TS-38 escalation events are not exposed (FR-019)", () => {
  it("nfr_rf_01 no read door carries an event or its recipients", async () => {
    expect(eventIds().length).toBeGreaterThan(0);
    const token = await system.tokenFor(users().lead);
    const replies = {
      page: await riskDoors.get(system, token, laidRisk("RSK-TWICE").id),
      list: await riskDoors.list(system, token, { status: "all", includeArchived: true, pageSize: 100 }),
      escalated: await riskDoors.escalated(system, token),
      settings: await riskDoors.settings(system, token),
    };
    for (const [door, reply] of Object.entries(replies)) {
      expect(reply.status, door).toBe(200);
      expectNoEvent(reply.text, door);
    }
  });

  it("nfr_rf_01 the escalate reply gives counts of who was told, never who", async () => {
    const token = await system.tokenFor(users().lead);
    const risk = laidRisk("RSK-READY");
    const reply = await riskDoors.change(system, token, "PUT", `/${risk.id}/escalation`, { level: "elt" }, { version: await versionOfRisk(system, token, risk.id) });
    expect(reply.status, reply.text).toBe(200);
    expectNoEvent(reply.text, "escalate");
    expect(Object.keys(reply.body).sort()).toEqual(["changed", "noContactsSet", "notNotifiedCount", "notified", "risk"]);
    system.records.reset();
  });

  it("fr_019 F-013's generic doors refuse the three new tables", async () => {
    const token = await system.tokenFor(users().lead);
    for (const table of ["risk-escalation", "escalation-event", "risk-relation"]) {
      const reply = await callBackend(system, token, "GET", `/api/v1/records/${table}?fields=id`);
      expect([400, 403, 404], `${table} ${reply.status}`).toContain(reply.status);
      expectNoEvent(reply.text, table);
    }
  });
});
