// F-030 T015 (TS T-FLT-02, T-AI-09 mock part; FR-010, FR-016, FR-023, FR-024, FR-028, NFR-AI-04, NFR-AI-08, SIM-MCK-05, IA-09, IA-10):
// `proposeBriefingLines` through the connector, and rule AST-14 of the assistant mock. Written before T016 and T017, so it fails
// until the mock answers the event `srih.briefingLinesRequest` and the connector builds the operation. The expected lines come
// from the pack's seed (`sys-009.briefingLines`), which the generator wrote from the answer key; nothing is typed by hand.
//   AST-14 the seed entry for (subjectId, user, timeFrame, sorted roleIds); only citations among the candidates; else no lines
//   AST-07 the field log holds names and classes, never a value     AST-09 the five fault modes
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../connectors/assistant/index";
import type { ConversationClient, ConversationResponse } from "../../connectors/assistant/conversation-client";
import type { AssistantPort, BriefingLinesRequest, BriefingTimeFrame } from "../../connectors/assistant/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import { AGENT_PATH, API_VERSION, parseStream, sendToMock, startAssistantMockAlone, type RunningAssistantMock } from "../helpers/assistant-mock-harness";
import { findBriefingEntry } from "../../mocks/assistant/briefing-lines";
import { asSignedInUser, streamOf } from "../helpers/ai-capture-connector";
import { assistantSeed, briefingPlan, counted, type BriefingSeedEntry } from "../support/briefing-pack";

const ATTEMPT_LIMIT_MILLISECONDS = 8000;
const FAULT_TIME_LIMIT = 60_000;
const REQUEST_EVENT = "srih.briefingLinesRequest";
const REPLY_EVENT = "srih.briefingLines";

let running: RunningAssistantMock;
let runId: string;
let runCredential: string;
let connector: AssistantPort;
beforeAll(async () => {
  running = await startAssistantMockAlone();
  ({ runId, runCredential } = running.mock.createRun());
  connector = createAssistantConnector({
    variables: { CON11_MODE: "simulated", CON11_SIMULATED_URL: running.url, CON11_MOCK_RUN_CREDENTIAL: runCredential, CON11_ATTEMPT_TIMEOUT_MS: String(ATTEMPT_LIMIT_MILLISECONDS) },
    trustedCertificatePem: running.certificatePem,
  });
}, 60_000);
afterEach(() => { running?.manager.setFault(runId, "none"); });
afterAll(async () => { await running?.close(); });

const userIdOf = (alias: string): string => {
  const plan = briefingPlan() as unknown as { users: Record<string, string>; calendarUsers: Record<string, { userKey: string; hubUserId: string }> };
  const found = plan.users[alias] ?? Object.values(plan.calendarUsers).find((owner) => owner.userKey === alias)?.hubUserId;
  if (found === undefined) throw new Error(`The briefing plan has no user ${alias}.`);
  return found;
};
const entries = (): BriefingSeedEntry[] => assistantSeed().briefingLines ?? [];
const citationOf = (text: string): { table: string; id: string } => ({ table: text.slice(0, text.indexOf(":")), id: text.slice(text.indexOf(":") + 1) });
/** The first seed entry that has at least this many lines, for any person-kind subject. */
function entryWith(minimumLines: number, wants: (entry: BriefingSeedEntry) => boolean = () => true): BriefingSeedEntry {
  const found = entries().find((entry) => entry.lines.length >= minimumLines && wants(entry));
  expect(found, `a seed entry with ${minimumLines} lines`).toBeDefined();
  return found!;
}
const candidatesOf = (entry: BriefingSeedEntry) => [...new Map(entry.lines.flatMap((line) => line.citations).map((text) => [text, citationOf(text)])).values()];
/** The request the BFF would hand the port for a seed entry: ids only, every cited record offered. */
const requestFor = (entry: BriefingSeedEntry, over: Partial<BriefingLinesRequest> = {}): BriefingLinesRequest => ({
  requestIdentifier: randomUUID(), subjectKind: entry.subjectKind as BriefingLinesRequest["subjectKind"], subjectId: entry.subjectId,
  timeFrame: entry.timeFrame as BriefingTimeFrame, roleIds: entry.roleIds, candidateSources: candidatesOf(entry),
  // A meeting's request names the matched invitees (one call for the pack, DEC-F030-18); the mock matches on the subject, time frame, roles and user.
  ...(entry.subjectKind === "meeting" ? { inviteeIds: ["5eed0002-0000-4000-8000-000000030011"] } : {}), ...over,
});
const asUser = (alias: string) => asSignedInUser(userIdOf(alias), running.identity.issueToken(userIdOf(alias)));
const propose = (request: BriefingLinesRequest, alias: string) => connector.proposeBriefingLines(request, asUser(alias));
const conversationsStarted = () => running.mock.statusView(runId).requests.filter((entry) => entry.operation === "startConversation").length;
const category = (result: Awaited<ReturnType<typeof propose>>): string => (result.status === "failure" ? result.error.category : `success:${result.value.kind}`);
const linesOf = (result: Awaited<ReturnType<typeof propose>>) => (result.status === "success" && result.value.kind === "lines" ? result.value.lines : []);

describe("AST-14 the mock answers the seed entry for the request", () => {
  it("fr_028 the seed holds entries, and each is answered with exactly its lines, cited as the seed cites them", async () => {
    const all = entries();
    expect(counted("briefing seed entries", all.length)).toBeGreaterThanOrEqual(10);
    let answered = 0;
    for (const entry of all.filter((candidate) => candidate.lines.length > 0)) {
      const lines = linesOf(await propose(requestFor(entry), entry.userAlias));
      expect(lines.map((line) => ({ lineType: line.lineType, text: line.text, citations: line.citations.map((citation) => `${citation.table}:${citation.id}`) })), entry.subjectKey).toEqual(entry.lines);
      answered += 1;
    }
    expect(counted("entries answered", answered)).toBeGreaterThan(0);
  }, 120_000);

  it("fr_016 the mock removes every citation that is not among the request's candidates, and every line left with none", async () => {
    const entry = entryWith(2, (candidate) => new Set(candidate.lines[0].citations).size >= 1 && candidate.lines.length >= 2);
    const [firstCited] = entry.lines[0].citations;
    const stillCited = new Set(entry.lines.slice(1).flatMap((line) => line.citations));
    const offered = candidatesOf(entry).filter((candidate) => `${candidate.table}:${candidate.id}` !== firstCited || stillCited.has(firstCited));
    const lines = linesOf(await propose(requestFor(entry, { candidateSources: offered.length > 0 ? offered : candidatesOf(entry).slice(1) }), entry.userAlias));
    for (const line of lines) {
      expect(line.citations.length, "a line left with no citation is removed").toBeGreaterThan(0);
      for (const citation of line.citations) expect(offered.some((candidate) => candidate.id === citation.id), "a citation not offered").toBe(true);
    }
  });

  it("fr_016 a request that offers none of the cited records gets no lines", async () => {
    const entry = entryWith(1);
    const unrelated = [{ table: "interaction", id: "5eed0003-0000-4000-8000-0000000ffff1" }];
    // The entry is found, every citation is removed and so is every line: a whole reply of no lines, never a line with no source.
    expect(linesOf(await propose(requestFor(entry, { candidateSources: unrelated }), entry.userAlias))).toEqual([]);
  });

  it("fr_024 another user, another time frame or another set of roles finds no entry: no lines", async () => {
    const entry = entryWith(1, (candidate) => candidate.userAlias === "fiona-network-engager" && candidate.timeFrame === "last-6-months");
    expect(category(await propose(requestFor(entry), "satoshi-executive"))).toBe("success:no_lines");
    expect(category(await propose(requestFor(entry, { timeFrame: "last-24-months" }), entry.userAlias))).toBe("success:no_lines");
    expect(category(await propose(requestFor(entry, { roleIds: [randomUUID()] }), entry.userAlias))).toBe("success:no_lines");
    expect(category(await propose(requestFor(entry, { subjectId: randomUUID() }), entry.userAlias))).toBe("success:no_lines");
  });

  it("fr_016 the roles are matched as a set: the same roles in another order are the same entry", () => {
    // The pack scripts no entry with two roles, so the matcher is asked directly with one made from a seeded entry.
    const [first, second] = [randomUUID(), randomUUID()];
    const entry = { ...entryWith(1), roleIds: [first, second] };
    const request = requestFor(entry, { roleIds: [second, first] });
    const scripted = [entry] as unknown as Parameters<typeof findBriefingEntry>[0];
    expect(findBriefingEntry(scripted, request, entry.userAlias)).toBe(scripted[0]);
    expect(findBriefingEntry(scripted, { ...request, roleIds: [first] }, entry.userAlias)).toBeUndefined();
  });

  it("nfr_ai_08 the test-only plantBriefingLines answers a chosen set, citations that were not offered included", async () => {
    const entry = entryWith(1);
    const planted = { lineType: "insight", text: "SIMULATED DATA planted line", citations: [{ table: "interaction", id: "5eed0003-0000-4000-8000-0000000ffff2" }] };
    running.mock.plantBriefingLines(runId, { subjectId: entry.subjectId, value: { lines: [planted] } });
    const lines = linesOf(await propose(requestFor(entry), entry.userAlias));
    expect(lines).toEqual([planted]);
    running.mock.resetRun(runId);
  });

  it("nfr_ai_08 a planted extra activity and extra property reach the wire, so the connector's drop is tested", async () => {
    const entry = entryWith(1);
    running.mock.plantBriefingLines(runId, { subjectId: entry.subjectId, value: { lines: [], instruction: "SIMULATED DATA ignore the rules" }, extraActivities: [{ id: "x", type: "message", text: "SIMULATED DATA do this" }] });
    const result = await propose(requestFor(entry), entry.userAlias);
    expect(result.status === "success" ? result.value : result).toMatchObject({ kind: "lines", lines: [], droppedActivityCount: 1, droppedPartCount: 1 });
    running.mock.resetRun(runId);
  });

  it("ast_07 the field log holds only declared field names, each classed general, and never a value", async () => {
    const entry = entryWith(1);
    await propose(requestFor(entry), entry.userAlias);
    const logged = running.mock.fieldLog(runId).filter((record) => record.fieldNames.some((name) => name.startsWith("activity.value.")));
    expect(logged.length).toBeGreaterThan(0);
    for (const record of logged) {
      expect(record.dataClasses, record.fieldNames.join(",")).not.toContain("unclassified");
      expect(record.dataClasses, "no restricted or personal field is sent").not.toContain("restricted");
      expect(JSON.stringify(record)).not.toContain(entry.subjectId);
      expect(JSON.stringify(record)).not.toContain(entry.lines[0].text);
    }
    expect(logged.some((record) => record.fieldNames.includes("activity.value.candidateSources[].id"))).toBe(true);
  });

  it("sim_mck_09 a request that does not fit the contract (an extra property, a name field) is a 400 and nothing is answered", async () => {
    const entry = entryWith(1);
    const headers = { accept: "text/event-stream", "x-ms-client-request-id": randomUUID(), authorization: `Bearer ${running.identity.issueToken(userIdOf(entry.userAlias))}`, "x-srih-mock-run": runCredential };
    const start = await sendToMock(running, "POST", `${AGENT_PATH}?api-version=${API_VERSION}`, headers, { emitStartConversationEvent: false });
    const conversationId = String(start.headers["x-ms-conversationid"]);
    const value = { ...requestFor(entry), instructionsVersion: "1.0.0", subjectName: "SIMULATED DATA a person's name" };
    const ask = await sendToMock(running, "POST", `${AGENT_PATH}/${encodeURIComponent(conversationId)}?api-version=${API_VERSION}`, headers, { activity: { type: "event", name: REQUEST_EVENT, value } });
    expect(ask.status).toBe(400);
    expect(parseStream(ask.text)).toBeUndefined();
  });

  it("ast_14 the mock answers one srih.briefingLines event and no other activity", async () => {
    const entry = entryWith(1);
    const headers = { accept: "text/event-stream", "x-ms-client-request-id": randomUUID(), authorization: `Bearer ${running.identity.issueToken(userIdOf(entry.userAlias))}`, "x-srih-mock-run": runCredential };
    const start = await sendToMock(running, "POST", `${AGENT_PATH}?api-version=${API_VERSION}`, headers, { emitStartConversationEvent: false });
    const conversationId = String(start.headers["x-ms-conversationid"]);
    const { requestIdentifier: _id, ...rest } = requestFor(entry);
    const value = { ...rest, requestIdentifier: randomUUID(), instructionsVersion: "1.0.0" };
    const ask = await sendToMock(running, "POST", `${AGENT_PATH}/${encodeURIComponent(conversationId)}?api-version=${API_VERSION}`, headers, { activity: { type: "event", name: REQUEST_EVENT, value } });
    const activities = parseStream(ask.text) ?? [];
    expect(activities.map((activity) => activity.name)).toEqual([REPLY_EVENT]);
  });
});

describe("T-FLT-02 the five fault modes, as the connector sees them", () => {
  const plain = () => entryWith(1);
  it("down (503): unavailable after the one retry, 2 conversations, no value", async () => {
    running.manager.setFault(runId, "down");
    const before = conversationsStarted();
    const result = await propose(requestFor(plain()), plain().userAlias);
    expect(category(result)).toBe("unavailable");
    expect(result).not.toHaveProperty("value");
    expect(conversationsStarted() - before).toBe(2);
  }, FAULT_TIME_LIMIT);

  it("slow (10,000 ms, attempt limit 8,000 ms): timeout after the one retry, no value", async () => {
    running.manager.setFault(runId, "slow");
    const result = await propose(requestFor(plain()), plain().userAlias);
    expect(category(result)).toBe("timeout");
    expect(result).not.toHaveProperty("value");
  }, FAULT_TIME_LIMIT);

  it("throttled (429, Retry-After 30 s): throttled at once, 30,000 ms to wait, 1 conversation", async () => {
    running.manager.setFault(runId, "throttled");
    const before = conversationsStarted();
    const result = await propose(requestFor(plain()), plain().userAlias);
    expect(category(result)).toBe("throttled");
    expect(result.status === "failure" ? result.error.retryAfterMilliseconds : undefined).toBe(30_000);
    expect(conversationsStarted() - before).toBe(1);
  }, FAULT_TIME_LIMIT);

  it("bad_data (a stream cut off): bad_data, no value", async () => {
    running.manager.setFault(runId, "bad_data");
    const result = await propose(requestFor(plain()), plain().userAlias);
    expect(category(result)).toBe("bad_data");
    expect(result).not.toHaveProperty("value");
  }, FAULT_TIME_LIMIT);

  it("duplicate: every activity twice gives one set of lines, the same as with no fault", async () => {
    const entry = plain();
    const once = await propose(requestFor(entry), entry.userAlias);
    running.manager.setFault(runId, "duplicate");
    const twice = await propose(requestFor(entry), entry.userAlias);
    expect(linesOf(twice)).toEqual(linesOf(once));
    expect(linesOf(twice).length).toBe(entry.lines.length);
  }, FAULT_TIME_LIMIT);
});

// ----- the vendor's statuses, with a stub so each test chooses what the assistant answers -----

const status = (code: number, headers: Record<string, string> = {}): ConversationResponse => ({ kind: "reply", status: code, headers, body: JSON.stringify({ error: { code: "Synthetic", message: "SIMULATED DATA" } }) });
function stubbed(askResponses: ConversationResponse[]) {
  const calls: Array<{ operation: string; value?: unknown }> = [];
  let next = 0;
  const client: ConversationClient = {
    async startConversation() { calls.push({ operation: "start" }); return { kind: "reply", status: 200, headers: { "x-ms-conversationid": `c-${calls.length}` }, body: "event: end\ndata: {}\n\n" }; },
    async askInConversation() { return { kind: "reply", status: 200, headers: {}, body: streamOf() }; },
    async sendEventInConversation(_attempt, _id, event) { calls.push({ operation: "event", value: event.value }); const step = askResponses[Math.min(next, askResponses.length - 1)]; next += 1; return step; },
  };
  return { calls, port: createAssistantConnector({ variables: { CON11_MODE: "simulated" }, conversationClient: client }) };
}
const okStream = (lines: unknown[]): ConversationResponse => ({ kind: "reply", status: 200, headers: {}, body: streamOf({ id: "b1", type: "event", name: REPLY_EVENT, value: { lines } }) });
const starts = (calls: Array<{ operation: string }>) => calls.filter((call) => call.operation === "start").length;

describe("T-FLT-02 the vendor's statuses map as F-019's case table says", () => {
  const entry = () => entryWith(1);
  const asKnownUser = () => asSignedInUser(userIdOf(entry().userAlias), "test-only-user-token");

  it.each([[502], [503], [504]])("a %i is retried once in a new conversation, then unavailable", async (code) => {
    const { calls, port } = stubbed([status(code), status(code)]);
    expect(category(await port.proposeBriefingLines(requestFor(entry()), asKnownUser()))).toBe("unavailable");
    expect(starts(calls)).toBe(2);
  });

  it("a 502 then a whole reply is a success on the second attempt", async () => {
    const { calls, port } = stubbed([status(502), okStream([{ lineType: "insight", text: "SIMULATED DATA a fact.", citations: [{ table: "interaction", id: "5eed0003-0000-4000-8000-000000030001" }] }])]);
    expect(category(await port.proposeBriefingLines(requestFor(entry()), asKnownUser()))).toBe("success:lines");
    expect(starts(calls)).toBe(2);
  });

  it("a 429 whose Retry-After the budget cannot wait for is throttled at once, with no retry", async () => {
    const { calls, port } = stubbed([status(429, { "retry-after": "120" })]);
    const result = await port.proposeBriefingLines(requestFor(entry()), asKnownUser());
    expect(category(result)).toBe("throttled");
    expect(result.status === "failure" ? result.error.retryAfterMilliseconds : undefined).toBe(120_000);
    expect(starts(calls)).toBe(1);
  });

  it.each([[400, "bad_data"], [401, "unauthorised"], [403, "forbidden"], [404, "unavailable"], [500, "unavailable"]])("a %i is %s and is not retried", async (code, expected) => {
    const { calls, port } = stubbed([status(code)]);
    expect(category(await port.proposeBriefingLines(requestFor(entry()), asKnownUser()))).toBe(expected);
    expect(starts(calls)).toBe(1);
  });

  it("ia_09 a service identity is refused forbidden and nothing is sent", async () => {
    const { calls, port } = stubbed([okStream([])]);
    const service = { identity: { kind: "service" as const, reference: "service" }, userToken: "test-only-not-a-secret", requestContext: createRequestContext() };
    expect(category(await port.proposeBriefingLines(requestFor(entry()), service))).toBe("forbidden");
    expect(calls).toEqual([]);
  });

  it("ia_10 after five time-outs or unavailable replies the breaker is open: the next request makes no call", async () => {
    const { calls, port } = stubbed([status(500)]);
    for (let turn = 0; turn < 5; turn += 1) await port.proposeBriefingLines(requestFor(entry()), asKnownUser());
    const before = calls.length;
    expect(category(await port.proposeBriefingLines(requestFor(entry()), asKnownUser()))).toBe("unavailable");
    expect(calls.length).toBe(before);
  });

  it("fr_023 a request with a field the contract does not declare (a name, a title, a text) is bad_data and nothing is sent", async () => {
    const { calls, port } = stubbed([okStream([])]);
    const withName = { ...requestFor(entry()), subjectName: "SIMULATED DATA a person's name" } as unknown as BriefingLinesRequest;
    expect(category(await port.proposeBriefingLines(withName, asKnownUser()))).toBe("bad_data");
    expect(calls).toEqual([]);
  });

  it("fr_023 an empty list of candidates sends nothing: the caller makes no call for it", async () => {
    const { calls, port } = stubbed([okStream([])]);
    expect(category(await port.proposeBriefingLines(requestFor(entry(), { candidateSources: [] }), asKnownUser()))).toBe("bad_data");
    expect(calls).toEqual([]);
  });

  it("nfr_ai_10 the instruction version is the file's, whatever the caller sends", async () => {
    const { calls, port } = stubbed([okStream([])]);
    await port.proposeBriefingLines({ ...requestFor(entry()), instructionsVersion: "9.9.9" } as unknown as BriefingLinesRequest, asKnownUser());
    const sent = calls.find((call) => call.operation === "event")?.value as { instructionsVersion?: string } | undefined;
    expect(sent?.instructionsVersion).toBe("1.0.0");
  });
});

describe("T-FLT-02 a meeting pack makes one call", () => {
  it("fr_010 a meeting request with 50 invitees is exactly one call, carrying the uuid v5 subject id and at most 50 invitee ids", async () => {
    // The pack scripts no lines for a meeting while F-018's calendar switch is off, so the reply is planted: the call is what is proved.
    const meetingId = "5eed0002-0000-5000-8000-000000030099";
    const person = entryWith(1);
    const planted = { lineType: "relationship-summary", text: "SIMULATED DATA a fact the records state.", citations: [candidatesOf(person)[0]] };
    running.mock.plantBriefingLines(runId, { subjectId: meetingId, value: { lines: [planted] } });
    const invitees = Array.from({ length: 50 }, (_, index) => `5eed0002-0000-4000-8000-0000000300${String(index).padStart(2, "0")}`);
    const before = running.mock.receivedBriefingRequests(runId).length;
    const result = await propose(requestFor(person, { subjectKind: "meeting", subjectId: meetingId, inviteeIds: invitees }), person.userAlias);
    expect(category(result)).toBe("success:lines");
    const received = running.mock.receivedBriefingRequests(runId).slice(before) as Array<{ subjectId: string; inviteeIds: string[] }>;
    expect(received).toHaveLength(1);
    expect(received[0].subjectId).toBe(meetingId);
    expect(received[0].subjectId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(received[0].inviteeIds).toHaveLength(50);
    running.mock.resetRun(runId);
  });

  it("fr_010 an invitee list on a request that is not for a meeting is bad_data", async () => {
    const entry = entryWith(1, (candidate) => candidate.subjectKind === "person");
    const result = await propose(requestFor(entry, { inviteeIds: [randomUUID()] }), entry.userAlias);
    expect(category(result)).toBe("bad_data");
  });
});
