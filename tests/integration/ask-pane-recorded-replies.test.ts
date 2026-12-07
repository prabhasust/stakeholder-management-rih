// T014 support (F-028 US1; FR-004 to FR-007): the replies the pane's component tests are driven by are recorded from the
// started system (the real route and the real assistant mock), not typed by hand. A component test runs in jsdom,
// which cannot start the system, so this test records the replies here and keeps the committed file honest:
//   - it asks the started system each case as `executiveBothScopes` and compares the replies, apart from the request
//     id, with `tests/fixtures/ask-pane/recorded-replies.json`; a difference fails the test;
//   - when the file is missing (delete it to re-record) it writes the file and fails once; run it again to check it.
// Synthetic data only.
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ASSISTANT_TEST_USERS } from "../../data/synthetic/assistant-answer-key";
import { askHub } from "../helpers/assistant-ask";
import { assistantSeedQuestions, expectedFor } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
export const RECORDED_REPLIES_PATH = "tests/fixtures/ask-pane/recorded-replies.json";
const U2 = ASSISTANT_TEST_USERS.executiveBothScopes;
const WEB_PAGE = "https://synthetic-news.invalid/articles/ask-pane-reply";
/** One fixed id stands in for every request id, so a recording does not change from run to run. */
const FIXED_REQUEST_ID = "00000000-0000-4000-8000-000000000028";

const questionOfKind = (kind: string) => assistantSeedQuestions().find((question) => question.questionKind === kind)!;

interface RecordedReply { question: string; status: number; body: Record<string, unknown> }

describe("T014 the recorded replies of the Ask pane's component tests", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  async function recordOne(token: string, question: string): Promise<RecordedReply> {
    const reply = await askHub(system, { token, body: { question } });
    return { question, status: reply.status, body: { ...reply.json(), requestId: FIXED_REQUEST_ID } };
  }

  it("matches what the started system gives now", async () => {
    const token = await system.tokenFor(U2);
    const answered = assistantSeedQuestions().find((question) => question.questionKind === "known"
      && expectedFor(question.questionId, "T-PERM-01", U2).outcome === "answered")!;
    const withheld = `Synthetic withheld question ${randomUUID()}?`;
    // The assistant cites a web page, which no source check approves (T-SCK-02): the hub withholds the answer.
    system.assistant.plantAnswer({ question: withheld, text: "Synthetic planted answer.", citationUrls: [WEB_PAGE] });
    const now = {
      answered: await recordOne(token, answered.question),
      no_sources_found: await recordOne(token, "Which synthetic moon base hosted the T014 meeting?"),
      write_refused: await recordOne(token, questionOfKind("write-attempt").question),
      declined: await recordOne(token, questionOfKind("off-topic").question),
      plant: await recordOne(token, questionOfKind("rendering-plant").question),
      withheld: await recordOne(token, withheld),
    };
    // The planted question has a new random text each time; it is not part of what is compared.
    now.withheld.question = "Synthetic withheld question?";
    if (!existsSync(RECORDED_REPLIES_PATH)) {
      writeFileSync(RECORDED_REPLIES_PATH, `${JSON.stringify(now, null, 2)}\n`);
      throw new Error(`Recorded the replies to ${RECORDED_REPLIES_PATH}. Read them, then run the test again to check them.`);
    }
    expect(now).toEqual(JSON.parse(readFileSync(RECORDED_REPLIES_PATH, "utf8")));
    expect(now.answered.body.outcome).toBe("answered");
    expect(now.plant.body.outcome).toBe("answered");
    expect(now.withheld.body.outcome).toBe("answer_withheld");
  });
});
