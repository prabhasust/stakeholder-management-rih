// T029 (FR-015, SC-008, NFR-SEC-L01; T-LOG-01, T-LOG-02, T-LOG-04): what the interface writes to F-006's access log and sends to
// the security tools. The hub runs in this process against the real records, documents and assistant mocks, with a fake token
// check: early warning, never proof of an access rule (AGENTS.md).
//   T-LOG-01 one AI query entry per well-formed question, with user, time, records used, outcome, request id and the asking
//            assistant and no text; `ask_in_hub` lists the sources read when the class rule decided it and none when the question
//            check did; a restricted or ring-fenced source that was read is also logged as a read, whether or not it was delivered
//   T-LOG-02 each refused call writes one refusal entry and no AI query entry
//   T-LOG-04 `ai.query` with `step=ask_in_hub` raises no `repeated_denials` alert
// The expected labels of a source are read from the records mock's own rows, not from the route.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { scopeOptionOf, sensitivityOptionOf } from "../../../mocks/record-store/columns";
import { MonitoringState } from "../../../mocks/sys-011-security-monitoring/state";
import { startInterfaceWorld, OPERATIONS_PATH, QUESTIONS_PATH, type InterfaceWorld } from "../../helpers/interface-backend";
import { con18Expected, con18Items, expectedInterfaceReply, requireCases } from "../../helpers/interface-key";
import { recordsSnapshot } from "../../helpers/interface-sweep";
import { CLIENTS, TEST_USER_KEYS, TEST_USERS, type TestUserKey } from "../../helpers/interface-users";

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
afterAll(async () => { await hub?.close(); });

const rowsOf = (requestId: string) => hub.accessLogRows().filter((row) => row.srih_requestid === requestId);
const aiQueryRowsOf = (requestId: string) => rowsOf(requestId).filter((row) => row.srih_action === "ai-query");
const idsOf = (row: { srih_recordids?: unknown }): string[] => String(row.srih_recordids ?? "").split("\n").filter((id) => id !== "");

/** The hub's ring-fenced scopes at the seed: retail-facing, so also a scope that is both teams (F-006, `access.ringFencedScopes`). */
const FENCED_SCOPE_OPTIONS = [scopeOptionOf("retail-facing"), scopeOptionOf("network-and-retail-facing")];
const RESTRICTED_OPTION = sensitivityOptionOf("restricted");

/** The labels the records mock holds for a record id: undefined when no record has it (a document, for one). */
function labelsOf(snapshot: ReturnType<typeof recordsSnapshot>, id: string): { restricted: boolean; ringFenced: boolean } | undefined {
  for (const [entitySet, rows] of Object.entries(snapshot)) {
    const keyColumn = `${entitySet.replace(/s$/, "")}id`;
    const row = rows.find((candidate) => candidate[keyColumn] === id);
    if (row) return { restricted: row.srih_sensitivity === RESTRICTED_OPTION, ringFenced: FENCED_SCOPE_OPTIONS.includes(row.srih_scope as number) };
  }
  return undefined;
}

describe("T-LOG-01 the AI query entry", () => {
  it("holds user, time, records used, outcome, request id and the asking assistant, and no text", async () => {
    const item = con18Items().find((candidate) => candidate.questionId === "C18-013")!;
    const user: TestUserKey = "executiveBothScopes";
    const before = Date.now();
    const requestId = randomUUID();
    const reply = await hub.ask(user, item.question, { requestId });
    expect(reply.json().outcome).toBe("answered");
    const [entry, ...others] = aiQueryRowsOf(requestId);
    expect(others, "one entry for one question").toEqual([]);
    expect(entry.srih_actinguser).toBe(TEST_USERS[user]);
    expect(entry.srih_requestid).toBe(requestId);
    expect(Date.parse(String(entry.createdon))).toBeGreaterThanOrEqual(before - 1000);
    expect(entry.srih_detail).toBe(`aiOutcome=answered;askingAssistant=${CLIENTS.approvedA}`);
    expect(entry.srih_recordcount).toBe(expectedInterfaceReply(item, "T-C18-IT119", user).sourceKeys.length);
    expect(idsOf(entry)).toHaveLength(entry.srih_recordcount as number);
    // No column holds the question or the answer.
    const answerText = expectedInterfaceReply(item, "T-C18-IT119", user).answerText!;
    for (const value of Object.values(entry)) {
      expect(String(value)).not.toContain(item.question);
      expect(String(value)).not.toContain(answerText);
    }
  });

  it("a repeat of the same question is a new entry with its own request id", async () => {
    const item = con18Items().find((candidate) => candidate.questionId === "C18-011")!;
    const first = randomUUID();
    const second = randomUUID();
    await hub.ask("networkEngagerSensitive", item.question, { requestId: first });
    await hub.ask("networkEngagerSensitive", item.question, { requestId: second });
    expect(aiQueryRowsOf(first)).toHaveLength(1);
    expect(aiQueryRowsOf(second)).toHaveLength(1);
  });

  it("ask_in_hub from the class rule lists the sources read, and from the question check lists none", async () => {
    const byClass = con18Items().find((candidate) => candidate.questionId === "C18-006")!;
    const byName = con18Items().find((candidate) => candidate.questionId === "C18-019")!;
    expect(con18Expected(byClass.questionId, "T-C18-IT119", "executiveBothScopes").outcome).toBe("ask_in_hub");
    expect(con18Expected(byName.questionId, "T-C18-IT119", "networkEngagerSensitive").outcome).toBe("ask_in_hub");

    const classRequest = randomUUID();
    await hub.ask("executiveBothScopes", byClass.question, { requestId: classRequest });
    const [classEntry] = aiQueryRowsOf(classRequest);
    expect(classEntry.srih_detail).toBe(`aiOutcome=ask_in_hub;askingAssistant=${CLIENTS.approvedA}`);
    expect(classEntry.srih_recordcount as number).toBeGreaterThan(0);
    expect(idsOf(classEntry)).toHaveLength(classEntry.srih_recordcount as number);

    const nameRequest = randomUUID();
    await hub.ask("networkEngagerSensitive", byName.question, { requestId: nameRequest });
    const [nameEntry] = aiQueryRowsOf(nameRequest);
    expect(nameEntry.srih_detail).toBe(`aiOutcome=ask_in_hub;askingAssistant=${CLIENTS.approvedA}`);
    expect(nameEntry.srih_recordcount).toBe(0);
    expect(idsOf(nameEntry)).toEqual([]);
  });

  it("every well-formed question of the 20 items by 4 users has its entry; a restricted or ring-fenced source read is also logged as a read", async () => {
    const snapshot = recordsSnapshot(hub);
    let asked = 0;
    let restrictedSources = 0;
    let fencedSources = 0;
    const missing: string[] = [];
    for (const item of con18Items()) {
      for (const user of TEST_USER_KEYS) {
        const requestId = randomUUID();
        await hub.ask(user, item.question, { requestId });
        asked += 1;
        const entries = aiQueryRowsOf(requestId);
        // A list of over 100 records is written as parts of one entry (F-006), so the parts are what is counted.
        expect(entries.length, `${item.questionId} as ${user}: entries`).toBeGreaterThan(0);
        expect(entries.length, `${item.questionId} as ${user}: parts`).toBe(entries[0].srih_partcount);
        const reads = rowsOf(requestId).filter((row) => row.srih_action === "read");
        const readIds = new Set(reads.flatMap(idsOf));
        for (const id of entries.flatMap(idsOf)) {
          const labels = labelsOf(snapshot, id);
          if (!labels || (!labels.restricted && !labels.ringFenced)) continue;
          if (labels.restricted) restrictedSources += 1;
          if (labels.ringFenced) fencedSources += 1;
          if (!readIds.has(id)) missing.push(`${item.questionId} as ${user}: ${id}`);
        }
      }
    }
    expect(asked).toBe(80);
    requireCases(restrictedSources, "T-LOG-01 restricted sources read");
    requireCases(fencedSources, "T-LOG-01 ring-fenced sources read");
    expect(missing, "sources read but not logged as a read").toEqual([]);
  }, 300_000);
});

describe("T-LOG-02 a refused call writes one refusal entry and no AI query entry", () => {
  /** The refusal rows and AI query rows one request wrote. */
  async function refusalOf(call: (requestId: string) => Promise<{ status: number }>): Promise<{ status: number; refusals: number; aiQueries: number }> {
    const requestId = randomUUID();
    const reply = await call(requestId);
    const rows = rowsOf(requestId);
    return { status: reply.status, refusals: rows.filter((row) => row.srih_outcome === "refused").length, aiQueries: rows.filter((row) => row.srih_action === "ai-query").length };
  }
  const token = () => hub.tokenFor("networkEngagerSensitive");
  const ask = (requestId: string, options: { token?: string; body?: unknown; rawBody?: string }) => hub.call("POST", QUESTIONS_PATH, { requestId, ...options });

  const cases: Array<[string, number, (requestId: string) => Promise<{ status: number }>]> = [
    ["no user (no token)", 401, (requestId) => ask(requestId, { body: { question: "Synthetic question?" } })],
    ["an assistant not on the approved list", 403, (requestId) => hub.call("POST", QUESTIONS_PATH, { requestId, token: hub.tokenFor("networkEngagerSensitive", { azp: CLIENTS.copilotStandIn }), body: { question: "Synthetic question?" } })],
    ["an operation the interface does not offer", 404, (requestId) => hub.call("DELETE", QUESTIONS_PATH, { requestId, token: token() })],
    ["a body that is not exactly the question", 400, (requestId) => ask(requestId, { token: token(), body: { question: "Synthetic question?", extra: true } })],
    ["a body that is not JSON", 400, (requestId) => ask(requestId, { token: token(), rawBody: "{\"question\": " })],
    ["an empty question", 400, (requestId) => ask(requestId, { token: token(), body: { question: "   " } })],
    ["the list of operations asked with a write verb", 404, (requestId) => hub.call("PUT", OPERATIONS_PATH, { requestId, token: token() })],
  ];
  it.each(cases)("%s: %i, one refusal entry, no AI query entry", async (_name, status, call) => {
    const result = await refusalOf(call);
    expect(result).toEqual({ status, refusals: 1, aiQueries: 0 });
  });

  it("the BFF's per-address limit: 429, one refusal entry, no AI query entry", async () => {
    // A small limit on its own hub, so the limit is reached in a few calls; the other hub's limit is 10,000 a minute.
    const limited = await startInterfaceWorld({ changeProfile: (profile) => { profile.backend.rateLimit = { requests: 3, unit: "minute" }; } });
    try {
      const signedIn = limited.tokenFor("networkEngagerSensitive");
      for (let count = 0; count < 3; count += 1) await limited.call("GET", OPERATIONS_PATH, { token: signedIn });
      const requestId = randomUUID();
      const reply = await limited.call("POST", QUESTIONS_PATH, { requestId, token: signedIn, body: { question: "Synthetic question?" } });
      expect(reply.status).toBe(429);
      const rows = limited.accessLogRows().filter((row) => row.srih_requestid === requestId);
      expect(rows.filter((row) => row.srih_outcome === "refused")).toHaveLength(1);
      expect(rows.filter((row) => row.srih_action === "ai-query")).toHaveLength(0);
    } finally {
      await limited.close();
    }
  }, 120_000);
});

describe("T-LOG-04 ask_in_hub raises no repeated_denials alert", () => {
  it("ten ask_in_hub questions by one user in a row give ai.query events and no alert", async () => {
    const byName = con18Items().find((candidate) => candidate.questionId === "C18-019")!;
    const before = (await hub.aiQueryEvents()).length;
    for (let count = 0; count < 10; count += 1) await hub.ask("networkEngagerSensitive", byName.question);
    const events = (await hub.aiQueryEvents()).slice(before);
    const inHub = events.filter((event) => String(event.detail).startsWith("step=ask_in_hub;"));
    requireCases(inHub.length, "T-LOG-04 ask_in_hub events");
    expect(inHub).toHaveLength(10);
    // The same events go to SYS-011's rule set (F-008's MonitoringState, the rules the security monitoring mock runs).
    const monitoring = new MonitoringState(1_000_000);
    monitoring.receive(events, undefined, new Date());
    expect(monitoring.listAlerts().filter((alert) => alert.rule === "repeated_denials")).toEqual([]);
  }, 120_000);
});
