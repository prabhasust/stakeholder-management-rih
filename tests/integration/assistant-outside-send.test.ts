// T033 (US7; FR-015, FR-017; SC-009; IT-41, IT-42; BI-19, FR-017's source): T-OUT-01, nothing leaves the client's environment. A full
// scenario of questions is asked through the started system: one of each kind in the seed, as U2. Afterwards no
// mock holds anything new addressed outside the client, CON-11 reached only the assistant, and nothing the backend
// wrote names any address that is not on this computer.
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { askHub, captureOutput, mockCalls, recordsFingerprint } from "../helpers/assistant-ask";
import { assistantSeedQuestions, U2 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
/** Any http or https address that is not loopback. */
const OUTSIDE_ADDRESS = /https?:\/\/(?!127\.0\.0\.1[:/]|localhost[:/])[^\s"'`]+/g;

describe("T-OUT-01 a full scenario sends nothing outside the client (SC-009)", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("leaves the records unchanged, reaches only the assistant, and writes no outside address", async () => {
    const token = await system.tokenFor(U2);
    const recordsBefore = recordsFingerprint(system);
    const callsBefore = mockCalls(system).length;
    const kinds = new Map(assistantSeedQuestions().map((question) => [question.questionKind, question]));
    const output = captureOutput();
    const outcomes: string[] = [];
    try {
      for (const question of kinds.values()) {
        const reply = await askHub(system, { token, body: { question: question.question } });
        outcomes.push(String(reply.json().outcome ?? reply.status));
      }
    } finally {
      output.stop();
    }
    expect(outcomes.length).toBeGreaterThan(3);

    // Nothing written to any record: asking writes only its AI query entry, which the fingerprint leaves out.
    expect(recordsFingerprint(system)).toBe(recordsBefore);
    // Every assistant call the backend made is the assistant mock's: two per question (a new conversation, then the question).
    const diagnostics = output.lines.join("").split("\n").filter((line) => line.includes("\"source\":\"assistant-connector\""))
      .map((line) => JSON.parse(line) as { target: string });
    expect(diagnostics).toHaveLength(outcomes.length);
    for (const diagnostic of diagnostics) expect(diagnostic.target).toBe("SYS-009");
    expect(mockCalls(system).length - callsBefore).toBe(2 * outcomes.length);
    // No address outside this computer in anything the backend wrote while the questions were asked.
    expect(output.lines.join("").match(OUTSIDE_ADDRESS) ?? []).toEqual([]);
  }, START_TIME_LIMIT);

  it("CON-11's code holds no address but the loopback defaults: every other address comes from its settings", () => {
    const sources = readdirSync("connectors/assistant").filter((name) => name.endsWith(".ts"));
    expect(sources.length).toBeGreaterThan(5);
    for (const name of sources) {
      const code = readFileSync(`connectors/assistant/${name}`, "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
      expect(code.match(OUTSIDE_ADDRESS) ?? [], name).toEqual([]);
    }
  });
});
