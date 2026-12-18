// T003, the five fault modes for each new CON-08 operation (FR-028, SIM-MCK-05, SIM-CON-04; connector-impact.md
// "Five fault modes per new operation"). Down gives `unavailable`, slow gives `timeout`, throttled gives `throttled`,
// bad data gives `bad_data` on a read, and duplicate gives each row once. A read is retried on 503, 429 and a
// time-out; a write only on 503 and 429 (IA-09), and a change set is never half applied. Each case starts its own
// mock and connector, so the circuit breaker of one case never decides another.
import { afterEach, describe, expect, it } from "vitest";
import type { ConnectorDiagnostic } from "../../connectors/shared/request-context";
import type { ChangeSetWrite } from "../../connectors/record-store/port";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { listSeededUsers } from "../../mocks/shared/persona";
import {
  assignmentFields, LEAD, newId, newPersonFieldsLike, seededExternalPerson, seededOrganisation, seedRowsOf,
  startRegisterStoreHarness, twoHubUsers, type RegisterStoreHarness,
} from "../support/register-store-harness";

type Kind = "read" | "write";
interface Operation {
  name: string;
  kind: Kind;
  call(harness: RegisterStoreHarness): Promise<{ status: string; error?: { category: string }; value?: unknown }>;
}

const OWNER = twoHubUsers()[0];
const personId = seededExternalPerson().mockSeedForm.contactid as string;
const organisationId = seededOrganisation().mockSeedForm.accountid as string;
let changeSetIds: string[] = [];

function changeSet(): ChangeSetWrite[] {
  const id = newId();
  const writes: ChangeSetWrite[] = [
    { action: "create", table: "person", id, fields: newPersonFieldsLike(seededExternalPerson(), OWNER) },
    { action: "create", table: "relationship-assignment", id: newId(), fields: assignmentFields({ table: "person", id }, OWNER, "primary-owner", "2026-12-05") },
  ];
  changeSetIds = writes.map((write) => write.id);
  return writes;
}

function hubUserWithoutPerson(harness: RegisterStoreHarness): string {
  const paired = new Set(harness.running.mock.readRows(harness.running.run.runId, "contacts").map((row) => row._srih_hubuser_value));
  const user = listSeededUsers().find((candidate) => !paired.has(candidate.personaId));
  if (!user) throw new Error("Every seeded hub user already has an internal person.");
  return user.personaId;
}

const OPERATIONS: Operation[] = [
  { name: "applyChangeSet", kind: "write", call: (h) => h.connector.applyChangeSet(h.as(LEAD), changeSet()) },
  { name: "readChangeHistory (values)", kind: "read", call: (h) => h.connector.readChangeHistory(h.audit(), "person", personId) },
  { name: "listAbove", kind: "read", call: (h) => h.connector.listAbove(h.as(LEAD), "organisation", organisationId, ["name"]) },
  { name: "listUnder", kind: "read", call: (h) => h.connector.listUnder(h.as(LEAD), "organisation", organisationId, { fields: ["name"], pageSize: 100 }) },
  {
    name: "listRecords whereIn", kind: "read",
    call: (h) => h.connector.listRecords(h.as(LEAD), "person", { whereIn: { field: "id", values: seedRowsOf("contacts").slice(0, 100).map((r) => r.mockSeedForm.contactid as string) }, fields: ["familyName"] }),
  },
  {
    name: "writeInternalPerson", kind: "write",
    call: (h) => h.connector.writeInternalPerson(h.directorySync(), { hubUser: hubUserWithoutPerson(h), familyName: "Synthetic", givenName: "Pat" }),
  },
];

let harness: RegisterStoreHarness | undefined;
const diagnostics: ConnectorDiagnostic[] = [];
afterEach(async () => { await harness?.close(); harness = undefined; diagnostics.length = 0; });

async function startWith(mode: FaultMode): Promise<RegisterStoreHarness> {
  // The slow delay and the attempt limit are shortened; the throttled wait (1 s) is longer than the call budget, so
  // the connector ends as throttled at once instead of waiting.
  harness = await startRegisterStoreHarness(
    { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
    { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900, onDiagnostic: (entry) => { diagnostics.push(entry); } },
  );
  harness.running.setFault(mode);
  return harness;
}

/** None of a change set's rows, or all of them: never some. */
function expectWholeOrNothing(started: RegisterStoreHarness): void {
  const stored = changeSetIds.filter((id) => started.running.mock.readRow(started.running.run.runId, "contacts", id)
    ?? started.running.mock.readRow(started.running.run.runId, "srih_relationshipassignments", id));
  expect([0, changeSetIds.length]).toContain(stored.length);
}

describe.each(OPERATIONS)("FR-028 five fault modes: $name", (operation) => {
  it("sim_mck_05 down gives unavailable after the retries", async () => {
    const started = await startWith("down");
    const result = await operation.call(started);
    expect(result.status === "failure" && result.error?.category).toBe("unavailable");
    expect(diagnostics.at(-1)?.retryCount).toBe(2);
    if (operation.name === "applyChangeSet") expectWholeOrNothing(started);
  });

  it("sim_mck_05 slow gives timeout; a read is retried, a write is not", async () => {
    const started = await startWith("slow");
    const result = await operation.call(started);
    expect(result.status === "failure" && result.error?.category).toBe("timeout");
    expect(diagnostics.at(-1)?.retryCount).toBe(operation.kind === "read" ? 2 : 0);
    if (operation.name === "applyChangeSet") {
      await new Promise((resolve) => setTimeout(resolve, 500)); // let the mock finish its delay
      expectWholeOrNothing(started);
    }
  });

  it("sim_mck_05 throttled gives throttled", async () => {
    const started = await startWith("throttled");
    const result = await operation.call(started);
    expect(result.status === "failure" && result.error?.category).toBe("throttled");
    if (operation.name === "applyChangeSet") expectWholeOrNothing(started);
  });

  it("sim_mck_05 bad data gives bad_data on a read and is not retried; a change set is not applied", async () => {
    const started = await startWith("bad_data");
    const result = await operation.call(started);
    if (operation.name === "writeInternalPerson") {
      // A single write's reply has no body to be malformed: the mock applies it, as for every F-005 write.
      expect(result.status).toBe("success");
      return;
    }
    expect(result.status === "failure" && result.error?.category).toBe("bad_data");
    expect(diagnostics.at(-1)?.retryCount).toBe(0);
    if (operation.name === "applyChangeSet") {
      for (const id of changeSetIds) expect(started.running.mock.readRow(started.running.run.runId, "contacts", id)).toBeUndefined();
    }
  });

  it("sim_mck_05 duplicate gives each row once, and a write is applied once", async () => {
    const started = await startWith("duplicate");
    const result = await operation.call(started);
    expect(result.status).toBe("success");
    const value = result.value as { records?: Array<{ id: string }> } | Array<{ at: string; by: string; action: string }>;
    const ids = Array.isArray(value) ? value.map((entry) => JSON.stringify(entry)) : (value.records ?? []).map((record) => record.id);
    expect(new Set(ids).size).toBe(ids.length);
    if (operation.name === "applyChangeSet") expectWholeOrNothing(started);
  });
});
