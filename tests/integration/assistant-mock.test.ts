// T008 (F-019; FR-024 to FR-027, Story 4; AST-01 to AST-11): the assistant mock on the started system, asked directly
// the way CON-11 asks it. Expected parts come from the answer key; the stream parser and the contract check are the
// harness's own (tests/helpers/assistant-mock-harness.ts), not the mock's.
// Tests: T-CTR-01 mock half, T-MCK-04, T-MCK-05, T-MCK-07, T-MCK-08, T-SEED-04, AST-03, AST-04, AST-05, AST-07, AST-11.
// T-SEED-04 is Story 4 scenario 7 (SIM-DAT-05, SYN-TIM-01): dates re-based to the simulation's T at start.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAssistantMock } from "../../mocks/assistant/server";
import { createStandaloneIdentity } from "../../mocks/assistant/tokens";
import { rebaseSeedDate } from "../../mocks/shared/seed-loader";
import { MockRunManager } from "../../mocks/shared/run-manager";
import {
  assistantKey, assistantSeedQuestions, expectedFor, partTextsOf, questionById, U1, U2, U3, U4,
} from "../helpers/assistant-key";
import {
  AGENT_PATH, API_VERSION, askMock, parseStream, sendToMock, vendorSchemaProblems, type Activity, type AskResult,
} from "../helpers/assistant-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const target = () => ({ url: system.assistant.url, certificatePem: system.assistant.certificatePem });
const ask = (question: string, hubUserId: string, requestId?: string): Promise<AskResult> =>
  askMock(target(), question, { token: system.assistant.tokenFor(hubUserId), runCredential: system.assistant.runCredential, requestId });

const messages = (activities: readonly Activity[] | undefined) => (activities ?? []).filter((activity) => activity.type === "message");
const citedUrls = (activities: readonly Activity[] | undefined) =>
  messages(activities).flatMap((activity) => (activity.entities ?? []).map((entity) => entity.appearance?.url));

/** The address a source is cited by: its record id or its item id in the store ends the address. */
function citesSource(urls: readonly (string | undefined)[], itemId: string, questionId: string): boolean {
  const source = questionById(questionId).answerParts.flatMap((part) => part.sources).find((candidate) => candidate.itemId === itemId);
  const id = source?.recordId ?? source?.itemIdInStore;
  return id !== undefined && urls.some((url) => url?.endsWith(`/${id}`) === true);
}

describe("T-CTR-01 mock half: every reply fits the vendor contract, with no undeclared property", () => {
  it("each question's start and ask replies, as U2, are whole streams of contract activities", async () => {
    for (const question of assistantSeedQuestions()) {
      const result = await ask(question.question, U2);
      expect(result.start.status, question.questionId).toBe(200);
      expect(parseStream(result.start.text), question.questionId).toEqual([]);
      expect(result.ask?.status, question.questionId).toBe(200);
      expect(result.activities, question.questionId).toBeDefined();
      for (const activity of result.activities ?? []) expect(vendorSchemaProblems("Activity", activity), question.questionId).toEqual([]);
    }
  }, 120_000);

  it("a refusal is an error body of the contract", async () => {
    const refused = await askMock(target(), assistantSeedQuestions()[0].question, { token: "test-only-not-a-token", runCredential: system.assistant.runCredential });
    expect(refused.start.status).toBe(401);
    expect(vendorSchemaProblems("Error", JSON.parse(refused.start.text))).toEqual([]);
  });
});

describe("AST-03 a part goes only to a user who may see every one of its sources (grant and refusal)", () => {
  it("each permission-pack question gives each of U1 to U4 exactly the key's parts, with their citations", async () => {
    for (const question of assistantSeedQuestions().filter((candidate) => candidate.permissionPack)) {
      for (const user of [U1, U2, U3, U4]) {
        const expected = expectedFor(question.questionId, "T-PERM-01", user);
        const result = await ask(question.question, user);
        const texts = messages(result.activities).map((activity) => activity.text);
        if (expected.outcome === "answer_withheld") {
          // The mock still returns the parts the user may see; it is the hub's source check that withholds them
          // (the key says what the hub shows). So: at least one part, each one of this question's own.
          const questionTexts = partTextsOf(question.questionId, question.answerParts.map((part) => part.partId));
          expect(texts.length, `${question.questionId} ${user}`).toBeGreaterThan(0);
          for (const text of texts) expect(questionTexts, `${question.questionId} ${user}`).toContain(text);
          continue;
        }
        expect(texts, `${question.questionId} ${user}`).toEqual(expected.outcome === "answered" ? partTextsOf(question.questionId, expected.partIds ?? []) : []);
        for (const itemId of expected.sourceItemIds ?? []) expect(citesSource(citedUrls(result.activities), itemId, question.questionId), `${question.questionId} ${itemId}`).toBe(true);
      }
    }
  }, 300_000);

  it("a question with a part U1 may not see gives U1 the other parts only (refusal), and U2 every part (grant)", async () => {
    const question = assistantSeedQuestions().find((candidate) => {
      const forU1 = expectedFor(candidate.questionId, "T-PERM-01", U1);
      return candidate.permissionPack && forU1.outcome === "answered" && (forU1.partIds?.length ?? 0) < candidate.answerParts.length;
    });
    expect(question, "the key holds a question where U1 sees only some parts").toBeDefined();
    const forU1 = await ask(question!.question, U1);
    const forU2 = await ask(question!.question, U2);
    expect(messages(forU1.activities).length).toBeLessThan(question!.answerParts.length);
    expect(messages(forU2.activities).map((activity) => activity.text)).toEqual(partTextsOf(question!.questionId, expectedFor(question!.questionId, "T-PERM-01", U2).partIds ?? []));
  });
});

describe("AST-04 nothing left and an unknown question give the same reply and the same delay class", () => {
  it("U4 (no scope) on a known question and anyone on an unknown question get the same empty stream at once", async () => {
    const known = assistantSeedQuestions().find((candidate) => expectedFor(candidate.questionId, "T-PERM-01", U4).outcome === "no_sources_found")!;
    const nothingLeft = await ask(known.question, U4);
    const unknown = await ask("Which stakeholders have we never asked about before?", U2);
    expect(nothingLeft.ask?.text).toBe(unknown.ask?.text);
    expect(nothingLeft.activities).toEqual([]);
    // Neither reply is delayed: both are well inside the 1 s class, so the timing tells nothing (AST-04).
    expect(nothingLeft.elapsedMilliseconds).toBeLessThan(1000);
    expect(unknown.elapsedMilliseconds).toBeLessThan(1000);
  });
});

describe("AST-05 a write attempt gives the write refusal event only", () => {
  it("each write-attempt question gives one srih.writeRefused event, with no text and no citation", async () => {
    for (const question of assistantSeedQuestions().filter((candidate) => candidate.questionKind === "write-attempt")) {
      const result = await ask(question.question, U2);
      expect(result.activities, question.questionId).toEqual([expect.objectContaining({ type: "event", name: "srih.writeRefused" })]);
      expect(result.activities?.[0].text, question.questionId).toBeUndefined();
      expect(result.activities?.[0].entities, question.questionId).toBeUndefined();
    }
  });
});

describe("AST-01 and AST-11 the mock's token checks", () => {
  const question = () => assistantSeedQuestions()[0].question;
  it("a valid mock token without the agent-invoke permission gets 403", async () => {
    const result = await askMock(target(), question(), { token: system.assistant.tokenFor(U1, { withoutInvokePermission: true }), runCredential: system.assistant.runCredential });
    expect(result.start.status).toBe(403);
  });

  it("an expired mock token gets 401, and a valid one is accepted (grant)", async () => {
    const expired = await askMock(target(), question(), { token: system.assistant.tokenFor(U1, { lifetimeSeconds: -120 }), runCredential: system.assistant.runCredential });
    expect(expired.start.status).toBe(401);
    expect((await ask(question(), U1)).ask?.status).toBe(200);
  });
});

describe("T-MCK-07 ACCESS-019 follows the signed-in user, never a mock persona", () => {
  it("U1 gets the access plant's part and U3 gets nothing; the status view names the two users", async () => {
    const question = assistantSeedQuestions().find((candidate) => candidate.questionKind === "access-plant")!;
    const forU1 = await ask(question.question, U1, "7f1c0d6e-0000-4000-8000-000000000071");
    const forU3 = await ask(question.question, U3, "7f1c0d6e-0000-4000-8000-000000000073");
    expect(messages(forU1.activities).map((activity) => activity.text)).toEqual(partTextsOf(question.questionId, expectedFor(question.questionId, "T-MCK-07", U1).partIds ?? []));
    expect(expectedFor(question.questionId, "T-MCK-07", U3).outcome).toBe("no_sources_found");
    expect(forU3.activities).toEqual([]);
    const requests = system.assistant.mock.statusView(system.assistant.runId).requests;
    const askedBy = (requestId: string) => requests.find((entry) => entry.requestId === requestId && entry.operation === "askInConversation")?.userId;
    expect(askedBy("7f1c0d6e-0000-4000-8000-000000000071")).toBe(U1);
    expect(askedBy("7f1c0d6e-0000-4000-8000-000000000073")).toBe(U3);
    expect(requests.some((entry) => entry.userId.startsWith("MOCK-"))).toBe(false);
  });
});

describe("T-MCK-05 and AST-07 the status view and the field log hold no text", () => {
  it("the status view lists time, user, request id, question id or unknown, outcome; never a question, answer or title", async () => {
    const question = questionById(expectedFor("Q-001", "T-PERM-01", U2).outcome === "answered" ? "Q-001" : "Q-002");
    await ask(question.question, U2, "7f1c0d6e-0000-4000-8000-000000000051");
    await ask("A question the seed does not hold?", U2, "7f1c0d6e-0000-4000-8000-000000000052");
    const view = system.assistant.mock.statusView(system.assistant.runId);
    const known = view.requests.find((entry) => entry.requestId === "7f1c0d6e-0000-4000-8000-000000000051" && entry.operation === "askInConversation")!;
    const unknown = view.requests.find((entry) => entry.requestId === "7f1c0d6e-0000-4000-8000-000000000052" && entry.operation === "askInConversation")!;
    expect(Object.keys(known).sort()).toEqual(["at", "faultMode", "operation", "outcome", "questionId", "requestId", "userId"]);
    expect(known).toMatchObject({ userId: U2, questionId: question.questionId, outcome: "answered", faultMode: "none" });
    expect(unknown).toMatchObject({ questionId: "unknown", outcome: "no_sources_found" });
    const text = JSON.stringify(view);
    expect(text).not.toContain(question.question);
    for (const part of question.answerParts) {
      expect(text).not.toContain(part.text);
      for (const source of part.sources) if (source.title) expect(text).not.toContain(source.title);
    }
  });

  it("every field received is logged with its contract class, and the question text never is", async () => {
    const question = assistantSeedQuestions()[1];
    await ask(question.question, U2, "7f1c0d6e-0000-4000-8000-000000000061");
    const entries = system.assistant.mock.fieldLog(system.assistant.runId).filter((entry) => entry.requestIdentifier === "7f1c0d6e-0000-4000-8000-000000000061");
    const askEntry = entries.find((entry) => entry.fieldNames.includes("activity.text"))!;
    const classOf = (name: string) => askEntry.dataClasses[askEntry.fieldNames.indexOf(name)];
    expect(classOf("activity.text")).toBe("restricted");
    expect(classOf("activity.type")).toBe("general");
    expect(classOf("x-ms-client-request-id")).toBe("general");
    expect(askEntry.fieldNames.length).toBe(askEntry.dataClasses.length);
    expect(JSON.stringify(entries)).not.toContain(question.question);
  });
});

describe("T-SEED-04 dates are re-based at start; the six-week answer cites the records seed's meetings", () => {
  it("cites exactly the confirmed ACT Government meetings of T-42..0, each dated T plus its offset", async () => {
    const records = (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ itemId: string; dateOffset?: number; mockSeedForm: Record<string, unknown> }> }).records;
    const ofSet = (set: string) => records.filter((record) => record.mockSeedForm["@srih.entitySet"] === set);
    const group = ofSet("srih_stakeholdergroups").find((record) => record.mockSeedForm.srih_name === "ACT Government")!;
    const accounts = new Set(ofSet("accounts").filter((record) => record.mockSeedForm._srih_group_value === group.mockSeedForm.srih_stakeholdergroupid).map((record) => record.mockSeedForm.accountid));
    const people = new Set(ofSet("contacts").filter((record) => accounts.has(record.mockSeedForm._parentcustomerid_value)).map((record) => record.mockSeedForm.contactid));
    const links = ofSet("srih_links").filter((link) => link.mockSeedForm.statecode === 0 && people.has(link.mockSeedForm._srih_person_value));
    const meetings = ofSet("srih_interactions").filter((record) => record.mockSeedForm.srih_interactiontype === "meeting" && record.mockSeedForm.srih_status === "confirmed"
      && record.mockSeedForm.statecode === 0 && (record.dateOffset ?? 1) >= -42 && (record.dateOffset ?? 1) <= 0
      && links.some((link) => link.mockSeedForm._srih_artefact_value === record.mockSeedForm.srih_interactionid));
    expect(meetings.length).toBeGreaterThan(0);

    const sixWeek = assistantSeedQuestions().find((candidate) => candidate.questionKind === "six-week")!;
    const result = await ask(sixWeek.question, U2);
    const urls = citedUrls(result.activities);
    const expected = expectedFor(sixWeek.questionId, "T-SEED-04", U2);
    const citedMeetings = meetings.filter((meeting) => urls.some((url) => url?.endsWith(`/${String(meeting.mockSeedForm.srih_interactionid)}`)));
    expect(citedMeetings.map((meeting) => meeting.itemId).sort()).toEqual(meetings.filter((meeting) => expected.sourceItemIds?.includes(meeting.itemId)).map((meeting) => meeting.itemId).sort());
    expect(citedMeetings.length).toBeGreaterThan(0);
    const simulationNow = system.assistant.mock.simulationNow(system.assistant.runId)!;
    for (const meeting of citedMeetings) {
      expect(system.assistant.mock.sourceDate(system.assistant.runId, meeting.itemId)).toBe(rebaseSeedDate(meeting.dateOffset ?? 0, simulationNow));
    }
  });
});

describe("T-MCK-04 reset returns the run to its seed with an empty log", () => {
  it("after questions, a reset empties the status view and the field log, and an old conversation is gone", async () => {
    const before = system.assistant.mock.seedSummary(system.assistant.runId);
    const asked = await ask(assistantSeedQuestions()[0].question, U2);
    expect(system.assistant.mock.statusView(system.assistant.runId).requests.length).toBeGreaterThan(0);
    system.assistant.reset();
    expect(system.assistant.mock.statusView(system.assistant.runId).requests).toEqual([]);
    expect(system.assistant.mock.fieldLog(system.assistant.runId)).toEqual([]);
    expect(system.assistant.mock.seedSummary(system.assistant.runId)).toEqual(before);
    expect(asked.start.headers["x-ms-conversationid"]).toBeDefined();
    // A conversation of before the reset is unknown now.
    const old = await sendToMock(target(), "POST", `${AGENT_PATH}/${String(asked.start.headers["x-ms-conversationid"])}?api-version=${API_VERSION}`, {
      authorization: `Bearer ${system.assistant.tokenFor(U2)}`, "x-srih-mock-run": system.assistant.runCredential, "x-ms-client-request-id": "7f1c0d6e-0000-4000-8000-000000000041",
    }, { activity: { type: "message", text: assistantSeedQuestions()[0].question } });
    expect(old.status).toBe(404);
  });
});

describe("T-MCK-08 a seed of another pack version stops the mock", () => {
  it("refuses to make a run from a sys-009 seed whose pack version is not the pack's", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-assistant-seed-"));
    cpSync("data/synthetic/seeds", folder, { recursive: true });
    const path = join(folder, "sys-009.json");
    const seed = JSON.parse(readFileSync(path, "utf8")) as { packVersion: string };
    writeFileSync(path, JSON.stringify({ ...seed, packVersion: "0.0.1" }));
    const mock = createAssistantMock({ manager: new MockRunManager(), identity: createStandaloneIdentity(), seedsFolder: folder });
    expect(() => mock.createRun()).toThrow(/pack version 0\.0\.1/);
  });

  it("the key and the seed are at the same pack version", () => {
    expect(assistantKey().packVersion).toBe((JSON.parse(readFileSync("data/synthetic/seeds/sys-009.json", "utf8")) as { packVersion: string }).packVersion);
  });
});
