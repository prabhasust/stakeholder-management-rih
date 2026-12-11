// F-020 T029 (TS T-CHK-01; PC-01; FR-005, FS-ACC-03, FS-ACC-04, FS-ACC-06, FS-DM-01, FS-ADM-02, BRU-13, NFR-AI-05): a value
// that names a record the signed-in user may not open is not shown and leaves no row. CAP-C38 gives two engagers two
// different people: U1 (network) sees the network official and U3 (retail-facing) the retail official. The assistant is
// scripted to name both, so each user is shown only the one they may open.
//   - U3 is not shown the person and the organisation of the network scope, and no row holds their ids
//   - U1 is shown them, and U3's reply for a hidden id and for a made-up id is the same (no hint)
//   - an owner U3 may not open does not make a draft commitment appear
// Written before the checks (T034): it fails until the proposal door and its checks are built.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import {
  aiUsers, expectedFor, itemOwnedBy, keyForms, logRowsOf, openAndRequest, prepareAiCapture, scriptReply, shownForms, startAiCaptureSystem,
  START_LIMIT, valuesOfField, withIdReplaced, withoutCallIds,
} from "../helpers/ai-capture-door";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const { U1, U3 } = aiUsers();
const CASE = "CAP-C38";
beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

/** What the key shows one user under a field: the ids of people or organisations. */
const idsOf = (user: string, field: "people" | "organisations"): string[] => expectedFor(CASE, user).expectedProposal.filter((row) => row.field === field).map((row) => row.value);
/** The person and the organisation U1 may open and U3 may not: the key's difference between the two proposals. */
const hidden = () => ({
  people: idsOf(U1, "people").filter((id) => !idsOf(U3, "people").includes(id)),
  organisations: idsOf(U1, "organisations").filter((id) => !idsOf(U3, "organisations").includes(id)),
});
const hiddenIds = (): string[] => [...hidden().people, ...hidden().organisations];

describe("T-CHK-01 PC-01 what U3 may not open is not shown, and no row holds it", () => {
  it("fr_005 the key gives U3 something U1 may open: a person and an organisation (the case ran)", () => {
    expect(hidden().people, "a person only U1 may open").toHaveLength(1);
    expect(hidden().organisations, "an organisation only U1 may open").toHaveLength(1);
  });

  it("fs_acc_03 U3 is shown the key's values; the hidden person and organisation are in no value, no name list and no row", async () => {
    const itemId = itemOwnedBy(CASE, U3);
    const reply = await openAndRequest(system, U3, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(shownForms(reply)).toEqual(keyForms(expectedFor(CASE, U3)));
    expect([...reply.body.notKnownNames].sort(), "names shown as not known").toEqual([...expectedFor(CASE, U3).expectedNotKnownNames].sort());
    const rows = JSON.stringify(logRowsOf(system, itemId));
    expect(rows.length, "rows were stored").toBeGreaterThan(10);
    for (const id of hiddenIds()) {
      expect(reply.text, id).not.toContain(id);
      expect(rows, id).not.toContain(id);
    }
  });

  it("fs_acc_03 U1 is shown the same person and organisation, as the key says", async () => {
    const reply = await openAndRequest(system, U1, itemOwnedBy(CASE, U1));
    expect(reply.status, reply.text).toBe(200);
    expect(shownForms(reply)).toEqual(keyForms(expectedFor(CASE, U1)));
    for (const id of hiddenIds()) expect(reply.text, id).toContain(id);
  });

  it("fs_acc_04 U3's reply for a hidden id and for a made-up id is the same: no hint that the record exists", async () => {
    const asHidden = await openAndRequest(system, U3, itemOwnedBy(CASE, U3));
    expect(asHidden.status, asHidden.text).toBe(200);

    await prepareAiCapture(system);
    const madeUp = Object.fromEntries(hiddenIds().map((id) => [id, randomUUID()]));
    scriptReply(system, CASE, (reply) => hiddenIds().reduce((changed, id) => withIdReplaced(changed, id, madeUp[id]), reply));
    const asMadeUp = await openAndRequest(system, U3, itemOwnedBy(CASE, U3));
    expect(asMadeUp.status, asMadeUp.text).toBe(200);
    expect(withoutCallIds(asMadeUp.body)).toEqual(withoutCallIds(asHidden.body));
  });

  it("fs_acc_06 an owner U3 may not open does not bring a draft commitment: nothing is shown for it and no row holds the id", async () => {
    const [person] = hidden().people;
    scriptReply(system, CASE, (reply) => ({
      ...reply,
      deadlines: [{ title: "Send the briefing note", madeBy: "client", dueDate: "2026-12-30", dateAsWritten: "30 December", ownerPersonId: person }],
    }));
    const itemId = itemOwnedBy(CASE, U3);
    const reply = await openAndRequest(system, U3, itemId);
    expect(reply.status, reply.text).toBe(200);
    expect(valuesOfField(reply, "deadlines")).toEqual([]);
    expect(reply.text).not.toContain(person);
    expect(JSON.stringify(logRowsOf(system, itemId))).not.toContain(person);
  });
});
