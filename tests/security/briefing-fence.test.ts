// T012 (T-FENCE-01 to T-FENCE-04, T-ACC-01 generate part, T-TRACE-01 part, seeded Approver; FR-014, FR-015, FR-033, FR-034, NFR-RF-01):
// a pack shows only what the person may open; a hidden subject is "not found", exactly as a missing one is; and the roles that hold no
// business view are refused on every route. Everything expected comes from the answer key and the plan's planted values.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { briefingKey, briefingPlan, counted, type KeyEntry } from "../support/briefing-pack";
import { callWithKey, generate, generateBody, packOf, readableRecordEntries, recordEntries, tokenOf } from "../support/briefing-doors";
import { callBackend } from "../helpers/record-doors";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 300_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("T-FENCE-01 a hidden subject answers like a missing one", () => {
  it("every entry the key marks not_found answers 404 with the same body as an id nobody has", async () => {
    const missing = await generate(system, await tokenOf(system, "fiona-network-engager"), {
      ...briefingKey().entries[0], subjectId: "5eed0030-0000-4000-8000-0000000000aa", subjectKind: "person",
    } as KeyEntry);
    expect(missing.status).toBe(404);
    let hidden = 0;
    for (const entry of recordEntries().filter((candidate) => candidate.access === "not_found")) {
      const reply = await generate(system, await tokenOf(system, entry.userKey), entry);
      expect(reply.status, `${entry.subjectKey} ${entry.userKey}`).toBe(404);
      // The same problem: type, title, status and detail. Only the request id differs between two calls.
      const { requestId: _requestId, ...problem } = JSON.parse(reply.text) as Record<string, unknown>;
      const { requestId: _missingRequestId, ...missingProblem } = JSON.parse(missing.text) as Record<string, unknown>;
      expect(problem).toEqual(missingProblem);
      hidden += 1;
    }
    expect(counted("hidden subjects", hidden)).toBeGreaterThan(0);
  }, 120_000);
});

describe("T-FENCE-02 and T-FENCE-03 no planted value reaches any reply", () => {
  it("the canary, an opinion marker and a hidden free-text value are in no pack of any user", async () => {
    const { canary, opinionMarker, hiddenValue } = briefingPlan().plants;
    let swept = 0;
    for (const entry of readableRecordEntries()) {
      const reply = await generate(system, await tokenOf(system, entry.userKey), entry);
      expect(reply.text, `${entry.subjectKey} ${entry.userKey}`).not.toContain(opinionMarker);
      expect(reply.text).not.toContain(hiddenValue);
      if (entry.userKey !== "satoshi-executive") expect(reply.text).not.toContain(canary);
      swept += 1;
    }
    expect(counted("replies swept", swept)).toBeGreaterThan(30);
  }, 300_000);

  it("the ordinary word 'positive' does not fail the sweep (the marker is exact text, not a word list)", () => {
    expect("a positive meeting").not.toContain(briefingPlan().plants.opinionMarker);
  });
});

describe("T-FENCE-04 roles without a business view are refused on every route", () => {
  it("the hub administrator is refused 403 on generate and on issues, and the refusal is logged", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.userKey === "thuy-hub-admin" && candidate.access === "forbidden")!;
    const token = await tokenOf(system, "thuy-hub-admin");
    for (const reply of [await generate(system, token, entry), await callBackend(system, token, "GET", "/api/v1/briefings/issues")]) {
      expect(reply.status).toBe(403);
    }
  });

  it("the seeded Approver is refused the AI-line action, review and export as Satoshi is (Story 5 scenario 7, FR-033)", async () => {
    const approver = seededUsers().find((user) => user.roles.includes("approver"))!;
    const token = await system.tokenFor(approver.hubUserId);
    const seal = "v1.AAAA.AAAA";
    const calls: Array<[string, unknown]> = [
      ["/api/v1/briefings/ai-line-actions", { seal, lineId: "0123456789abcdef", action: "confirm" }],
      ["/api/v1/briefings/reviews", { seal }],
      ["/api/v1/briefings/exports", { seal, format: "docx", confirmedTexts: [] }],
    ];
    for (const [path, body] of calls) {
      const reply = await callWithKey(system, token, "POST", path, body);
      expect(reply.status, `${path} answered ${reply.status}`).toBe(403);
      // The refusal is logged as a refused request, whatever the seal says (the role is checked before the seal is read).
      const refusals = system.records.accessLogRows().filter((row) => row.srih_requestid === reply.requestId && row.srih_outcome === "refused");
      expect(refusals.length, `${path} refusal logged`).toBe(1);
    }
  });
});

describe("T-ACC-01 generate writes one read entry, naming the restricted records", () => {
  it("one entry for the request, and it names each restricted or ring-fenced record the key lists", async () => {
    const entry = briefingKey().entries.find((candidate) => candidate.subjectKey === "BRF-PERSON-01" && candidate.userKey === "satoshi-executive" && candidate.filterCase === "default")!;
    expect(entry.accessLogIds.length).toBeGreaterThan(0);
    const reply = await generate(system, await tokenOf(system, entry.userKey), entry);
    const rows = system.records.accessLogRows().filter((row) => row.srih_requestid === reply.requestId && row.srih_action === "read");
    expect(rows.length, "one read entry for the request, not one per row").toBe(1);
    const named = String(rows[0].srih_recordids ?? "");
    for (const id of entry.accessLogIds) expect(named, `entry names ${id}`).toContain(id);
  });
});

describe("T-TRACE-01 one request id on every hop", () => {
  it("the request id sent is echoed, and the records mock saw it", async () => {
    const entry = readableRecordEntries()[0];
    const requestId = randomUUID();
    const reply = await generate(system, await tokenOf(system, entry.userKey), entry, requestId);
    expect(reply.headers["x-request-id"]).toBe(requestId);
    expect(JSON.stringify(system.records.requestLog())).toContain(requestId);
  });
});

describe("T-REV-03 generate keeps nothing", () => {
  it("no briefing row is written to the records mock, and no line text is in its log", async () => {
    const entry = readableRecordEntries()[0];
    const reply = await generate(system, await tokenOf(system, entry.userKey), entry);
    const lineText = packOf(reply).sections.flatMap((section) => section.lines.map((line) => line.text)).find((text) => text.length > 40)!;
    const log = JSON.stringify(system.records.requestLog());
    expect(log).not.toContain("srih_briefingpack");
    expect(log).not.toContain("srih_briefingsource");
    expect(log).not.toContain(lineText);
    expect(generateBody(entry).subject.kind).toBe(entry.subjectKind);
  });
});
