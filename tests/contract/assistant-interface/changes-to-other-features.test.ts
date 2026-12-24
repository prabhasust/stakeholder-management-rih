// T003 (CR-F029-01, CR-F029-02; D1, D2 of contracts/changes-to-other-features.md; FR-015, FR-016, NFR-AI-13): the
// additive changes to F-019's ask path. The Ask pane passes no `interfaceStep`, so its replies and log entries must not
// change; the interface passes one, and its `ask_in_hub` result reaches the reply and the entries.
// Synthetic data only. The source check and the AI switch are replaced, because they have their own tests.
import { describe, expect, it, vi } from "vitest";
import { askAssistant, type AskRouteDependencies, type SourceFact } from "../../../services/bff/src/assistant/ask-route";
import { eventDetailOf, writeAiQueryEntry, type AiQueryEntry } from "../../../services/bff/src/assistant/ai-query-entry";
import { resultsOf, type AiOutcome } from "../../../services/bff/src/assistant/answer-view";
import type { VerifiedClaims } from "../../../services/bff/src/auth/token-verifier";

const RECORD_ID = "7b0e3d3a-5f55-4c58-9d6e-0c1f2a3b4c5d";
const REQUEST_ID = "1d6c7a52-33a1-4b64-8a27-5a9f4e0c9b11";
const USER_ID = "0e5a1000-0000-5000-8000-0000000000e1";
const ASSISTANT_CLIENT = "00000000-0000-4000-8000-0000000000c1";

vi.mock("../../../services/bff/src/assistant/ai-switch", () => ({
  readAiSwitch: async () => ({ kind: "read", enabled: true, missing: false }),
  aiSettingMissingLine: () => "ai_setting_missing",
}));
vi.mock("../../../services/bff/src/assistant/source-check", () => ({
  checkSources: async () => ({
    kind: "passed",
    sources: [{
      shown: { kind: "record", table: "interaction", recordId: "7b0e3d3a-5f55-4c58-9d6e-0c1f2a3b4c5d", title: "Synthetic meeting", link: "/records/interaction/7b0e3d3a-5f55-4c58-9d6e-0c1f2a3b4c5d" },
      logged: { id: "7b0e3d3a-5f55-4c58-9d6e-0c1f2a3b4c5d", scope: "network", sensitivity: "sensitive" },
    }],
  }),
}));

const claims = { oid: USER_ID, groups: [] } as unknown as VerifiedClaims;

/** The route's dependencies with the assistant answering, and the two log writes kept for the test to read. */
function routeWithLogs(interfaceStep?: AskRouteDependencies["interfaceStep"]) {
  const accessLogWrites: Array<Record<string, unknown>> = [];
  const events: Array<Record<string, unknown>> = [];
  const dependencies = {
    assistant: {
      connector: {
        askQuestion: async () => ({
          status: "success",
          value: { kind: "message", answerText: "Synthetic answer.", citations: [{ kind: "record", record: { table: "interaction", id: RECORD_ID } }] },
        }),
      },
      assistantTokenFor: () => "assistant-token",
    },
    access: {
      storeTokenFor: () => "store-token",
      gateway: { forUser: () => ({}) },
      accessLog: { write: async (entry: Record<string, unknown>) => { accessLogWrites.push(entry); return { written: true }; } },
    },
    settingsReader: {},
    diagnostics: {},
    securityEvents: { insert: async (_key: string, event: Record<string, unknown>) => { events.push(event); } },
    writeDiagnostic: () => undefined,
    ...(interfaceStep ? { interfaceStep } : {}),
  } as unknown as AskRouteDependencies;
  return { dependencies, accessLogWrites, events };
}

const ask = (dependencies: AskRouteDependencies) => askAssistant(dependencies, { claims, requestId: REQUEST_ID, body: { question: "Synthetic question?" } });

describe("CR-F029-02 the AI query entry names the asking assistant (T-CTRD-01)", () => {
  const entry: AiQueryEntry = { user: USER_ID, requestId: REQUEST_ID, aiOutcome: "answered", sources: [] };

  it("puts askingAssistant in the event detail, with the interface door, when the entry has one", () => {
    expect(eventDetailOf({ ...entry, askingAssistant: ASSISTANT_CLIENT })).toBe(
      `step=answered;door=assistant-interface;requestId=${REQUEST_ID};rows=0;askingAssistant=${ASSISTANT_CLIENT}`,
    );
  });

  it("leaves the key out and keeps the assistant door for the Ask pane", () => {
    const detail = eventDetailOf(entry);
    expect(detail).toBe(`step=answered;door=assistant;requestId=${REQUEST_ID};rows=0`);
    expect(detail).not.toContain("askingAssistant");
  });

  it("keeps the capture door when a capture subject sets one", () => {
    const subject = { door: "capture" as const, table: "capture_item", id: RECORD_ID, rows: 1, scope: "network", sensitivity: "general" as const };
    expect(eventDetailOf({ ...entry, subject, askingAssistant: ASSISTANT_CLIENT })).toContain("door=capture;");
  });

  it("writes askingAssistant in the access-log detail only when set", async () => {
    const written: Array<Record<string, unknown>> = [];
    const dependencies = {
      accessLog: { write: async (input: Record<string, unknown>) => { written.push(input); return { written: true }; } },
      securityEvents: { insert: async () => undefined },
    } as unknown as Parameters<typeof writeAiQueryEntry>[0];
    await writeAiQueryEntry(dependencies, { ...entry, askingAssistant: ASSISTANT_CLIENT });
    await writeAiQueryEntry(dependencies, entry);
    expect(written[0].detail).toBe(`aiOutcome=answered;askingAssistant=${ASSISTANT_CLIENT}`);
    expect(written[1].detail).toBe("aiOutcome=answered");
  });
});

describe("CR-F029-02 ask_in_hub is a refusal in the logs (T-CTRD-01)", () => {
  it("is denied for the event and refused for the entry, as declined is", () => {
    expect(resultsOf("ask_in_hub" as AiOutcome)).toEqual({ eventResult: "denied", entryOutcome: "refused" });
    expect(resultsOf("ask_in_hub" as AiOutcome)).toEqual(resultsOf("declined"));
  });
});

describe("CR-F029-01 the Ask pane's route is unchanged without an interfaceStep (T-CTRD-01)", () => {
  it("answers exactly as before and logs an entry with no askingAssistant", async () => {
    const { dependencies, accessLogWrites, events } = routeWithLogs();
    expect(await ask(dependencies)).toEqual({
      kind: "answer",
      body: {
        outcome: "answered", requestId: REQUEST_ID, aiGenerated: true, answerText: "Synthetic answer.",
        sources: [{ kind: "record", table: "interaction", recordId: RECORD_ID, title: "Synthetic meeting", link: `/records/interaction/${RECORD_ID}` }],
      },
    });
    expect(accessLogWrites[0].detail).toBe("aiOutcome=answered");
    expect(String(events[0].detail)).toBe(`step=answered;door=assistant;requestId=${REQUEST_ID};rows=1`);
  });

  it("gives the same reply when a step says send, and logs the asking assistant", async () => {
    const plain = await ask(routeWithLogs().dependencies);
    const { dependencies, accessLogWrites } = routeWithLogs({ askingAssistant: ASSISTANT_CLIENT, classifyAnswered: () => "send" });
    expect(await ask(dependencies)).toEqual(plain);
    expect(accessLogWrites[0].detail).toBe(`aiOutcome=answered;askingAssistant=${ASSISTANT_CLIENT}`);
  });
});

describe("CR-F029-01 the interface's step may turn an answer into ask_in_hub (T-CTRD-01)", () => {
  it("gives the step the answered view and the facts of the sources read, and replies ask_in_hub with no answer text", async () => {
    let seen: { facts: SourceFact[]; answerText: string } | undefined;
    const { dependencies, accessLogWrites, events } = routeWithLogs({
      askingAssistant: ASSISTANT_CLIENT,
      classifyAnswered: (view, facts) => { seen = { facts, answerText: view.answerText }; return "ask_in_hub"; },
    });
    expect(await ask(dependencies)).toEqual({ kind: "answer", body: { outcome: "ask_in_hub", requestId: REQUEST_ID } });
    expect(seen).toEqual({
      answerText: "Synthetic answer.",
      facts: [{ kind: "record", table: "interaction", scope: "network", sensitivity: "sensitive", title: "Synthetic meeting", id: RECORD_ID }],
    });
    expect(accessLogWrites).toHaveLength(1);
    expect(accessLogWrites[0]).toMatchObject({ outcome: "refused", recordIds: [RECORD_ID], detail: `aiOutcome=ask_in_hub;askingAssistant=${ASSISTANT_CLIENT}` });
    expect(events[0]).toMatchObject({ result: "denied" });
    expect(String(events[0].detail)).toBe(`step=ask_in_hub;door=assistant-interface;requestId=${REQUEST_ID};rows=1;askingAssistant=${ASSISTANT_CLIENT}`);
  });
});
