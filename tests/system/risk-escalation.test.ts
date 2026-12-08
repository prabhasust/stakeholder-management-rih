// F-023 T060 (TS-12, TS-13; FR-010, FR-011, FR-013, FR-014, FR-023; FS-RSK-02, FS-RSK-03): escalating a risk and
// clearing its escalation through the started system, with what is stored afterwards.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { EscalationResult, RiskRecordView } from "../../apps/web/src/features/risks/risk-client";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { laidRisk, riskContractErrors, riskDoors, riskKey, riskLayout } from "../support/risk-doors";
import { pageOf, storedState, users, versionOfRisk } from "../support/risk-writes";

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

async function clear(profile: string, riskId: string, body: unknown) {
  const token = await tokenOf(profile);
  const version = await versionOfRisk(system, token, riskId);
  return riskDoors.change(system, token, "POST", `/${riskId}/escalation/clear`, body, { version });
}

const resultOf = (reply: { status: number; text: string; body: unknown }): EscalationResult => {
  expect(reply.status, reply.text).toBe(200);
  expect(riskContractErrors("EscalationResult", reply.body)).toEqual([]);
  return reply.body as EscalationResult;
};

const problemOf = (reply: { status: number; body: unknown }) => [reply.status, (reply.body as { field?: string }).field];

const eventsOf = (riskId: string) => system.records.readRows("srih_escalationevents").filter((row) => row._srih_risk_value === riskId);

describe("T060 who may escalate and clear (FR-010, FR-011)", () => {
  it("fr_010 the owner escalates, and everyone who may open the risk sees level, who and when", async () => {
    const risk = laidRisk("RSK-READY");
    const result = resultOf(await escalate("engagerOwner", risk.id, "elt"));
    expect(result.changed).toBe(true);
    const seen = await pageOf(system, await tokenOf("execFull"), risk.id);
    expect(seen.escalation?.level).toBe("elt");
    expect(seen.escalation?.by.id).toBe(users().engagerOwner);
    expect(Date.parse(seen.escalation!.on)).not.toBeNaN();
    expect(seen.history[0]).toMatchObject({ entryType: "set", level: "elt", note: null, on: seen.escalation!.on });
  });

  it("fr_011 an S&E lead who is not the owner escalates and clears", async () => {
    const risk = laidRisk("RSK-READY");
    resultOf(await escalate("lead", risk.id, "board"));
    const reply = await clear("lead", risk.id, { note: "The matter was resolved." });
    expect(reply.status, reply.text).toBe(200);
    const view = reply.body as RiskRecordView;
    expect(riskContractErrors("RiskRecordView", view)).toEqual([]);
    expect(view.escalation).toBeNull();
    expect(view.history.map((line) => [line.entryType, line.level, line.note])).toEqual([
      ["clear", "board", "The matter was resolved."], ["set", "board", null],
    ]);
  });

  it.each(["steward", "relOwner", "execFull"])("fr_010 %s, who is not the owner, is refused both and nothing changes", async (profile) => {
    const ready = laidRisk("RSK-READY");
    const escalated = laidRisk("RSK-ESC-ELT");
    const before = storedState(system);
    expect((await escalate(profile, ready.id, "elt")).status).toBe(403);
    expect((await clear(profile, escalated.id, { note: "Not mine to clear." })).status).toBe(403);
    expect((await clear(profile, escalated.id, {})).status).toBe(403);
    expect(storedState(system)).toBe(before);
  });

  it("fr_010 a closed risk cannot be escalated, and a risk not escalated cannot be cleared", async () => {
    const before = storedState(system);
    expect(problemOf(await escalate("lead", laidRisk("RSK-CLOSED").id, "elt"))).toEqual([400, "level"]);
    expect(problemOf(await clear("lead", laidRisk("RSK-READY").id, { note: "Nothing to clear." }))).toEqual([400, "escalated"]);
    expect(storedState(system)).toBe(before);
  });

  it("fr_011 clearing needs a note", async () => {
    const risk = laidRisk("RSK-ESC-ELT");
    const before = storedState(system);
    expect(problemOf(await clear("lead", risk.id, {}))).toEqual([400, "note"]);
    expect(problemOf(await clear("lead", risk.id, { note: "   " }))).toEqual([400, "note"]);
    expect(storedState(system)).toBe(before);
  });
});

describe("T060 hidden words stay hidden (FR-019)", () => {
  async function changeAccessSetting(key: string, valueOf: (current: string[]) => string[]) {
    const admin = await tokenOf("admin");
    const view = (await callBackend(system, admin, "GET", "/api/v1/access/settings")).body as { settings: Record<string, string[]>; versions: Record<string, string> };
    const changed = await callBackend(system, admin, "PUT", `/api/v1/access/settings/${key}`, {
      body: { value: valueOf(view.settings[key]) }, headers: { "if-match": view.versions[key], "idempotency-key": randomUUID() },
    });
    expect(changed.status, changed.text).toBe(200);
  }

  it("fr_019 with the description hidden from the owner, the replies carry no clearing note", async () => {
    // The seeded column profile covers every role that may change a risk, so the owner's role is taken out of it.
    await changeAccessSetting("access.columnProfileRoles", (roles) => roles.filter((role) => role !== "engager"));
    await changeAccessSetting("access.hiddenFields", (fields) => [...fields, "risk.description"]);
    // RSK-TWICE already has clearing notes in its history.
    const risk = laidRisk("RSK-TWICE");
    const escalated = resultOf(await escalate("engagerOwner", risk.id, "elt"));
    expect(escalated.risk.maskedFields).toContain("note");
    expect(escalated.risk.history.every((line) => line.note === null)).toBe(true);
    const cleared = await clear("engagerOwner", risk.id, { note: "Words the owner may not read back." });
    expect(cleared.status, cleared.text).toBe(200);
    expect(cleared.text).not.toContain("Words the owner may not read back.");
    expect((cleared.body as RiskRecordView).history.every((line) => line.note === null)).toBe(true);
  });
});

describe("T060 the escalation event (FR-013, FR-014)", () => {
  async function setContacts(level: "elt" | "board", contacts: string[]) {
    const admin = await tokenOf("admin");
    const path = `/settings/escalation-contacts/${level}`;
    const list = (await callBackend(system, admin, "GET", `/api/v1/risks${path}`)).body as { version: string };
    const put = await riskDoors.change(system, admin, "PUT", path, { contacts }, { version: list.version });
    expect(put.status, put.text).toBe(200);
  }

  it("fr_013 one event is stored with exactly the eight fields, naming only contacts who may open the risk", async () => {
    const risk = laidRisk("RSK-READY");
    const expected = riskLayout().contacts.elt;
    const before = eventsOf(risk.id).length;
    const result = resultOf(await escalate("engagerOwner", risk.id, "elt"));
    const events = eventsOf(risk.id);
    expect(events).toHaveLength(before + 1);
    const event = events.at(-1)!;
    const recipients = JSON.parse(String(event.srih_recipients)) as string[];
    expect(recipients.length).toBe(result.notified);
    expect(recipients.length + result.notNotifiedCount).toBe(expected.length);
    expect(event).toMatchObject({
      _srih_risk_value: risk.id, srih_risktitle: risk.title, srih_riskrating: risk.rating, srih_level: "elt",
      _srih_flaggedby_value: users().engagerOwner, srih_notnotifiedcount: result.notNotifiedCount,
    });
    expect(event.srih_flaggedon).toBe(result.risk.escalation?.on);
    // Nothing of the risk's free text travels with the event.
    expect(Object.keys(event).filter((column) => /description|actions|category|likelihood|consequence/.test(column))).toEqual([]);
  });

  it("fr_013 the recipients and the count left out are the key's", async () => {
    const risk = laidRisk("RSK-READY");
    const expected = riskKey().entries.flatMap((entry) => entry.events).find((event) => event.riskId === risk.id && event.level === "elt")!;
    const result = resultOf(await escalate("engagerOwner", risk.id, "elt"));
    const event = eventsOf(risk.id).at(-1)!;
    expect(JSON.parse(String(event.srih_recipients))).toEqual(expected.recipients);
    expect([result.notNotifiedCount, result.noContactsSet]).toEqual([expected.notNotifiedCount, expected.noContactsSet]);
  });

  it("fr_014 with no contact set the reply says so, and a changed list applies to the next escalation", async () => {
    const risk = laidRisk("RSK-READY");
    const level = riskLayout().plan.emptyContactListLevel;
    await setContacts(level, []);
    const first = resultOf(await escalate("lead", risk.id, level));
    expect([first.noContactsSet, first.notified, first.notNotifiedCount]).toEqual([true, 0, 0]);

    await setContacts("elt", [users().lead]);
    const second = resultOf(await escalate("lead", risk.id, "elt"));
    expect([second.noContactsSet, second.notified, second.notNotifiedCount]).toEqual([false, 1, 0]);
    expect(JSON.parse(String(eventsOf(risk.id).at(-1)!.srih_recipients))).toEqual([users().lead]);
  });
});
