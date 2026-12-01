// T006: run history entries hold no person data and match the contract (FR-004, D-B1, D-B2, T-05, TM P-02).
import { describe, expect, it } from "vitest";
import { createRunHistoryEntry, type RunHistoryInput } from "../../services/background/src/domain/run-history";
import { InMemoryRunHistoryStore } from "../../services/background/src/adapters/in-memory-run-history-store";
import { loadContractFile, schemaFromContract, validateAgainstSchema } from "../support/contract-shape";

const jobControl = loadContractFile("specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml");
const entrySchema = schemaFromContract(jobControl, "RunHistoryEntry");

function validInput(overrides: Partial<RunHistoryInput> = {}): RunHistoryInput {
  return {
    runId: "6f1c1b9e-0c1d-4a53-9a51-3f4f8d8f2a10",
    jobId: "synthetic-test-job",
    startedBy: "schedule",
    startTime: "2026-12-01T00:00:00.000Z",
    requestIdentifier: "0b8c3f5e-5a3b-4d6e-8f21-6f2d3a7b9c11",
    ...overrides,
  };
}

describe("run history entry", () => {
  it("builds an entry that validates against the RunHistoryEntry schema", () => {
    const entry = createRunHistoryEntry(validInput());
    expect(validateAgainstSchema(entrySchema, entry, jobControl)).toEqual([]);
    expect(entry.outcome).toBe("running");
    expect(entry.late).toBe(false);
  });

  it("refuses a person identifier, a token, a contact detail or a refused recipient", () => {
    const forbidden = [
      { userId: "user-1" },
      { bearer: "MOCK-TOKEN-1234" },
      { contact: "someone@example.test" },
      { hubUserList: ["a@example.test"] },
      { refusedRecipient: "outside@example.test" },
    ];
    for (const extra of forbidden) {
      expect(() => createRunHistoryEntry({ ...validInput(), ...extra } as RunHistoryInput)).toThrow(/run history/i);
    }
  });

  it("refuses a value that looks like a contact detail or a token inside a declared field", () => {
    expect(() => createRunHistoryEntry(validInput({ omittedFieldNames: ["someone@example.test"] }))).toThrow(/run history/i);
    expect(() => createRunHistoryEntry(validInput({ omittedFieldNames: ["MOCK-TOKEN-abc"] }))).toThrow(/run history/i);
  });

  it("holds a held-aside action with the reason category and the audit reference only", () => {
    const entry = createRunHistoryEntry(validInput({
      heldAsideActions: [{
        action: "discard",
        at: "2026-12-01T00:05:00.000Z",
        reasonCategory: "no-longer-needed",
        auditRecordRef: "3a1c1b9e-0c1d-4a53-9a51-3f4f8d8f2a99",
        itemRef: "synthetic-test-job:item-1",
      }],
    }));
    expect(validateAgainstSchema(entrySchema, entry, jobControl)).toEqual([]);
  });
});

describe("in-memory run history store", () => {
  it("returns the start time of the newest scheduled entry and nothing when there is none", async () => {
    const store = new InMemoryRunHistoryStore();
    expect(await store.latestScheduled("synthetic-test-job")).toBeUndefined();

    await store.add(createRunHistoryEntry(validInput({ runId: "aaaaaaaa-0c1d-4a53-9a51-3f4f8d8f2a01", startTime: "2026-12-01T01:00:00.000Z" })));
    await store.add(createRunHistoryEntry(validInput({ runId: "aaaaaaaa-0c1d-4a53-9a51-3f4f8d8f2a02", startTime: "2026-12-01T03:00:00.000Z" })));
    await store.add(createRunHistoryEntry(validInput({ runId: "aaaaaaaa-0c1d-4a53-9a51-3f4f8d8f2a03", startedBy: "manual", startTime: "2026-12-01T05:00:00.000Z" })));

    expect(await store.latestScheduled("synthetic-test-job")).toBe("2026-12-01T03:00:00.000Z");
    expect(await store.latestScheduled("another-job")).toBeUndefined();
  });
});
