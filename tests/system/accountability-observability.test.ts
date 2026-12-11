// F-026 T023 (FR-001, FR-016, DC-05; no TS row, added at tasks): what the view reads, returns and logs.
// - The store reads ask only for the fields of data-model.md section 1. The records mock logs parameter names, not the
//   `$select` values, so the reads' declared field lists are checked against section 1 here (accountability-reads.ts).
// - No reply holds a description, state of play, closure note or reason: neither the field names nor the seeded text.
// - Each reply carries X-Request-Id, and the door writes one log line holding the operation, the outcome and that id, and
//   no title or name.
// Fully green at T048.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ACCOUNTABILITY_READ_FIELDS } from "../../services/bff/src/accountability/accountability-reads";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { ACCOUNTABILITY_DOORS, accountabilityLayout, callDoor, testerId } from "../support/accountability-doors";
import { loadRecordsSeed } from "../support/records-fixtures";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { vi.restoreAllMocks(); });

const SECTION_1: Record<string, string[]> = {
  issue: ["title", "status", "responsiblePerson", "scope", "sensitivity", "state"],
  commitment: ["title", "dueDate", "status", "responsiblePerson", "removal", "scope", "sensitivity", "state"],
  risk: ["title", "status", "responsiblePerson", "scope", "sensitivity", "state"],
  link: ["person", "artefact", "role"],
};

const NEVER_RETURNED = ["description", "stateOfPlay", "closureNote", "reason", "actions", "notes", "sentiment", "history"];

/** The text of fields the view never shows, as the pack seeded it for the 22 cases. */
function seededHiddenText(): string[] {
  const ids = new Set(accountabilityLayout().cases.map((laid) => laid.id));
  return loadRecordsSeed().records.map((record) => record.mockSeedForm)
    .filter((form) => ids.has(String(form.srih_issueid ?? form.srih_commitmentid ?? form.srih_riskid)))
    .flatMap((form) => [form.srih_description, form.srih_stateofplay, form.srih_closurenote, form.srih_actions])
    .filter((text): text is string => typeof text === "string" && text.length > 0);
}

describe("data class (FR-001, DC-05)", () => {
  it("fr_001 the reads ask for the fields of data-model section 1 and no other", () => {
    expect(ACCOUNTABILITY_READ_FIELDS).toEqual(SECTION_1);
  });

  it.each(ACCOUNTABILITY_DOORS)("fr_001 %s returns no description, state of play, closure note or reason", async (door) => {
    const token = await system.tokenFor(testerId("engagerOwner"));
    const reply = await callDoor(system, token, door, door === "listAccountabilityItems" ? { status: "all", pageSize: "100" } : door === "getAccountabilityBoard" ? { status: "all" } : {});
    expect(reply.status, reply.text).toBe(200);
    for (const name of NEVER_RETURNED) expect(reply.text, name).not.toContain(`"${name}"`);
    const hidden = seededHiddenText();
    expect(hidden.length).toBeGreaterThan(0);
    for (const text of hidden) expect(reply.text, text).not.toContain(text);
  }, 120_000);
});

describe("observability (FR-016)", () => {
  it.each(ACCOUNTABILITY_DOORS)("fr_016 %s carries X-Request-Id and writes one payload-free log line with that id", async (door) => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const lines: string[] = [];
    const write = process.stdout.write.bind(process.stdout);
    vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array, ...rest: unknown[]) => {
      lines.push(String(chunk));
      return (write as (...args: unknown[]) => boolean)(chunk, ...rest);
    });
    const reply = await callDoor(system, token, door);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.headers["x-request-id"]).toBe(reply.requestId);
    const doorLines = lines.flatMap((chunk) => chunk.split("\n")).filter((line) => line.includes('"accountability-door"'));
    expect(doorLines).toHaveLength(1);
    expect(JSON.parse(doorLines[0])).toEqual({ source: "accountability-door", operation: door, outcome: "ok", requestId: reply.requestId, correlationId: reply.requestId });
    for (const laid of accountabilityLayout().cases) expect(doorLines[0]).not.toContain(laid.title);
  }, 120_000);
});
