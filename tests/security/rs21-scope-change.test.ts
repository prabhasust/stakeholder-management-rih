// T003 (TS-27; FR-010, FR-014, NFR-RF-01, NFR-INT-11): the scope-change action re-sets role suggestions by RS-31 from
// both ends. Connector level only: no route calls the action until F-049 (G3 note W1). Suggestion rows are CREATED
// THROUGH THE STORE (never written straight into the mock), then the interaction or the person moves, so the test
// proves what the rule does and not what a seed said. A copy of the store's rule: early warning only (NFR-INT-11).
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { scopeKeyOf, sensitivityKeyOf } from "../../mocks/record-store/columns";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import { createAiLogWriterCallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { ok, seedRoleId } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";

const ACTION = "Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity";
const MAKER = "SEED-USER-004";
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
const lead = key.seededHubUsers.find((user) => user.roles.includes("se_lead") && user.clearance.network === "restricted")!;
const networkOnly = key.seededHubUsers.find((user) => user.roles.includes("engager") && user.scopes.length === 1 && user.clearance.network === "sensitive")!;

let records: RunningRecordsMock;
let connector: RecordStoreConnector;
beforeAll(async () => {
  records = await startRecordsMock();
  connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem });
});
afterAll(async () => { await records.close(); });
beforeEach(() => { records.mock.resetRun(records.run.runId); });

const maker = () => ({ identity: { kind: "signed-in" as const, reference: MAKER }, userToken: records.run.tokens[MAKER], requestContext: createRequestContext() });
const move = (entitySet: string, id: string, version: string, scope: string, sensitivity: string) =>
  records.call(lead.hubUserId, "POST", `${API}/${entitySet}(${id})/${ACTION}`, {
    body: { Scope: scope, Sensitivity: sensitivity, LogRequestId: `r-${randomUUID()}` }, headers: { "if-match": version },
  });
const accessOfRow = (entitySet: string, id: string) => {
  const stored = records.mock.readRow(records.run.runId, entitySet, id);
  return { scope: scopeKeyOf(stored?.srih_scope), sensitivity: sensitivityKeyOf(stored?.srih_sensitivity) };
};

/** An interaction, a person (both network / general) and two suggestions for them made through the store: one pending, one decided. */
async function arrange() {
  // A draft is its responsible person's alone (RS-20, and a suggestion of it the same), so the Network-only user owns it:
  // the test then shows what the person's scope decides, not what the draft rule hides.
  const interaction = ok(await connector.createRecord(maker(), "interaction", sample.interaction({ responsiblePerson: networkOnly.hubUserId })));
  const person = ok(await connector.createRecord(maker(), "person", sample.person()));
  // A user token never writes the AI Suggestion log (RS-28a): the log writer makes and decides the rows (DEC-F015-COORD-02).
  const writer = () => createAiLogWriterCallContext("ai-suggestion-log-writer", (records.run as unknown as { aiLogWriterToken: string }).aiLogWriterToken, { requestIdentifier: randomUUID() });
  const suggest = async () => {
    const row = {
      id: randomUUID() as string, targetRecord: `interaction:${interaction.id}`, field: "roles", suggestedValue: seedRoleId("stakeholder"), sources: "",
      time: "2026-12-10T00:00:00Z", user: sample.person().responsiblePerson as string, suggestedPerson: person.id,
    };
    ok(await connector.createAiSuggestionRows(writer(), [row]));
    return row;
  };
  const pending = await suggest();
  const decided = await suggest();
  ok(await connector.setAiSuggestionOutcomes(writer(), [{ id: decided.id, action: "accepted", user: decided.user, time: "2026-12-10T01:00:00Z" }]));
  return { interaction, person, pending, decided };
}

describe("RS-31 within the scope-change action: the interaction moves", () => {
  it("re-sets a pending and a decided suggestion to the stricter values of both ends, counting each once", async () => {
    const { interaction, person, pending, decided } = await arrange();
    const reply = await move("srih_interactions", interaction.id, interaction.version, "retail-facing", "sensitive");
    expect(reply.status).toBe(200);
    expect(reply.body.ChildrenReset).toBe(2);
    const expected = { scope: "network-and-retail-facing", sensitivity: "sensitive" }; // interaction now retail-facing, person still network
    expect(accessOfRow("srih_aisuggestions", pending.id)).toEqual(expected);
    expect(accessOfRow("srih_aisuggestions", decided.id)).toEqual(expected);
    expect(accessOfRow("contacts", person.id)).toEqual({ scope: "network", sensitivity: "general" });
  });
});

describe("RS-31 within the scope-change action: the person moves", () => {
  it("re-sets the suggestions about that person, and a user who may open the interaction but not the person no longer gets the row", async () => {
    const { interaction, person, pending, decided } = await arrange();
    // The seeded pack also holds suggestion rows (PACK-AIS-10001 to 10013), so count only the two this test arranged.
    const ownRows = async () => {
      const reply = await records.call(networkOnly.hubUserId, "GET", `${API}/srih_aisuggestions?$select=srih_aisuggestionid`);
      return (reply.body.value as { srih_aisuggestionid: string }[]).filter((row) => [pending.id, decided.id].includes(row.srih_aisuggestionid));
    };
    expect(await ownRows()).toHaveLength(2); // visible while the person is network / general

    const reply = await move("contacts", person.id, person.version, "retail-facing", "restricted");
    expect(reply.status).toBe(200);
    expect(reply.body.ChildrenReset).toBe(2); // each suggestion once, however many ends point at the moved record
    const expected = { scope: "network-and-retail-facing", sensitivity: "restricted" };
    expect(accessOfRow("srih_aisuggestions", pending.id)).toEqual(expected);
    expect(accessOfRow("srih_aisuggestions", decided.id)).toEqual(expected);

    const openedInteraction = await records.call(networkOnly.hubUserId, "GET", `${API}/srih_interactions(${interaction.id})?$select=srih_subject`);
    expect(openedInteraction.status).toBe(200);
    expect(await ownRows()).toEqual([]);
  });
});
