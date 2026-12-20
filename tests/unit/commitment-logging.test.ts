// F-021 T085 (FR-016, FR-029, NFR-AVL-11; threat T-04; backend standard BE-19, security standard SC-27): what the commitment doors log.
// - Every door call writes one line with the operation, the outcome and the request id (the correlation id of the request) to the
//   backend log, whether the door answers, refuses, is not built or throws.
// - No line holds a title, description, note, name, record id or body: a call full of canary words logs none of them.
// - The unreadable-schedule support alert carries the run id, the id that follows the run through the logs.
// The other half of the task, "the correlation id reaches F-006's access log for refusals and restricted reads", is proved by
// `tests/system/commitment-history.test.ts` (a restricted read writes one access log row holding the request id; a log that cannot
// be written refuses the read), which runs the started system.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { CommitmentDoor, CommitmentDoorCall, CommitmentDoorServices, CommitmentOperation } from "../../services/bff/src/api/commitment-door-call";
import { BUILT_COMMITMENT_DOORS, createCommitmentDoorServer } from "../../services/bff/src/api/commitment-door-registry";
import { loggedDoor } from "../../services/bff/src/api/commitment-door-logging";
import { COMMITMENT_REMINDERS_CHECK_JOB_ID, createCommitmentRemindersCheckJob } from "../../services/background/src/jobs/commitment-reminders-check";

const CANARY = "Canary Title Ministerial Briefing Note";
const REQUEST_ID = "1f0f0000-0000-4000-8000-0000000000a1";
const services = {} as CommitmentDoorServices;

const callFor = (operation: CommitmentOperation, requestId = REQUEST_ID): CommitmentDoorCall => ({
  claims: { oid: "synthetic-user", name: CANARY } as unknown as CommitmentDoorCall["claims"],
  requestId,
  route: { operation, id: "5eed0005-0000-4000-8000-000000008001" },
  query: new URLSearchParams({ q: CANARY }),
  body: { title: CANARY, description: CANARY, closureNote: CANARY },
});

function collect() {
  const lines: string[] = [];
  return { lines, write: (line: string) => { lines.push(line); } };
}

describe("loggedDoor", () => {
  it("writes the operation, the outcome and the request id once for a door that answers", async () => {
    const log = collect();
    const door = loggedDoor("getCommitment", async () => ({ kind: "ok", body: { title: CANARY } }), log.write);
    await door(services, callFor("getCommitment"));
    expect(log.lines).toHaveLength(1);
    expect(JSON.parse(log.lines[0])).toEqual({ source: "commitment-door", operation: "getCommitment", outcome: "ok", requestId: REQUEST_ID, correlationId: REQUEST_ID });
  });

  it("names the kind of problem for a refusal and says so for a door that is not built", async () => {
    const log = collect();
    await loggedDoor("getCommitment", async () => ({ kind: "problem", problem: { kind: "not_found" } }), log.write)(services, callFor("getCommitment"));
    await loggedDoor("listCommitments", async () => ({ kind: "not_built" }), log.write)(services, callFor("listCommitments"));
    expect(log.lines.map((line) => JSON.parse(line))).toMatchObject([
      { operation: "getCommitment", outcome: "problem", problem: "not_found", requestId: REQUEST_ID },
      { operation: "listCommitments", outcome: "not_built", requestId: REQUEST_ID },
    ]);
  });

  it("writes a line for a door that throws, and lets the error go on", async () => {
    const log = collect();
    const door = loggedDoor("createCommitment", async () => { throw new Error(`broke on ${CANARY}`); }, log.write);
    await expect(door(services, callFor("createCommitment"))).rejects.toThrow("broke");
    expect(log.lines).toHaveLength(1);
    expect(JSON.parse(log.lines[0])).toMatchObject({ operation: "createCommitment", outcome: "failed", requestId: REQUEST_ID });
  });

  it("holds no title, description, note, name, record id, query or body in any line", async () => {
    const log = collect();
    const doors: CommitmentDoor[] = [
      async () => ({ kind: "ok", body: { title: CANARY } }),
      async () => ({ kind: "problem", problem: { kind: "bad_request", field: CANARY } }),
      async () => { throw new Error(CANARY); },
    ];
    for (const door of doors) await loggedDoor("updateCommitment", door, log.write)(services, callFor("updateCommitment")).catch(() => undefined);
    expect(log.lines).toHaveLength(3);
    for (const line of log.lines) {
      expect(line).not.toContain("Canary");
      expect(line).not.toContain("synthetic-user");
      expect(line).not.toContain("5eed0005");
    }
  });

  it("writes a request id that is not a plain identifier as `invalid`, so no free text gets in", async () => {
    const log = collect();
    await loggedDoor("getCommitment", async () => ({ kind: "ok", body: {} }), log.write)(services, callFor("getCommitment", `${CANARY} with spaces`));
    expect(JSON.parse(log.lines[0])).toMatchObject({ requestId: "invalid", correlationId: "invalid" });
  });
});

describe("the commitment door server", () => {
  it("logs a call to each of the 15 operations the contract names, one line each", async () => {
    const operations = Object.keys(BUILT_COMMITMENT_DOORS) as CommitmentOperation[];
    expect(operations).toHaveLength(15);
    const log = collect();
    const everyDoor = Object.fromEntries(operations.map((operation) => [operation, async () => ({ kind: "ok" as const, body: {} })]));
    const serve = createCommitmentDoorServer(everyDoor, log.write);
    for (const operation of operations) await serve(services, callFor(operation));
    expect(log.lines.map((line) => JSON.parse(line).operation)).toEqual(operations);
  });

  it("logs an operation with no door as not built", async () => {
    const log = collect();
    await createCommitmentDoorServer({}, log.write)(services, callFor("restoreCommitment"));
    expect(JSON.parse(log.lines[0])).toMatchObject({ operation: "restoreCommitment", outcome: "not_built" });
  });
});

describe("the unreadable-schedule alert", () => {
  it("carries the run id that follows the run through the logs, and no name or title", async () => {
    const alerts: Array<Record<string, unknown>> = [];
    const job = createCommitmentRemindersCheckJob({
      sources: { openForRun: async () => ({ scheduleText: async () => undefined, commitments: async () => [] }) as never },
      alerts: { raise: async (alert) => { alerts.push(alert as unknown as Record<string, unknown>); }, flush: async () => undefined, pendingCount: () => 0, readiness: () => "ok" },
      now: () => new Date(),
    }, { anchor: new Date().toISOString(), everyMinutes: 1440 });
    const context = { requestIdentifier: randomUUID(), runId: randomUUID() };
    const [item] = await job.collectItems(context);
    await job.handleItem(item, context);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({ jobId: COMMITMENT_REMINDERS_CHECK_JOB_ID, runId: context.runId });
    expect(JSON.stringify(alerts[0])).not.toContain("Canary");
  });
});
