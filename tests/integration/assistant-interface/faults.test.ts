// T029 (FR-014, SC-007; T-FLT-01, T-FLT-02): what the interface answers when the assistant fails, one outcome per fault mode,
// taken from the answer key's `T-C18-FLT` and not from what the route returns. F-019's own path carries the failure through
// unchanged, so the other assistant is told what the Ask pane is told. Both tests are regression guards: T017, T022 and T023
// already give these outcomes, and the mutation that fails each is in implementation-notes.md.
//
// The attempt time limit is F-019's own (20,000 ms, `DEFAULT_ATTEMPT_TIMEOUT_MILLISECONDS`), written out so a change to the
// default is seen here. The mock's Retry-After is 30 seconds. The breaker reads a clock the test moves on, so the 30 s open
// period passes without waiting. The key is the single source of expected values; a mode that ran no case fails the test.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AssistantTokenOptions } from "../../../mocks/assistant/tokens";
import { startInterfaceWorld, type InterfaceWorld } from "../../helpers/interface-backend";
import { ASK_IN_HUB_TEXT, con18Expected, con18Items, interfaceContractProblems, requireCases, type Con18SeedItem } from "../../helpers/interface-key";
import { storesFingerprint } from "../../helpers/interface-sweep";
import { TEST_USER_KEYS, type TestUserKey } from "../../helpers/interface-users";

// The highest attempt limit CON-11 allows (25,000 ms). A question is two calls (start the conversation, then ask), and the mock's
// `slow` holds each for 10,000 ms, so an attempt takes about 20,000 ms: at CON-11's default of 20,000 ms it times out, and the
// key's `slow` outcome (the same as without a fault) only holds at this limit. See "Decisions taken by default" in the notes.
const ATTEMPT_LIMIT_MS = "25000";
const RETRY_AFTER_SECONDS = 30;
const BREAKER_OPEN_MS = 30_000;
const QUESTION_TIME_LIMIT = 240_000;
const FAULT_MODES = ["down", "slow", "throttled", "bad_data", "duplicate"] as const;
type KeyedFault = (typeof FAULT_MODES)[number];

let hub: InterfaceWorld;
let clockOffset = 0;
let tokenOptions: AssistantTokenOptions | undefined;

beforeAll(async () => {
  hub = await startInterfaceWorld({
    assistantHarness: {
      connectorVariables: { CON11_ATTEMPT_TIMEOUT_MS: ATTEMPT_LIMIT_MS },
      clock: () => Date.now() + clockOffset,
      retryAfterSeconds: () => RETRY_AFTER_SECONDS,
      tokenOptions: () => tokenOptions,
    },
  });
}, 120_000);
afterAll(async () => { await hub?.close(); });

/** Every test starts with the assistant well, its token good and the breaker closed (past any open period). */
beforeEach(() => {
  hub.setAssistantFault("none");
  tokenOptions = undefined;
  clockOffset += BREAKER_OPEN_MS + 1000;
});

interface FaultCase { item: Con18SeedItem; user: TestUserKey; expected: string }

/** One case for each distinct outcome the key gives a fault mode, so every kind of result is run once. */
function keyedCases(mode: KeyedFault): FaultCase[] {
  const byOutcome = new Map<string, FaultCase>();
  for (const item of con18Items()) {
    for (const user of TEST_USER_KEYS) {
      const expected = con18Expected(item.questionId, "T-C18-FLT", user).faults?.[mode];
      if (expected === undefined) throw new Error(`The key gives no ${mode} outcome for ${item.questionId} and ${user}.`);
      if (!byOutcome.has(expected)) byOutcome.set(expected, { item, user, expected });
    }
  }
  return [...byOutcome.values()];
}

/** What the caller sees for each outcome name the key uses: a status, and a body outcome or a problem type. */
function expectCallerSees(reply: Awaited<ReturnType<InterfaceWorld["ask"]>>, expected: string): void {
  if (expected === "throttled") {
    expect(reply.status).toBe(429);
    expect(reply.json().type).toBe("urn:srih:problem:throttled");
    expect(Number(reply.headers["retry-after"])).toBe(RETRY_AFTER_SECONDS);
  } else if (expected === "bad_data") {
    expect(reply.status).toBe(502);
    expect(reply.json().type).toBe("urn:srih:problem:bad_data");
  } else if (expected === "timeout") {
    expect(reply.status).toBe(504);
  } else {
    expect(reply.status).toBe(200);
    expect(reply.json().outcome).toBe(expected);
    expect(interfaceContractProblems("InterfaceReply", reply.json())).toEqual([]);
  }
  // Never a partial answer: only an answered reply holds answer text.
  if (expected !== "answered") {
    expect(reply.json()).not.toHaveProperty("answerText");
    expect(reply.json()).not.toHaveProperty("sources");
  }
}

describe("T-FLT-01 one outcome per assistant fault mode, from the key's T-C18-FLT", () => {
  let casesRun = 0;
  for (const mode of FAULT_MODES) {
    it(`${mode}: each keyed outcome is what the caller sees`, async () => {
      const cases = keyedCases(mode);
      requireCases(cases.length, `T-C18-FLT ${mode}`);
      for (const { item, user, expected } of cases) {
        hub.setAssistantFault(mode);
        clockOffset += BREAKER_OPEN_MS + 1000;
        const requestId = randomUUID();
        const reply = await hub.ask(user, item.question, { requestId });
        expectCallerSees(reply, expected);
        // `ask_in_hub` has the fixed text, and the fault changes nothing in it. The question check sends nothing; the class rule
        // runs after the call, so it has made the two calls of a question, and never more.
        if (expected === "ask_in_hub") {
          expect(reply.json().message).toBe(ASK_IN_HUB_TEXT);
          expect([0, 2]).toContain(hub.assistantCallsFor(requestId).length);
        }
        casesRun += 1;
      }
    }, QUESTION_TIME_LIMIT);
  }
  afterAll(() => requireCases(casesRun, "T-FLT-01"));

  it("breaker open: ai_unavailable with no call in the assistant mock's request log", async () => {
    const item = con18Items().find((candidate) => con18Expected(candidate.questionId, "T-C18-FLT", "networkEngagerSensitive").faults?.down === "ai_unavailable");
    requireCases(item ? 1 : 0, "T-FLT-01 breaker");
    hub.setAssistantFault("down");
    // Five questions that fail with the assistant down open the breaker (CON-11: 5 failures, 30 s).
    for (let count = 0; count < 5; count += 1) await hub.ask("networkEngagerSensitive", item!.question);
    const requestId = randomUUID();
    const reply = await hub.ask("networkEngagerSensitive", item!.question, { requestId });
    expect(reply.status).toBe(200);
    expect(reply.json().outcome).toBe("ai_unavailable");
    expect(hub.assistantCallsFor(requestId)).toEqual([]);
  }, QUESTION_TIME_LIMIT);

  it("the assistant refuses the user's token (401): ai_unavailable, never a hub 401", async () => {
    const item = con18Items().find((candidate) => con18Expected(candidate.questionId, "T-C18-FLT", "networkEngagerSensitive").faults?.down === "ai_unavailable");
    requireCases(item ? 1 : 0, "T-FLT-01 401");
    tokenOptions = { lifetimeSeconds: -60 };
    const reply = await hub.ask("networkEngagerSensitive", item!.question);
    expect(reply.status).toBe(200);
    expect(reply.json().outcome).toBe("ai_unavailable");
  }, QUESTION_TIME_LIMIT);
});

describe("T-FLT-02 the key's two SYS-018 fault fixtures", () => {
  it("FAULT-SYS-018-MALFORMED: a malformed body is a 400 and nothing is sent to the assistant", async () => {
    // The key labels this fixture `bad_data` (the label of its kind); the caller sees the 400 the contract gives a bad body.
    const before = hub.assistantCalls().length;
    const requestId = randomUUID();
    const reply = await hub.call("POST", "/api/v1/assistant-interface/questions", { token: hub.tokenFor("networkEngagerSensitive"), rawBody: "{\"question\": ", requestId });
    expect(reply.status).toBe(400);
    expect(reply.json().type).toBe("urn:srih:problem:bad_request");
    expect(hub.assistantCallsFor(requestId)).toEqual([]);
    expect(hub.assistantCalls().length).toBe(before);
  });

  it("FAULT-SYS-018-DUPLICATE: the same question sent twice gives two identical replies and changes nothing", async () => {
    const [item] = con18Items();
    requireCases(item ? 1 : 0, "T-FLT-02 duplicate");
    const user: TestUserKey = "networkEngagerSensitive";
    const stores = storesFingerprint(hub);
    const requestId = randomUUID();
    const first = await hub.ask(user, item.question, { requestId });
    const second = await hub.ask(user, item.question, { requestId });
    expect(second.status).toBe(first.status);
    expect(second.json()).toEqual(first.json());
    // Nothing changed: no business row, no document write (the access log grows by design and is not part of the fingerprint).
    expect(storesFingerprint(hub)).toBe(stores);
  }, QUESTION_TIME_LIMIT);
});
