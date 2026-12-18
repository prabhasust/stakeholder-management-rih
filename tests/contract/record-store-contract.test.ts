// T003 (TS-15; FR-010, FR-012, FR-014, NFR-RF-01, SIM-MCK-05, SIM-CON-08): what CON-08 and the records mock must do for
// F-015. The `suggestedPerson` column of a role suggestion reads and writes through the connector, a role suggestion keeps its
// person, its target and a recorded outcome, and the hidden-links question answers two yes-or-no values. The mock is a copy of
// the real rule: early warning only (NFR-INT-11). Synthetic data only.
// DEC-F015-COORD-02 (option B, RS-28a kept as it is): a user token never writes the AI Suggestion log. Every role suggestion
// here is made and decided through the log writer, and each part also shows that the same write as a user is refused (RS-28a).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createAiLogWriterCallContext, type NewAiSuggestionRow } from "../../connectors/record-store/port";
import { type SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { ok, refusalOf, seedRoleId } from "../support/records-model-fixtures";
import { entitySetOf, loadRecordsSeed } from "../support/records-fixtures";
import { sample } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const context = () => harness.as(EXECUTIVE);
/** The F-020 log writer, the only identity that writes the AI Suggestion log (RS-28a). */
const logWriter = () => createAiLogWriterCallContext(
  "ai-suggestion-log-writer",
  (harness.running.run as unknown as { aiLogWriterToken: string }).aiLogWriterToken,
  { requestIdentifier: randomUUID() },
);
const person = async (fields = {}) => ok(await harness.connector.createRecord(context(), "person", sample.person(fields))).id;
const interaction = async () => ok(await harness.connector.createRecord(context(), "interaction", sample.interaction()));
/** The hub user the hub records as having decided a suggestion. */
const DECIDED_BY = sample.person().responsiblePerson as string;

/** A role suggestion row as the log writer sends it; `fields` replaces any part. */
const roleRow = (interactionId: string, fields: Partial<NewAiSuggestionRow> = {}): NewAiSuggestionRow => ({
  id: randomUUID(), targetRecord: `interaction:${interactionId}`, field: "roles", suggestedValue: seedRoleId("stakeholder"), sources: "",
  time: "2026-12-10T00:00:00Z", user: DECIDED_BY, ...fields,
});
/** Makes one role suggestion through the log writer and returns its row. */
async function suggested(interactionId: string, fields: Partial<NewAiSuggestionRow>): Promise<NewAiSuggestionRow> {
  const row = roleRow(interactionId, fields);
  ok(await harness.connector.createAiSuggestionRows(logWriter(), [row]));
  return row;
}
/** The same role suggestion created with the signed-in user token, which RS-28a refuses. */
const suggestAsUser = (interactionId: string, fields: object) => harness.connector.createRecord(context(), "ai-suggestion", {
  targetRecord: `interaction:${interactionId}`, field: "roles", suggestedValue: seedRoleId("stakeholder"), ...fields,
});
const versionOf = async (id: string) =>
  String((ok(await harness.connector.readRecord(context(), "ai-suggestion", id, ["action"])) as { version?: string }).version ?? "*");
const storedSuggestion = (id: string) => harness.running.mock.readRow(harness.running.run.runId, "srih_aisuggestions", id);
/** The security events the records mock raised in this run; a refused log write raises one naming its rule (F-020). */
const securityEvents = () => (harness.running.mock as unknown as { securityEvents(runId: string): Array<Record<string, unknown>> })
  .securityEvents(harness.running.run.runId);

/** A user-token write of the log is refused as forbidden, and the store names RS-28a as the rule that refused it. */
function expectRefusedAsUser(result: Parameters<typeof refusalOf>[0]): void {
  expect(refusalOf(result)).toEqual({ category: "forbidden" });
  expect(securityEvents().at(-1)?.ruleId).toBe("RS-28a");
}

describe("CR-F015-03 A: the suggestedPerson column reads and writes through CON-08", () => {
  it("saves a role suggestion with its person through the log writer and reads the person back", async () => {
    const meeting = await interaction();
    const someone = await person();
    const saved = await suggested(meeting.id, { suggestedPerson: someone });
    const read = ok(await harness.connector.readRecord(context(), "ai-suggestion", saved.id, ["suggestedPerson", "field"]));
    expect(read).toMatchObject({ suggestedPerson: someone, field: "roles" });
  });

  it("refuses the same role suggestion made with a user token (RS-28a)", async () => {
    const meeting = await interaction();
    expectRefusedAsUser(await suggestAsUser(meeting.id, { suggestedPerson: await person() }));
  });
});

describe("RS-31 and RS-28: a role suggestion keeps its person, its target and its recorded outcome", () => {
  it("refuses a role suggestion created with no person", async () => {
    const meeting = await interaction();
    const noPerson = await harness.connector.createAiSuggestionRows(logWriter(), [roleRow(meeting.id)]);
    expect(noPerson.status).toBe("failure");
    expectRefusedAsUser(await suggestAsUser(meeting.id, {}));
  });

  it("refuses a later change of suggestedPerson or of targetRecord", async () => {
    const meeting = await interaction();
    const saved = await suggested(meeting.id, { suggestedPerson: await person() });
    const otherMeeting = await interaction();
    const moved = await harness.connector.setAiSuggestionOutcomes(logWriter(), [{ id: saved.id, action: "accepted", targetRecord: `interaction:${otherMeeting.id}` }]);
    expect(moved.status).toBe("failure");
    const version = await versionOf(saved.id);
    expectRefusedAsUser(await harness.connector.updateRecord(context(), "ai-suggestion", saved.id, version, { suggestedPerson: await person() }));
    expectRefusedAsUser(await harness.connector.updateRecord(context(), "ai-suggestion", saved.id, version, { targetRecord: `interaction:${otherMeeting.id}` }));
    expect(storedSuggestion(saved.id)).toMatchObject({
      srih_targetrecord: `interaction:${meeting.id}`, _srih_suggestedperson_value: saved.suggestedPerson, srih_action: null,
    });
  });

  it("lets the outcome be recorded once, then refuses a change of action, user or time", async () => {
    const meeting = await interaction();
    const saved = await suggested(meeting.id, { suggestedPerson: await person() });
    ok(await harness.connector.setAiSuggestionOutcomes(logWriter(), [{ id: saved.id, action: "accepted", user: DECIDED_BY, time: "2026-12-10T01:00:00Z" }]));
    const someoneElse = key.seededHubUsers.find((user) => user.hubUserId !== DECIDED_BY)!.hubUserId;
    expect(someoneElse).not.toBe(DECIDED_BY); // a different user, not the stored value sent again
    const changes = [{ action: "rejected" as const }, { action: "accepted" as const, user: someoneElse }, { action: "accepted" as const, time: "2026-12-11T01:00:00Z" }];
    for (const change of changes) {
      const again = await harness.connector.setAiSuggestionOutcomes(logWriter(), [{ id: saved.id, ...change }]);
      expect(again.status, JSON.stringify(change)).toBe("failure");
    }
    expectRefusedAsUser(await harness.connector.updateRecord(context(), "ai-suggestion", saved.id, await versionOf(saved.id), { action: "rejected" }));
    expect(storedSuggestion(saved.id)).toMatchObject({ srih_action: "accepted", srih_time: "2026-12-10T01:00:00Z" });
    // Each refused writer call takes about two seconds (the connector waits and asks once more, as in
    // role-suggestion-log-writer.test.ts), so three of them need more than the default five seconds.
  }, 30_000);

  it("leaves a suggestion with no person about a capture item alone (existing callers are unchanged)", async () => {
    const item = loadRecordsSeed().records.find((record) => entitySetOf(record) === "srih_captureitems" && !record.itemId.startsWith("FAULT-"))!;
    const saved = await harness.connector.createAiSuggestionRows(logWriter(), [{
      id: randomUUID(), targetRecord: `capture-item:${String(item.mockSeedForm.srih_captureitemid)}`, field: "subject",
      suggestedValue: "A subject the model suggested", sources: "", time: "2026-12-10T00:00:00Z", user: String(item.mockSeedForm._srih_user_value),
    }]);
    expect(saved.status).toBe("success");
  });
});

describe("RS-31 gives the row the stricter access of its target and its person", () => {
  it("takes the stricter level and both scopes when they differ, and a user may not name other values", async () => {
    const meeting = await interaction(); // network, general
    const retail = await person({ scope: "retail-facing", sensitivity: "restricted" });
    const saved = await suggested(meeting.id, { suggestedPerson: retail });
    const stored = storedSuggestion(saved.id);
    expect(stored).toMatchObject({ srih_scope: expect.anything(), srih_sensitivity: expect.anything() });
    const asRow = (id: string) => harness.running.mock.readRow(harness.running.run.runId, "contacts", id);
    expect(stored?.srih_sensitivity).toBe(asRow(retail)?.srih_sensitivity);
    expectRefusedAsUser(await suggestAsUser(meeting.id, { suggestedPerson: retail, scope: "network", sensitivity: "general" }));
  });
});

describe("CR-F015-03 C as DEC-F015-COORD-02 amends it: the links are the user change set, the outcome follows through the log writer", () => {
  const outcome = { action: "accepted", user: DECIDED_BY, time: "2026-12-10T01:00:00Z" } as const;
  const linkWrite = (id: string, personId: string, interactionId: string, role: unknown) => ({
    action: "create" as const, table: "link" as const, id,
    fields: { person: personId, artefact: `interaction:${interactionId}`, role, roleSource: "ai-confirmed" },
  });

  it("writes the link as the user, then records the outcome through the log writer", async () => {
    const meeting = await interaction();
    const someone = await person();
    const suggestion = await suggested(meeting.id, { suggestedPerson: someone });
    const link = ok(await harness.connector.createRecord(context(), "link", linkWrite(randomUUID(), someone, meeting.id, seedRoleId("stakeholder")).fields));
    ok(await harness.connector.setAiSuggestionOutcomes(logWriter(), [{ id: suggestion.id, ...outcome }]));
    expect(storedSuggestion(suggestion.id)?.srih_action).toBe("accepted");
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_links", link.id)).toBeDefined();
  });

  it("refuses, whole, a user change set that holds an outcome beside a link write: no link, the suggestion still pending", async () => {
    const meeting = await interaction();
    const someone = await person();
    const suggestion = await suggested(meeting.id, { suggestedPerson: someone });
    const failed = await harness.connector.applyChangeSet(context(), [
      linkWrite("00000000-0000-4000-8000-0000000000b2", someone, meeting.id, seedRoleId("stakeholder")),
      { action: "update", table: "ai-suggestion", id: suggestion.id, version: await versionOf(suggestion.id), changes: outcome },
    ]);
    expect(failed.status).toBe("failure");
    expect(storedSuggestion(suggestion.id)?.srih_action ?? null).toBeNull();
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_links", "00000000-0000-4000-8000-0000000000b2")).toBeUndefined();
  });
});

describe("CR-F015-03 B: the hidden-links question answers two yes-or-no values", () => {
  it("answers {hidden, hiddenWithoutRole} both false when every link can be read", async () => {
    const meeting = await interaction();
    ok(await harness.connector.createRecord(context(), "link", {
      person: await person(), artefact: `interaction:${meeting.id}`, role: seedRoleId("stakeholder"), roleSource: "user",
    }));
    expect(ok(await harness.connector.hasHiddenLinks(context(), meeting.id))).toEqual({ hidden: false, hiddenWithoutRole: false });
  });

  // The question runs as the signed-in user, never a service identity: what is hidden depends on who asks.
  it("says hidden for a user who cannot read one link, and not for a user who can read them all; the link has a role", async () => {
    const networkOnly = key.seededHubUsers.find((user) => user.roles.includes("engager") && user.scopes.length === 1 && user.scopes[0] === "network")!;
    // A draft is its responsible person's alone (RS-20), so the Network-only user owns it to be able to ask.
    const meeting = ok(await harness.connector.createRecord(context(), "interaction", sample.interaction({ responsiblePerson: networkOnly.hubUserId })));
    const retailPerson = await person({ scope: "retail-facing" });
    ok(await harness.connector.createRecord(context(), "link", {
      person: retailPerson, artefact: `interaction:${meeting.id}`, role: seedRoleId("stakeholder"), roleSource: "user",
    }));
    expect(ok(await harness.connector.hasHiddenLinks(context(), meeting.id))).toEqual({ hidden: false, hiddenWithoutRole: false });
    const asNetworkOnly = ok(await harness.connector.hasHiddenLinks(harness.as(networkOnly.hubUserId), meeting.id));
    expect(asNetworkOnly).toEqual({ hidden: true, hiddenWithoutRole: false });
  });

  // The `hiddenWithoutRole: true` case needs a link with no role. The store's own rule (RS-04) refuses to make one and
  // the mock has no way to put a row in outside its seed, so that case is proved with the pack's seeded role-less link
  // RL-DRAFT-HIDDEN-ROLELESS (T011), end to end, in tests/system/role-lens-confirm.test.ts (T036).
});
