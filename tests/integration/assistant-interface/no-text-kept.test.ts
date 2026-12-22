// T029 (FR-015, NFR-SEC-L01, FS-ACC-08; T-LOG-03): after a full run, no store of the hub holds the text of any question or any
// answer of the run. The run is the 20 CON-18 items asked by the 4 test users (80 questions, every outcome the key gives). The
// stores read are every row of the records mock (the business tables and F-006's access log), the hub's outbox of security
// events (the events SYS-011 is given), the documents mock's request log, and the backend's own request log and diagnostic lines
// (what it wrote to standard output). The question and answer texts come from the answer key and the seed, not from the route.
// The assistant mock is not a store of the hub: it is the other assistant's side, and it is given the question by design.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startInterfaceWorld, type InterfaceWorld } from "../../helpers/interface-backend";
import { con18Expected, con18Items, expectedInterfaceReply, requireCases } from "../../helpers/interface-key";
import { recordsSnapshot } from "../../helpers/interface-sweep";
import { TEST_USER_KEYS } from "../../helpers/interface-users";

let hub: InterfaceWorld;
const diagnosticLines: string[] = [];

beforeAll(async () => {
  hub = await startInterfaceWorld();
}, 120_000);
afterAll(async () => { await hub?.close(); });

describe("T-LOG-03 no question or answer text is kept", () => {
  it("holds no question and no answer of the run in the records, the access log, the outbox, the documents mock or the backend's logs", async () => {
    const questions = con18Items().map((item) => item.question);
    const answers: string[] = [];
    const recordsAtStart = JSON.stringify(recordsSnapshot(hub));
    const write = vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => { diagnosticLines.push(String(chunk)); return true; });
    let asked = 0;
    try {
      for (const item of con18Items()) {
        for (const user of TEST_USER_KEYS) {
          const reply = await hub.ask(user, item.question);
          asked += 1;
          const expected = con18Expected(item.questionId, "T-C18-IT119", user);
          if (expected.outcome === "answered") {
            // The reply does hold the answer (the caller is given it); the check below is that nothing else does.
            const { answerText } = expectedInterfaceReply(item, "T-C18-IT119", user);
            expect(reply.json().answerText).toBe(answerText);
            answers.push(answerText!);
          }
        }
      }
    } finally {
      write.mockRestore();
    }
    expect(asked).toBe(80);
    requireCases(answers.length, "T-LOG-03 answers");
    requireCases(questions.length, "T-LOG-03 questions");

    const stores: Record<string, string> = {
      records: JSON.stringify(recordsSnapshot(hub)),
      accessLog: JSON.stringify(hub.accessLogRows()),
      outbox: JSON.stringify(await hub.aiQueryEvents()),
      documentsMockRequestLog: JSON.stringify(hub.documents.mock.requestLog(hub.documents.run.runId)),
      backendRequestLog: JSON.stringify(hub.authLogEntries()),
      diagnostics: diagnosticLines.join(""),
    };
    const found: string[] = [];
    for (const [name, text] of Object.entries(stores)) {
      // Text the seed already held is not something the run kept: the records seed holds one of the questions as a record's own words.
      const seeded = name === "records" ? recordsAtStart : "";
      for (const question of questions) if (text.includes(question) && !seeded.includes(question)) found.push(`${name} holds the question "${question}"`);
      for (const answer of answers) if (text.includes(answer) && !seeded.includes(answer)) found.push(`${name} holds an answer "${answer.slice(0, 60)}"`);
    }
    expect(found).toEqual([]);
  }, 300_000);
});
