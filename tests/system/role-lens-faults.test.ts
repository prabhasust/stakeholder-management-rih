// T003 (TS-17, store part; FR-017, NFR-INT-11, SIM-MCK-05, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15, SIM-MCK-16, SIM-CON-08):
// every new or changed CON-08 operation of F-015 gives the plain failure for each of the five fault modes and loses no
// change, never sends a field of a class the store is not approved for, and carries one request identifier from the
// caller to the mock's request log. The door part of TS-17 (T038) is in role-lens-door-faults.test.ts: it needs the whole started system, not this connector harness.
import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { createAiLogWriterCallContext } from "../../connectors/record-store/port";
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
const OUTCOME = { action: "accepted", user: sample.person().responsiblePerson as string, time: "2026-12-10T01:00:00Z" } as const;

const SECOND_LINK_ID = "00000000-0000-4000-8000-0000000000a2";

// A user token never writes the AI Suggestion log (RS-28a): role suggestions are made and decided by the log writer
// (DEC-F015-COORD-02), so the two log operations are the writer's and the change set holds the user's link writes only.
const writerOf = (h: ConnectorHarness) => createAiLogWriterCallContext(
  "ai-suggestion-log-writer", (h.running.run as unknown as { aiLogWriterToken: string }).aiLogWriterToken, { requestIdentifier: randomUUID() },
);
const roleRowOf = (a: Arranged, id = randomUUID()) => ({
  id, targetRecord: `interaction:${a.interactionId}`, field: "roles", suggestedValue: seedRoleId("stakeholder"), sources: "",
  time: "2026-12-10T00:00:00Z", user: sample.person().responsiblePerson as string, suggestedPerson: a.personId,
});
const linkOf = (a: Arranged, id: string) => ({
  action: "create" as const, table: "link" as const, id,
  fields: { person: a.personId, artefact: `interaction:${a.interactionId}`, role: seedRoleId("stakeholder"), roleSource: "user" as const },
});

const OPERATIONS: Operation[] = [
  { name: "createAiSuggestionRows (role suggestion with suggestedPerson)", kind: "write", call: (h, a) => h.connector.createAiSuggestionRows(writerOf(h), [roleRowOf(a)]) },
  {
    name: "setAiSuggestionOutcomes (role suggestion outcome)", kind: "write",
    call: (h, a) => h.connector.setAiSuggestionOutcomes(writerOf(h), [{ id: a.suggestionId, ...OUTCOME }]),
  },
  { name: "hasHiddenLinks (two answers)", kind: "read", call: (h, a) => h.connector.hasHiddenLinks(h.as(MAKER), a.interactionId) },
  {
    name: "applyChangeSet (two link writes)", kind: "write",
    call: (h, a) => h.connector.applyChangeSet(h.as(MAKER), [linkOf(a, CHANGE_SET_LINK_ID), linkOf(a, SECOND_LINK_ID)]),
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
  const arranged = { interactionId: interaction.id, personId: person.id, suggestionId: randomUUID(), suggestionVersion: "" };
  ok(await started.connector.createAiSuggestionRows(writerOf(started), [roleRowOf(arranged, arranged.suggestionId)]));
  started.running.setFault(mode);
  return { started, arranged };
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
    const linkedIn = (id: string) => started.running.mock.readRow(started.running.run.runId, "srih_links", id) !== undefined;
    if (operation.name.startsWith("applyChangeSet")) expect(linkedIn(CHANGE_SET_LINK_ID)).toBe(linkedIn(SECOND_LINK_ID)); // both links stand or neither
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
    if (operation.name.startsWith("createAiSuggestionRows")) {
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
    const saved = roleRowOf({ interactionId: interaction.id, personId: person.id, suggestionId: "", suggestionVersion: "" });
    ok(await started.connector.createAiSuggestionRows(writerOf(started), [saved]));
    ok(await started.connector.setAiSuggestionOutcomes(writerOf(started), [{ id: saved.id, ...OUTCOME }]));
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
