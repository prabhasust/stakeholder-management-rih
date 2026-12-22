// F-032 T090 (FR-004, FR-001, FS-NOT-04, FS-RSK-02, FS-RSK-03; T-ESC-01 to T-ESC-06): a risk escalation gives each contact who may open the
// risk one notification entry, in the same change set as the flag, the history line and the event. Run through the started system, as the
// risk escalation tests are. Who should be told is read from the pack's answer key (the event's recipients and the count left out), never
// from the hub's own code. What is checked is the entry (the row the store holds); the Teams message the `notification-send` job makes from
// a pending row is that job's own test (T051, T053) and is not claimed here.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { EscalationResult } from "../../apps/web/src/features/risks/risk-client";
import { escalationEventKey } from "../../packages/notification-rules/event-keys";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { laidRisk, riskDoors, riskKey, riskLayout } from "../support/risk-doors";
import { users, versionOfRisk } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

const tokenOf = (profile: string) => system.tokenFor(users()[profile]);

async function escalate(profile: string, riskId: string, level: "elt" | "board") {
  const token = await tokenOf(profile);
  const version = await versionOfRisk(system, token, riskId);
  return riskDoors.change(system, token, "PUT", `/${riskId}/escalation`, { level }, { version });
}

const resultOf = (reply: { status: number; text: string; body: unknown }): EscalationResult => {
  expect(reply.status, reply.text).toBe(200);
  return reply.body as EscalationResult;
};

async function setContacts(level: "elt" | "board", contacts: string[]) {
  const admin = await tokenOf("admin");
  const path = `/settings/escalation-contacts/${level}`;
  const list = (await callBackend(system, admin, "GET", `/api/v1/risks${path}`)).body as { version: string };
  const put = await riskDoors.change(system, admin, "PUT", path, { contacts }, { version: list.version });
  expect(put.status, put.text).toBe(200);
}

type Row = Record<string, unknown>;
const notificationsOf = (riskId: string): Row[] => system.records.readRows("srih_notifications").filter((row) => row.srih_record === riskId);
const eventsOf = (riskId: string): Row[] => system.records.readRows("srih_escalationevents").filter((row) => row._srih_risk_value === riskId);
const told = (rows: Row[]): string[] => rows.map((row) => String(row.srih_recipient)).sort();

describe("T090 each contact who may open the risk gets one entry (T-ESC-01, T-ESC-03; FR-004, FS-NOT-04)", () => {
  it("fr_004 the contacts the key names get one risk-escalated entry each, pending, tied to the event, and the reply's counts are the key's", async () => {
    const risk = laidRisk("RSK-READY");
    const expected = riskKey().entries.flatMap((entry) => entry.events).find((event) => event.riskId === risk.id && event.level === "elt")!;
    expect(expected.recipients.length).toBeGreaterThanOrEqual(2);
    const result = resultOf(await escalate("engagerOwner", risk.id, "elt"));
    const rows = notificationsOf(risk.id);
    expect(told(rows)).toEqual([...expected.recipients].sort());
    const event = eventsOf(risk.id).at(-1)!;
    for (const row of rows) {
      expect(row).toMatchObject({ srih_kind: "risk-escalated", srih_teamsstate: "pending", srih_recordtable: "risk" });
      expect(String(row.srih_eventkey)).toBe(escalationEventKey(String(event.srih_escalationeventid)));
    }
    expect([result.notified, result.notNotifiedCount]).toEqual([expected.recipients.length, expected.notNotifiedCount]);
  });

  it("fr_004 a contact who may not open the risk gets nothing, and the person who set the flag is told how many were left out", async () => {
    // The S&E lead sees every risk; the general engager is cleared for General only, so a restricted risk is closed to them.
    const risk = riskLayout().risks.find((candidate) => candidate.sensitivity === "restricted" && candidate.status === "open" && !candidate.archived && candidate.escalation === null)!;
    await setContacts("elt", [users().lead, users().engagerGeneral]);
    const result = resultOf(await escalate("lead", risk.id, "elt"));
    expect([result.notified, result.notNotifiedCount]).toEqual([1, 1]);
    expect(told(notificationsOf(risk.id))).toEqual([users().lead]);
    expect(JSON.stringify(result)).not.toContain(users().engagerGeneral);
  });

  it("fr_004 the row holds ids only: no title, rating or note", async () => {
    const risk = laidRisk("RSK-READY");
    resultOf(await escalate("engagerOwner", risk.id, "elt"));
    const text = JSON.stringify(notificationsOf(risk.id));
    expect(text).not.toContain(risk.title);
    expect(Object.keys(notificationsOf(risk.id)[0]).filter((column) => /title|rating|note|description/.test(column))).toEqual([]);
  });
});

describe("T090 a second flag is a second event only when the level changes (T-ESC-02; FR-004)", () => {
  it("fr_004 the same level again writes no event and no entry; ELT to Board tells the Board's contacts once", async () => {
    const risk = laidRisk("RSK-READY");
    resultOf(await escalate("lead", risk.id, "elt"));
    const afterFirst = notificationsOf(risk.id).length;
    const again = resultOf(await escalate("lead", risk.id, "elt"));
    expect(again.changed).toBe(false);
    expect(notificationsOf(risk.id)).toHaveLength(afterFirst);
    const board = resultOf(await escalate("lead", risk.id, "board"));
    expect(board.changed).toBe(true);
    const boardKey = escalationEventKey(String(eventsOf(risk.id).at(-1)!.srih_escalationeventid));
    const boardRows = notificationsOf(risk.id).filter((row) => row.srih_eventkey === boardKey);
    expect(boardRows).toHaveLength(board.notified);
    expect(told(boardRows)).toEqual([...new Set(told(boardRows))]);
  });
});

describe("T090 restricted or ring-fenced risks, and the contact list (T-ESC-04 to T-ESC-06; FR-004)", () => {
  it("fr_004 a restricted risk gives an entry with Teams not allowed", async () => {
    const restricted = riskLayout().risks.find((candidate) => candidate.sensitivity === "restricted" && candidate.status === "open" && !candidate.archived && candidate.escalation === null);
    expect(restricted, "the pack holds an open, unescalated restricted risk").toBeDefined();
    const result = resultOf(await escalate("lead", restricted!.id, "elt"));
    const rows = notificationsOf(restricted!.id);
    expect(rows).toHaveLength(result.notified);
    for (const row of rows) expect(row.srih_teamsallowed).toBe("no");
  });

  it("fr_004 a general network risk gives entries Teams may send", async () => {
    const risk = laidRisk("RSK-READY");
    resultOf(await escalate("engagerOwner", risk.id, "elt"));
    expect(notificationsOf(risk.id).length).toBeGreaterThan(0);
    expect(["general", "sensitive"]).toContain(risk.sensitivity);
    for (const row of notificationsOf(risk.id)) expect(row.srih_teamsallowed).toBe("yes");
  });

  it("fr_004 a changed contact list changes the next escalation, with no release; an empty list gives no entry and says so", async () => {
    const risk = laidRisk("RSK-READY");
    await setContacts("elt", [users().lead]);
    const second = resultOf(await escalate("lead", risk.id, "elt"));
    expect([second.notified, second.notNotifiedCount, second.noContactsSet]).toEqual([1, 0, false]);
    expect(told(notificationsOf(risk.id))).toEqual([users().lead]);

    const other = laidRisk("RSK-ESC-ELT");
    expect(other.escalation).not.toBeNull();
    const level = riskLayout().plan.emptyContactListLevel;
    await setContacts(level, []);
    const fresh = laidRisk("RSK-TWICE");
    const empty = resultOf(await escalate("lead", fresh.id, level));
    expect([empty.noContactsSet, empty.notified, empty.notNotifiedCount]).toEqual([true, 0, 0]);
    expect(notificationsOf(fresh.id)).toHaveLength(0);
  });
});
