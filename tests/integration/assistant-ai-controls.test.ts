// T028 (US3; FR-010, FR-018, FR-019, SC-004 switch part, SC-011; Story 3 scenarios 1 to 6; FS-AIG-01, FS-AIG-02,
// FS-AIG-06, FS-AIC-01, NFR-AVL-10, BRU-02, BI-18): the hub administrator's AI controls through the started system.
//   T-CTL-01 AI off: `ai_switched_off`, nothing sent to the assistant, the three record doors still answer
//   T-CTL-02 U4 switches off then on: the next question follows; the change is logged with old and new hashes
//   T-CTL-03 U1 (not an administrator) changing the switch or a mode: 403, nothing changes, the refusal logged
//   T-CTL-04 a field with no row is `suggest`          T-CTL-05 U4 sets off then suggest: read back at once
//   T-CTL-06 `auto` is refused 422, with or without an approver name   T-CTL-08 reads during a change see old or new
//   T-CTL-10 the seven listed fields answer; any other field is 400 naming `column`, no row
//   T-CTL-11 AI switched off while a question is in flight: that question is still answered, the next is not sent
//   T-CTL-13 the list of field modes: empty before any is set, then the row that was set
// Synthetic data only.
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SIMULATED_CITATION_ORIGINS } from "../../mocks/assistant/answers";
import { askHub, callHub, contractProblems, mockCalls } from "../helpers/assistant-ask";
import { U1, U4 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const SWITCH = "/api/v1/ai/switch";
const FIELD_MODES = "/api/v1/ai/field-modes";
const SEVEN_FIELDS = ["summary", "sentiment", "topics", "people", "organisations", "roles", "deadlines"];

/** The hash the access log holds for a setting value: SHA-256 of its JSON text (F-006 FR-031). */
const valueHash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");

/** A seeded Network General interaction (U1 may open it): its id and subject. */
function networkInteraction(): { id: string; subject: string } {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ scope: string; sensitivity: string; mockSeedForm: Record<string, unknown> }> };
  const row = seed.records.find((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions" && record.scope === "network"
    && record.sensitivity === "general" && record.mockSeedForm.srih_status === "confirmed" && record.mockSeedForm.statecode === 0);
  if (!row) throw new Error("The records seed has no confirmed Network General interaction.");
  return { id: String(row.mockSeedForm.srih_interactionid), subject: String(row.mockSeedForm.srih_subject) };
}

describe("T028 the AI controls through the started system (US3)", () => {
  let system: StartedSystem;
  let asU1: string;
  let asU4: string;
  const interaction = networkInteraction();

  const setSwitch = (enabled: boolean, token = asU4) => callHub(system, "PUT", SWITCH, token, { enabled });
  const readSwitch = async () => (await callHub(system, "GET", SWITCH, asU1)).json().enabled as boolean;
  const modePath = (column: string, table = "capture-item") => `${FIELD_MODES}/${table}/${column}`;
  const settingsChanges = () => system.records.accessLogRows().filter((row) => row.srih_action === "settings-change");

  /** Plants an answer citing the interaction and asks it as U1. */
  async function askPlanted(beforeReply?: () => Promise<void>) {
    const question = `Synthetic AI control question ${randomUUID()}?`;
    system.assistant.plantAnswer({
      question, text: "Synthetic planted answer for the AI controls.", beforeReply,
      citationUrls: [`${SIMULATED_CITATION_ORIGINS.hubOrigin}/records/interaction/${interaction.id}`],
    });
    return askHub(system, { token: asU1, body: { question } });
  }

  beforeAll(async () => {
    system = await startSystem({ write: () => undefined });
    asU1 = await system.tokenFor(U1);
    asU4 = await system.tokenFor(U4);
  }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("T-CTL-13 us3_s4 before any mode is set the list is empty and valid against the contract", async () => {
    const listed = await callHub(system, "GET", FIELD_MODES, asU4);
    expect(listed.status).toBe(200);
    expect(listed.json()).toEqual({ fieldModes: [] });
  });

  it("T-CTL-04 us3_s4 a field with no row is suggest", async () => {
    const read = await callHub(system, "GET", modePath("summary"), asU1);
    expect(read.status).toBe(200);
    expect(read.json()).toEqual({ table: "capture-item", column: "summary", mode: "suggest" });
    expect(contractProblems("AiFieldMode", read.json())).toEqual([]);
  });

  it("T-CTL-01 us3_s1 with AI off a question is ai_switched_off, nothing is sent, and the three record doors answer", async () => {
    expect((await setSwitch(false)).status).toBe(200);
    try {
      const callsBefore = mockCalls(system).length;
      const reply = await askHub(system, { token: asU1, body: { question: "Synthetic question while AI is off?" } });
      expect(reply.status).toBe(200);
      expect(reply.json()).toEqual({ outcome: "ai_switched_off", requestId: reply.json().requestId });
      expect(mockCalls(system).length).toBe(callsBefore);
      const doors = await Promise.all([
        callHub(system, "GET", "/api/v1/records/interaction?fields=subject", asU1),
        callHub(system, "GET", `/api/v1/records/interaction/${interaction.id}?fields=subject`, asU1),
        callHub(system, "POST", "/api/v1/records/interaction/search", asU1, { keyword: interaction.subject.slice(0, 20), fields: ["subject"] }),
      ]);
      expect(doors.map((door) => door.status)).toEqual([200, 200, 200]);
    } finally {
      await setSwitch(true);
    }
  });

  it("T-CTL-02 us3_s2 U4 switches off then on: the next question follows each change, and each change is logged", async () => {
    const before = settingsChanges().length;
    const off = await setSwitch(false);
    expect(off.status).toBe(200);
    expect(contractProblems("AiSwitch", off.json())).toEqual([]);
    expect(off.json().enabled).toBe(false);
    expect((await askHub(system, { token: asU1, body: { question: "Synthetic question after off?" } })).json().outcome).toBe("ai_switched_off");
    expect((await setSwitch(true)).json().enabled).toBe(true);
    expect((await askHub(system, { token: asU1, body: { question: "Synthetic question after on?" } })).json().outcome).toBe("no_sources_found");

    const added = settingsChanges().slice(before).filter((row) => row.srih_settingkey === "ai.enabled" && row.srih_outcome === "allowed");
    expect(added.map((row) => [row.srih_oldvaluehash, row.srih_newvaluehash])).toEqual([[valueHash(true), valueHash(false)], [valueHash(false), valueHash(true)]]);
    for (const row of added) {
      expect(row.srih_actinguser).toBe(U4);
      // When: the store stamps every entry it writes (F-006 contract, `createdon`).
      expect(Date.now() - Date.parse(String(row.createdon))).toBeLessThan(60_000);
    }
  });

  it("T-CTL-03 us3_s3 U1 may not change the switch or a mode: 403, nothing changes, the refusal is logged", async () => {
    const before = settingsChanges().length;
    const switched = await setSwitch(false, asU1);
    expect(switched.status).toBe(403);
    expect(switched.json().type).toBe("urn:srih:problem:not_allowed");
    expect(await readSwitch()).toBe(true);
    const moded = await callHub(system, "PUT", modePath("topics"), asU1, { mode: "off" });
    expect(moded.status).toBe(403);
    expect((await callHub(system, "GET", modePath("topics"), asU1)).json().mode).toBe("suggest");
    const refusals = settingsChanges().slice(before);
    expect(refusals).toHaveLength(2);
    for (const row of refusals) {
      expect(row.srih_outcome).toBe("refused");
      expect(row.srih_actinguser).toBe(U1);
    }
  });

  it("T-CTL-05 us3_s4 U4 sets off then suggest: each read returns it at once with who and when; T-CTL-13 lists it", async () => {
    for (const mode of ["off", "suggest"] as const) {
      const changed = await callHub(system, "PUT", modePath("sentiment"), asU4, { mode });
      expect(changed.status).toBe(200);
      expect(contractProblems("AiFieldMode", changed.json())).toEqual([]);
      const read = (await callHub(system, "GET", modePath("sentiment"), asU1)).json();
      expect(read).toMatchObject({ table: "capture-item", column: "sentiment", mode, approvedBy: U4 });
      expect(Date.now() - Date.parse(read.approvedOn)).toBeLessThan(60_000);
    }
    const listed = await callHub(system, "GET", FIELD_MODES, asU4);
    expect(listed.status).toBe(200);
    expect(Object.keys(listed.json())).toEqual(["fieldModes"]);
    expect(listed.json().fieldModes).toEqual([expect.objectContaining({ table: "capture-item", column: "sentiment", mode: "suggest", approvedBy: U4 })]);
    for (const row of listed.json().fieldModes) expect(contractProblems("AiFieldMode", row)).toEqual([]);
    expect(contractProblems("AiFieldMode", { ...listed.json().fieldModes[0], extra: "refused" })).not.toEqual([]);
    const logged = settingsChanges().filter((row) => row.srih_settingkey === "ai.fieldMode:capture-item.sentiment");
    expect(logged.map((row) => row.srih_newvaluehash)).toEqual([valueHash("off"), valueHash("suggest")]);
  });

  it.each([
    ["without an approver name", { mode: "auto" }],
    ["with an approver name", { mode: "auto", approverName: "Synthetic Approver" }],
  ])("T-CTL-06 us3_s5 auto %s is 422 auto_not_available and the mode is unchanged", async (_name, body) => {
    const before = (await callHub(system, "GET", modePath("people"), asU1)).json().mode;
    const refused = await callHub(system, "PUT", modePath("people"), asU4, body);
    expect(refused.status).toBe(422);
    expect(refused.json().type).toBe("urn:srih:problem:auto_not_available");
    expect((await callHub(system, "GET", modePath("people"), asU1)).json().mode).toBe(before);
  });

  it("T-CTL-08 reads during a change see the old or the new value, never anything else", async () => {
    const reads = Array.from({ length: 10 }, () => callHub(system, "GET", SWITCH, asU1));
    const change = setSwitch(false);
    const seen = (await Promise.all(reads)).map((reply) => reply.json().enabled);
    await change;
    for (const value of seen) expect([true, false]).toContain(value);
    await setSwitch(true);
    expect(await readSwitch()).toBe(true);
  });

  it("T-CTL-10 us3_s6 each of the seven listed fields answers; any other field is 400 naming column, and no row is made", async () => {
    for (const column of SEVEN_FIELDS) expect((await callHub(system, "GET", modePath(column), asU1)).status, column).toBe(200);
    for (const [table, column] of [["interaction", "notes"], ["interaction", "stakeholderViews"], ["assessment", "comment"], ["capture-item", "status"]]) {
      const changed = await callHub(system, "PUT", modePath(column, table), asU4, { mode: "off" });
      expect(changed.status, `${table}/${column}`).toBe(400);
      expect(changed.json()).toMatchObject({ type: "urn:srih:problem:bad_request", field: "column" });
      expect((await callHub(system, "GET", modePath(column, table), asU1)).status).toBe(400);
    }
    const listed = (await callHub(system, "GET", FIELD_MODES, asU4)).json().fieldModes as Array<{ column: string }>;
    expect(listed.map((row) => row.column)).not.toEqual(expect.arrayContaining(["notes"]));
  });

  it("T-CTL-11 AI switched off while a question is in flight: that question is still answered; the next is not sent", async () => {
    try {
      const inFlight = await askPlanted(async () => { expect((await setSwitch(false)).status).toBe(200); });
      expect(inFlight.status).toBe(200);
      expect(inFlight.json().outcome).toBe("answered");
      const callsBefore = mockCalls(system).length;
      const next = await askHub(system, { token: asU1, body: { question: "Synthetic question after the switch?" } });
      expect(next.json().outcome).toBe("ai_switched_off");
      expect(mockCalls(system).length).toBe(callsBefore);
    } finally {
      await setSwitch(true);
    }
  });
});
