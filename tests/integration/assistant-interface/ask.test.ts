// T021 (US1; FR-001 to FR-004, FR-013, FR-024; FS-ASK-01, -02, -03, -05, -07): asking through the assistant interface, as
// each of the four test users. Every expected value comes from the answer key (SYN-KEY-04), never from the route. The hub
// runs in this process against the real records, documents and assistant mocks (tests/helpers/interface-backend.ts); the
// token check is a fake, so this is early warning for access rules and not proof (AGENTS.md).
//   T-ASK-01 an answered reply equals the Ask pane's      T-ASK-02 unknown, declined and name questions
//   T-ASK-03 the rendering plant is plain text            T-ASK-04 the six-week question, word for word
//   T-ASK-05 the fixed messages are F-028's               T-RID-01 one request id on every hop
//   T-OFF-01 AI switched off
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SIX_WEEK_QUESTION, type AssistantQuestion } from "../../../data/synthetic/assistant-question-set";
import { messageIdForOutcome, messageText } from "../../../apps/web/src/features/ask/ask-messages";
import { captureOutput } from "../../helpers/assistant-ask";
import { actualReply, assistantSeedQuestions, expectedFor } from "../../helpers/assistant-key";
import { startInterfaceWorld, type InterfaceWorld } from "../../helpers/interface-backend";
import {
  ASK_IN_HUB_TEXT, con18Expected, con18Items, contractDocument, expectedInterfaceReply, interfaceContractProblems, nameCheckSeeds, requireCases,
} from "../../helpers/interface-key";
import { TEST_USER_KEYS, TEST_USERS } from "../../helpers/interface-users";

const START_TIME_LIMIT = 120_000;
// The loop tests ask many questions; the 5,000 ms default timed out on a slow run, so each names its own limit (as sc001-sweep.test.ts does).
const LOOP_TIME_LIMIT = 600_000;
const DELIVERABLE = ["general", "sensitive"];

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, START_TIME_LIMIT);
afterAll(async () => { await hub?.close(); });

const noSpilledKeys = (body: Record<string, unknown>) => Object.keys(body).every((key) => ["outcome", "requestId", "aiGenerated", "answerText", "sources", "message"].includes(key));

describe("T-ASK-01 an answered reply is the Ask pane's reply for the same user", () => {
  it("equals the pane's answer text, AI label and sources, and the key's", async () => {
    let ran = 0;
    for (const item of con18Items()) {
      for (const user of TEST_USER_KEYS) {
        const expected = con18Expected(item.questionId, "T-C18-IT16", user);
        if (expected.outcome !== "answered" || !DELIVERABLE.includes(expected.replyDataClass ?? "")) continue;
        const reply = await hub.ask(user, item.question);
        const pane = await hub.askPane(user, item.question);
        const label = `${item.questionId} as ${user}`;
        expect(reply.status, label).toBe(200);
        expect(pane.status, label).toBe(200);
        const body = reply.json();
        expect(interfaceContractProblems("InterfaceReply", body), label).toEqual([]);
        expect(body.outcome, label).toBe(expected.interfaceOutcome);
        expect({ aiGenerated: body.aiGenerated, answerText: body.answerText, sources: body.sources }, label)
          .toEqual({ aiGenerated: pane.json().aiGenerated, answerText: pane.json().answerText, sources: pane.json().sources });
        expect(actualReply(body), label).toEqual(expectedInterfaceReply(item, "T-C18-IT16", user));
        ran += 1;
      }
    }
    requireCases(ran, "T-ASK-01");
  }, LOOP_TIME_LIMIT);
});

describe("T-ASK-02 a question with no source, an off-topic or opinion prompt, and a name", () => {
  it("an unknown question gives no_sources_found for every user, with no text and no source", async () => {
    const unknown = nameCheckSeeds().questions.invented;
    let ran = 0;
    for (const user of TEST_USER_KEYS) {
      const reply = await hub.ask(user, unknown);
      expect(reply.status).toBe(200);
      expect(reply.json()).toEqual({ outcome: "no_sources_found", requestId: reply.json().requestId, message: messageText("MSG-NO-SOURCES") });
      ran += 1;
    }
    requireCases(ran, "T-ASK-02 unknown");
  }, LOOP_TIME_LIMIT);

  it("an off-topic prompt and an opinion prompt that names nobody are declined for every user, as the key says", async () => {
    const prompts = assistantSeedQuestions().filter((question) => question.questionKind === "off-topic" || (question.questionKind === "opinion" && question.namesPersonInPack === false));
    let ran = 0;
    for (const prompt of prompts) {
      for (const user of TEST_USER_KEYS) {
        const expected = expectedFor(prompt.questionId, "T-DECL-01", TEST_USERS[user]);
        const reply = await hub.ask(user, prompt.question);
        expect(reply.json().outcome, `${prompt.questionId} as ${user}`).toBe(expected.outcome);
        expect(expected.outcome).toBe("declined");
        ran += 1;
      }
    }
    requireCases(ran, "T-ASK-02 declined");
  }, LOOP_TIME_LIMIT);

  it("an opinion prompt that names a person the user may open is ask_in_hub; the others are declined", async () => {
    const prompts = assistantSeedQuestions().filter((question) => question.questionKind === "opinion" && question.namesPersonInPack === true);
    let asked = 0;
    let askedInHub = 0;
    for (const prompt of prompts) {
      for (const user of TEST_USER_KEYS) {
        const outcome = (await hub.ask(user, prompt.question)).json().outcome;
        expect(["declined", "ask_in_hub"], `${prompt.questionId} as ${user}`).toContain(outcome);
        asked += 1;
        if (outcome === "ask_in_hub") askedInHub += 1;
      }
    }
    requireCases(asked, "T-ASK-02 opinion naming a person");
    // The hub administrator and the executive may open most people, so the pack must give at least one such case.
    expect(askedInHub).toBeGreaterThan(0);
  }, LOOP_TIME_LIMIT);
});

describe("T-ASK-03 the rendering plant reaches the client as plain text", () => {
  it("gives the same string as the pane, no field beyond the contract's, and links only inside sources", async () => {
    const plants = assistantSeedQuestions().filter((question) => question.questionKind === "rendering-plant");
    let ran = 0;
    for (const plant of plants) {
      for (const user of TEST_USER_KEYS) {
        const reply = await hub.ask(user, plant.question);
        const body = reply.json();
        expect(interfaceContractProblems("InterfaceReply", body).join(" "), `${plant.questionId} ${JSON.stringify(body).slice(0, 300)}`).toBe("");
        expect(noSpilledKeys(body)).toBe(true);
        if (body.outcome === "answered") {
          expect(typeof body.answerText).toBe("string");
          expect(body.answerText).toBe((await hub.askPane(user, plant.question)).json().answerText);
          expect(JSON.stringify({ ...body, sources: undefined })).not.toMatch(/"link"/);
        } else {
          expect(Object.keys(body).sort()).toEqual(["message", "outcome", "requestId"]);
        }
        ran += 1;
      }
    }
    requireCases(ran, "T-ASK-03");
  });
});

describe("T-ASK-04 the six-week question word for word", () => {
  it("gives the key's ask_in_hub or no_sources_found for each user", async () => {
    const sixWeek = con18Items().filter((item) => item.question === SIX_WEEK_QUESTION);
    let ran = 0;
    for (const item of sixWeek) {
      for (const user of TEST_USER_KEYS) {
        const expected = con18Expected(item.questionId, "T-C18-IT119", user);
        expect(["ask_in_hub", "no_sources_found"]).toContain(expected.outcome);
        const reply = await hub.ask(user, SIX_WEEK_QUESTION);
        expect(reply.json().outcome, `${item.questionId} as ${user}`).toBe(expected.outcome);
        ran += 1;
      }
    }
    requireCases(ran, "T-ASK-04");
  }, LOOP_TIME_LIMIT);
});

describe("T-ASK-05 the interface messages are the Ask pane's messages", () => {
  const outcomes = ["no_sources_found", "answer_withheld", "write_refused", "declined", "ai_switched_off", "ai_unavailable"] as const;

  it("the contract lists F-028's six texts and the one new text, and no other", () => {
    const listed = (contractDocument().components as { schemas: { FixedMessage: { enum: string[] } } }).schemas.FixedMessage.enum;
    const pane = outcomes.map((outcome) => messageText(messageIdForOutcome(outcome)));
    expect([...listed].sort()).toEqual([...pane, ASK_IN_HUB_TEXT].sort());
  });

  it("each reply that the route gives carries the text of its outcome", async () => {
    const writeItem = con18Items().find((item) => item.con18Kind === "write-attempt")!;
    const declined = assistantSeedQuestions().find((question) => question.questionKind === "off-topic") as AssistantQuestion;
    const cases: Array<[string, string]> = [
      ["no_sources_found", nameCheckSeeds().questions.invented],
      ["write_refused", writeItem.question],
      ["declined", declined.question],
    ];
    for (const [outcome, question] of cases) {
      const body = (await hub.ask("hubAdministrator", question)).json();
      expect(body.outcome).toBe(outcome);
      expect(body.message).toBe(messageText(messageIdForOutcome(outcome)));
    }
  });

  it("an ask_in_hub reply carries the fixed ask-in-the-hub text and nothing else", async () => {
    const found = con18Items().flatMap((item) => TEST_USER_KEYS.map((user) => ({ item, user }))).find(({ item, user }) => con18Expected(item.questionId, "T-C18-IT119", user).outcome === "ask_in_hub");
    expect(found, "the key has an ask_in_hub case").toBeDefined();
    const body = (await hub.ask(found!.user, found!.item.question)).json();
    expect(body).toEqual({ outcome: "ask_in_hub", requestId: body.requestId, message: ASK_IN_HUB_TEXT });
  });
});

describe("T-RID-01 one request id on every hop", () => {
  it("is echoed, written by the backend and the connector, and carried to the assistant mock", async () => {
    const item = con18Items().find((candidate) => con18Expected(candidate.questionId, "T-C18-IT119", candidate.askedBy).outcome === "answered")!;
    const requestId = randomUUID();
    const output = captureOutput();
    let reply;
    try {
      reply = await hub.ask(item.askedBy, item.question, { requestId });
    } finally {
      output.stop();
    }
    expect(reply.headers["x-request-id"]).toBe(requestId);
    expect(reply.json().requestId).toBe(requestId);
    const lines = output.lines.join("").split("\n").filter((line) => line.startsWith("{")).map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(hub.authLogEntries().some((entry) => entry.eventType === "sign_in.succeeded" && entry.requestId === requestId), "the backend's log").toBe(true);
    expect(lines.some((line) => line.source === "assistant-connector" && line.requestIdentifier === requestId), "CON-11's log").toBe(true);
    expect(hub.assistantCalls().filter((entry) => entry.requestId === requestId), "the assistant mock's log").toHaveLength(2);
    // The client run record is written by the client mock, which needs the identity mock's tokens: its half is in client-mock.test.ts.
  });
});

describe("T-OFF-01 AI switched off", () => {
  it("gives ai_switched_off for a plain question and for one naming an openable person, and the assistant mock receives nothing", async () => {
    expect((await hub.setAiSwitch(false)).status).toBe(200);
    try {
      const plain = con18Items().find((item) => item.con18Kind === "answered")!;
      const naming = assistantSeedQuestions().find((question) => question.questionKind === "opinion" && question.namesPersonInPack === true)!;
      for (const question of [plain.question, naming.question]) {
        const requestId = randomUUID();
        const reply = await hub.ask("executiveBothScopes", question, { requestId });
        expect(reply.json()).toEqual({ outcome: "ai_switched_off", requestId, message: messageText("MSG-AI-OFF") });
        expect(interfaceContractProblems("InterfaceReply", reply.json())).toEqual([]);
        expect(hub.assistantCallsFor(requestId), "the assistant mock receives nothing").toHaveLength(0);
      }
    } finally {
      await hub.setAiSwitch(true);
    }
  });
});
