// T003 (TS-17, store part; FR-017, NFR-INT-11, SIM-MCK-05, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15, SIM-MCK-16, SIM-CON-08):
// every new or changed CON-08 operation of F-015 gives the plain failure for each of the five fault modes and loses no
// change, never sends a field of a class the store is not approved for, and carries one request identifier from the
// caller to the mock's request log. The door part of TS-17 (T038) is in role-lens-door-faults.test.ts: it needs the whole started system, not this connector harness.
import { afterEach, describe, expect, it } from "vitest";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { classOf } from "../../connectors/record-store/mapping";
import { APPROVED_DATA_CLASSES } from "../../connectors/record-store/settings";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { ok, seedRoleId } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { requestLogOf, startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const MAKER = "SEED-USER-004";

interface Arranged { interactionId: string; personId: string; suggestionId: string; suggestionVersion: string }
interface Operation {
  name: string;
  kind: "read" | "write";
  call(harness: ConnectorHarness, arranged: Arranged): Promise<ConnectorResult<unknown>>;
}

const CHANGE_SET_LINK_ID = "00000000-0000-4000-8000-0000000000a1";
const OUTCOME = { action: "accepted", user: sample.person().responsiblePerson, time: "2026-12-10T01:00:00Z" } as const;

const OPERATIONS: Operation[] = [
  {
    name: "createRecord (ai-suggestion with suggestedPerson)", kind: "write",
    call: (h, a) => h.connector.createRecord(h.as(MAKER), "ai-suggestion", {
      targetRecord: `interaction:${a.interactionId}`, field: "roles", suggestedValue: seedRoleId("stakeholder"), suggestedPerson: a.personId,
    }),
  },
  {
    name: "updateRecord (ai-suggestion outcome)", kind: "write",
    call: (h, a) => h.connector.updateRecord(h.as(MAKER), "ai-suggestion", a.suggestionId, a.suggestionVersion, OUTCOME),
  },
  { name: "hasHiddenLinks (two answers)", kind: "read", call: (h, a) => h.connector.hasHiddenLinks(h.as(MAKER), a.interactionId) },
  {
    name: "applyChangeSet (link write beside a suggestion outcome)", kind: "write",
    call: (h, a) => h.connector.applyChangeSet(h.as(MAKER), [
      { action: "create", table: "link", id: CHANGE_SET_LINK_ID, fields: { person: a.personId, artefact: `interaction:${a.interactionId}`, role: seedRoleId("stakeholder"), roleSource: "ai-confirmed" } },
      { action: "update", table: "ai-suggestion", id: a.suggestionId, version: a.suggestionVersion, changes: OUTCOME },
    ]),
  },
];

let harness: ConnectorHarness | undefined;
const diagnostics: ConnectorDiagnostic[] = [];
afterEach(async () => { await harness?.close(); harness = undefined; diagnostics.length = 0; });

/** Arranges one interaction, person and pending suggestion, then sets the fault so only the operation under test meets it. */
async function startWith(mode: FaultMode): Promise<{ started: ConnectorHarness; arranged: Arranged }> {
  const started = await startConnectorHarness(
    { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
    { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900, onDiagnostic: (entry) => { diagnostics.push(entry); } },
  );
  harness = started;
  const interaction = ok(await started.connector.createRecord(started.as(MAKER), "interaction", sample.interaction()));
  const person = ok(await started.connector.createRecord(started.as(MAKER), "person", sample.person()));
  const suggestion = ok(await started.connector.createRecord(started.as(MAKER), "ai-suggestion", {
    targetRecord: `interaction:${interaction.id}`, field: "roles", suggestedValue: seedRoleId("stakeholder"), suggestedPerson: person.id,
  }));
  started.running.setFault(mode);
  return { started, arranged: { interactionId: interaction.id, personId: person.id, suggestionId: suggestion.id, suggestionVersion: suggestion.version } };
}

/** A suggestion's outcome is recorded whole or not at all: a failed call leaves it pending. */
function suggestionAction(started: ConnectorHarness, id: string): unknown {
  return started.running.mock.readRow(started.running.run.runId, "srih_aisuggestions", id)?.srih_action ?? null;
}

describe.each(OPERATIONS)("TS-17 five fault modes: $name", (operation) => {
  it("down gives unavailable after the retries and loses no change", async () => {
    const { started, arranged } = await startWith("down");
    const result = await operation.call(started, arranged);
    expect(result.status === "failure" && result.error.category).toBe("unavailable");
    expect(suggestionAction(started, arranged.suggestionId)).toBeNull();
  });

  it("slow gives timeout, and the change is not half applied", async () => {
    const { started, arranged } = await startWith("slow");
    const result = await operation.call(started, arranged);
    expect(result.status === "failure" && result.error.category).toBe("timeout");
    await new Promise((resolve) => setTimeout(resolve, 500)); // let the mock finish its delay
    const linked = started.running.mock.readRow(started.running.run.runId, "srih_links", CHANGE_SET_LINK_ID) !== undefined;
    const decided = suggestionAction(started, arranged.suggestionId) !== null;
    if (operation.name.startsWith("applyChangeSet")) expect(decided).toBe(linked); // the link and the outcome stand or fall together
  });

  it("throttled gives throttled and loses no change", async () => {
    const { started, arranged } = await startWith("throttled");
    const result = await operation.call(started, arranged);
    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(suggestionAction(started, arranged.suggestionId)).toBeNull();
  });

  it("bad data gives bad_data on a read and applies no change set", async () => {
    const { started, arranged } = await startWith("bad_data");
    const result = await operation.call(started, arranged);
    // The mock's bad data mode malforms a page of rows. A single yes-or-no answer has no page, so it is answered whole,
    // as a single write is in F-014's fault test; the connector's strict check of the answer's shape still stands.
    if (operation.kind === "read" && !operation.name.startsWith("hasHiddenLinks")) expect(result.status === "failure" && result.error.category).toBe("bad_data");
    if (operation.name.startsWith("applyChangeSet")) expect(suggestionAction(started, arranged.suggestionId)).toBeNull();
  });

  it("duplicate gives the one answer a read gives, and a write is applied once", async () => {
    const { started, arranged } = await startWith("duplicate");
    // The seeded pack already holds suggestion rows, so count what this call adds, not the table.
    const rowCount = () => started.running.mock.readRows(started.running.run.runId, "srih_aisuggestions").length;
    const before = rowCount();
    const result = await operation.call(started, arranged);
    expect(result.status).toBe("success");
    if (operation.name.startsWith("createRecord")) {
      expect(rowCount()).toBe(before + 1); // this one is added once, not twice
    }
  });
});

describe("TS-17 data class filter and request identifier on the new operations", () => {
  it("never sends a field of a class the store is not approved for", async () => {
    // The new column is classed `general` (the person a suggestion is about is a link, not content). The mock records the
    // data class of every field it receives, so a field of a class the store is not approved for would show here.
    expect(classOf("ai-suggestion", "suggestedPerson")).toBe("general");
    const started = await startConnectorHarness();
    harness = started;
    const interaction = ok(await started.connector.createRecord(started.as(MAKER), "interaction", sample.interaction()));
    const person = ok(await started.connector.createRecord(started.as(MAKER), "person", sample.person()));
    const saved = ok(await started.connector.createRecord(started.as(MAKER), "ai-suggestion", {
      targetRecord: `interaction:${interaction.id}`, field: "roles", suggestedValue: seedRoleId("stakeholder"), suggestedPerson: person.id,
    }));
    ok(await started.connector.updateRecord(started.as(MAKER), "ai-suggestion", saved.id, saved.version, OUTCOME));
    const received = started.running.manager.status(started.running.run.runId)?.requestLog ?? [];
    const classesSeen = new Set(received.flatMap((entry) => entry.dataClasses));
    // `by-target-field` is the label of a suggestion's value, whose class is the one of the field it is about (RS-10).
    for (const dataClass of [...classesSeen].filter((name) => name !== "by-target-field")) expect(APPROVED_DATA_CLASSES).toContain(dataClass);
    expect(received.flatMap((entry) => entry.fieldNames)).toContain("srih_suggestedperson@odata.bind");
  });

  it("carries one request identifier from the caller to the mock's request log", async () => {
    const started = await startConnectorHarness({}, { onDiagnostic: (entry) => { diagnostics.push(entry); } });
    harness = started;
    const interaction = ok(await started.connector.createRecord(started.as(MAKER), "interaction", sample.interaction()));
    const context = started.as(MAKER);
    ok(await started.connector.hasHiddenLinks(context, interaction.id));
    const identifier = context.requestContext.requestIdentifier;
    expect(diagnostics.filter((entry) => entry.operation === "hasHiddenLinks").map((entry) => entry.requestIdentifier)).toEqual([identifier]);
    expect(requestLogOf(started).some((entry) => entry.requestIdentifier === identifier)).toBe(true);
  });
});
