// T003 (TS-15; FR-010, FR-012, FR-014, NFR-RF-01, SIM-MCK-05, SIM-CON-08): what CON-08 and the records mock must do for
// F-015. The `suggestedPerson` column of a role suggestion reads and writes through the connector, RS-31 refuses the four
// writes it names, and the hidden-links question answers two yes-or-no values. The mock is a copy of the real rule:
// early warning only (NFR-INT-11). Synthetic data only.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolveSeededUserId, type SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { ok, refusalOf, seedRoleId } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const context = () => harness.as(EXECUTIVE);
const person = async (fields = {}) => ok(await harness.connector.createRecord(context(), "person", sample.person(fields))).id;
const interaction = async () => ok(await harness.connector.createRecord(context(), "interaction", sample.interaction()));
const suggest = (interactionId: string, fields: object) => harness.connector.createRecord(context(), "ai-suggestion", {
  targetRecord: `interaction:${interactionId}`, field: "roles", suggestedValue: seedRoleId("stakeholder"), ...fields,
});

describe("CR-F015-03 A: the suggestedPerson column reads and writes through CON-08", () => {
  it("saves a role suggestion with its person and reads the person back", async () => {
    const meeting = await interaction();
    const someone = await person();
    const saved = ok(await suggest(meeting.id, { suggestedPerson: someone }));
    const read = ok(await harness.connector.readRecord(context(), "ai-suggestion", saved.id, ["suggestedPerson", "field"]));
    expect(read).toMatchObject({ suggestedPerson: someone, field: "roles" });
  });
});

describe("RS-31 refusals: each is a 400 `SRIH:RS-31:<column>` the connector reads as bad data", () => {
  it("refuses a role suggestion created with no person", async () => {
    const meeting = await interaction();
    expect(refusalOf(await suggest(meeting.id, {}))).toEqual({ category: "bad_data", ruleId: "RS-31", fieldName: "suggestedPerson" });
  });

  it("refuses a later change of suggestedPerson or of targetRecord", async () => {
    const meeting = await interaction();
    const someone = await person();
    const saved = ok(await suggest(meeting.id, { suggestedPerson: someone }));
    const otherPerson = await person();
    const otherMeeting = await interaction();
    expect(refusalOf(await harness.connector.updateRecord(context(), "ai-suggestion", saved.id, saved.version, { suggestedPerson: otherPerson })))
      .toEqual({ category: "bad_data", ruleId: "RS-31", fieldName: "suggestedPerson" });
    expect(refusalOf(await harness.connector.updateRecord(context(), "ai-suggestion", saved.id, saved.version, { targetRecord: `interaction:${otherMeeting.id}` })))
      .toEqual({ category: "bad_data", ruleId: "RS-31", fieldName: "targetRecord" });
  });

  it("lets the outcome be recorded once, then refuses a change of action, user or time", async () => {
    const meeting = await interaction();
    const saved = ok(await suggest(meeting.id, { suggestedPerson: await person() }));
    const recorded = ok(await harness.connector.updateRecord(context(), "ai-suggestion", saved.id, saved.version, {
      action: "accepted", user: sample.person().responsiblePerson, time: "2026-12-10T01:00:00Z",
    }));
    const someoneElse = resolveSeededUserId("SEED-USER-005");
    expect(someoneElse).not.toBe(sample.person().responsiblePerson); // a different user, not the stored value sent again
    for (const change of [{ action: "rejected" }, { user: someoneElse }, { time: "2026-12-11T01:00:00Z" }]) {
      const refused = refusalOf(await harness.connector.updateRecord(context(), "ai-suggestion", saved.id, recorded.version, change));
      expect(refused).toMatchObject({ category: "bad_data", ruleId: "RS-31" });
    }
  });

  it("leaves a suggestion for another field with no person alone (existing callers are unchanged)", async () => {
    const meeting = await interaction();
    const saved = await harness.connector.createRecord(context(), "ai-suggestion", {
      targetRecord: `interaction:${meeting.id}`, field: "subject", suggestedValue: "A subject the model suggested",
    });
    expect(saved.status).toBe("success");
  });
});

describe("RS-31 gives the row the stricter access of its target and its person", () => {
  it("takes the stricter level and both scopes when they differ, and refuses a write that names other values", async () => {
    const meeting = await interaction(); // network, general
    const retail = await person({ scope: "retail-facing", sensitivity: "restricted" });
    const saved = ok(await suggest(meeting.id, { suggestedPerson: retail }));
    const stored = harness.running.mock.readRow(harness.running.run.runId, "srih_aisuggestions", saved.id);
    expect(stored).toMatchObject({ srih_scope: expect.anything(), srih_sensitivity: expect.anything() });
    const asRow = (id: string) => harness.running.mock.readRow(harness.running.run.runId, "contacts", id);
    expect(stored?.srih_sensitivity).toBe(asRow(retail)?.srih_sensitivity);
    expect(refusalOf(await suggest(meeting.id, { suggestedPerson: retail, scope: "network", sensitivity: "general" }))).toMatchObject({ ruleId: "RS-31" });
  });
});

describe("CR-F015-03 C: a change set may hold a suggestion's outcome beside the link writes, all or none", () => {
  const outcome = { action: "accepted", user: sample.person().responsiblePerson, time: "2026-12-10T01:00:00Z" } as const;
  const linkWrite = (id: string, personId: string, interactionId: string, role: unknown) => ({
    action: "create" as const, table: "link" as const, id,
    fields: { person: personId, artefact: `interaction:${interactionId}`, role, roleSource: "ai-confirmed" },
  });

  it("writes the link and records the outcome together", async () => {
    const meeting = await interaction();
    const someone = await person();
    const suggestion = ok(await suggest(meeting.id, { suggestedPerson: someone }));
    ok(await harness.connector.applyChangeSet(context(), [
      linkWrite("00000000-0000-4000-8000-0000000000b1", someone, meeting.id, seedRoleId("stakeholder")),
      { action: "update", table: "ai-suggestion", id: suggestion.id, version: suggestion.version, changes: outcome },
    ]));
    const stored = harness.running.mock.readRow(harness.running.run.runId, "srih_aisuggestions", suggestion.id);
    expect(stored?.srih_action).toBe("accepted");
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_links", "00000000-0000-4000-8000-0000000000b1")).toBeDefined();
  });

  it("leaves the suggestion pending and writes no link when a link write in the set fails", async () => {
    const meeting = await interaction();
    const someone = await person();
    const suggestion = ok(await suggest(meeting.id, { suggestedPerson: someone }));
    const failed = await harness.connector.applyChangeSet(context(), [
      linkWrite("00000000-0000-4000-8000-0000000000b2", someone, meeting.id, "00000000-0000-4000-8000-00000000dead"), // no such role
      { action: "update", table: "ai-suggestion", id: suggestion.id, version: suggestion.version, changes: outcome },
    ]);
    expect(failed.status).toBe("failure");
    expect(harness.running.mock.readRow(harness.running.run.runId, "srih_aisuggestions", suggestion.id)?.srih_action ?? null).toBeNull();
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
