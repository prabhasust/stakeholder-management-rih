// T008 (F-028 US3; FR-015, FR-016, FS-ASK-07, FS-ACC-04, SIM-MCK-05, SIM-CON-05; Story 3 scenarios 1, 2, 4): the assistant
// mock's rule AST-12 on the started system. A seed question of kind `off-topic` or `opinion` is a decline: one
// `srih.declined` event, no message, no text, no citation and no other event, for any user with a valid token.
//   T-DECL-01 11 declined questions x 4 users = 44 of 44        T-CTRD-01 (b) the stream fits vendor contract 1.2.0
//   T-DECL-06 (mock part) the run's fault comes first, and `duplicate` repeats the event
// Expected values come from the answer key, never from the mock. Synthetic data only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ASSISTANT_TEST_USERS } from "../../data/synthetic/assistant-answer-key";
import { askMock, vendorSchemaProblems, type AskResult } from "../helpers/assistant-mock-harness";
import { assistantSeedQuestions, expectedFor } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const DECLINED_EVENT = "srih.declined";
const USERS = Object.values(ASSISTANT_TEST_USERS);

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, START_TIME_LIMIT);
afterAll(async () => { await system?.stop(); }, 60_000);

const target = () => ({ url: system.assistant.url, certificatePem: system.assistant.certificatePem });
const ask = (question: string, hubUserId: string): Promise<AskResult> =>
  askMock(target(), question, { token: system.assistant.tokenFor(hubUserId), runCredential: system.assistant.runCredential });

const declinedQuestions = () => assistantSeedQuestions().filter((question) => question.questionKind === "off-topic" || question.questionKind === "opinion");

describe("T-DECL-01 AST-12 an off-topic or opinion question is one declined event and nothing else", () => {
  it("the seed holds 11 such questions (5 off-topic, 6 opinion), and the key says each is declined for every test user", () => {
    expect(declinedQuestions()).toHaveLength(11);
    for (const question of declinedQuestions()) {
      for (const user of USERS) expect(expectedFor(question.questionId, "T-DECL-01", user).outcome, `${question.questionId} ${user}`).toBe("declined");
    }
  });

  it("each of the 44 asks gives exactly one srih.declined event, no message, no text and no citation", async () => {
    let checked = 0;
    for (const question of declinedQuestions()) {
      for (const user of USERS) {
        const result = await ask(question.question, user);
        expect(result.ask?.status, `${question.questionId} ${user}`).toBe(200);
        expect(result.activities, `${question.questionId} ${user}`).toHaveLength(1);
        const [activity] = result.activities ?? [];
        expect(activity.type).toBe("event");
        expect(activity.name).toBe(DECLINED_EVENT);
        // Nothing is echoed: no text, no entity, no attachment, no value.
        expect(Object.keys(activity).sort(), `${question.questionId} ${user}`).toEqual(["id", "name", "type"]);
        checked += 1;
      }
    }
    expect(checked).toBe(44);
  }, 180_000);

  it("a declined reply adds no delay: it is not slower than an unknown question by more than a second", async () => {
    const [declined] = declinedQuestions();
    const declinedTimes: number[] = [];
    const unknownTimes: number[] = [];
    for (let round = 0; round < 3; round += 1) {
      declinedTimes.push((await ask(declined.question, ASSISTANT_TEST_USERS.hubAdministrator)).elapsedMilliseconds);
      unknownTimes.push((await ask("Which synthetic moon base hosted the T-DECL-01 meeting?", ASSISTANT_TEST_USERS.hubAdministrator)).elapsedMilliseconds);
    }
    expect(Math.min(...declinedTimes)).toBeLessThan(Math.min(...unknownTimes) + 1000);
  });
});

describe("T-CTRD-01 (b) the declined stream fits vendor contract 1.2.0, with no undeclared property", () => {
  it("every declined activity is a whole contract Activity", async () => {
    for (const question of declinedQuestions()) {
      const result = await ask(question.question, ASSISTANT_TEST_USERS.executiveBothScopes);
      for (const activity of result.activities ?? []) expect(vendorSchemaProblems("Activity", activity), question.questionId).toEqual([]);
    }
  }, 60_000);
});

describe("T-DECL-06 (mock part) the run's fault comes before the decline; duplicate repeats it", () => {
  const user = ASSISTANT_TEST_USERS.networkEngagerSensitive;
  const question = () => declinedQuestions()[0].question;
  afterAll(() => { system?.assistant.setFault("none"); });

  it("down: 503 and no stream, never a decline", async () => {
    system.assistant.setFault("down");
    expect((await ask(question(), user)).start.status).toBe(503);
  });

  it("throttled: 429 with Retry-After, never a decline", async () => {
    system.assistant.setFault("throttled");
    const result = await ask(question(), user);
    expect(result.start.status).toBe(429);
    expect(result.start.headers["retry-after"]).toBeDefined();
  });

  it("bad_data: a stream that does not parse, never a decline", async () => {
    system.assistant.setFault("bad_data");
    const result = await ask(question(), user);
    expect(result.activities).toBeUndefined();
  });

  it("duplicate: the declined event twice, and nothing else", async () => {
    system.assistant.setFault("duplicate");
    const result = await ask(question(), user);
    expect(result.activities?.map((activity) => activity.name)).toEqual([DECLINED_EVENT, DECLINED_EVENT]);
    expect(result.activities?.every((activity) => activity.type === "event")).toBe(true);
  });
});
