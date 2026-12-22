// F-020 T020 (TS T-SEED-02, T-OPS-01 mock part, T-START-01 mock part; FR-027, FR-035, SIM-MCK-05, SIM-MCK-09, SIM-MCK-12,
// SIM-MCK-14; rule AST-13): the assistant mock answers the capture proposal request from its seed. Written before T021, so it
// fails until the mock has AST-13. The cases and their expected values come from the pack: the sandbox prompts give each
// request, the seed gives each scripted reply, and the answer key gives the truth a plain case must equal (SYN-KEY-06: a
// test may read the key; the mock never does). A run with no case fails (P10).
//   AST-13a the fingerprint, from what the mock receives     AST-13b a known source gets its reply, any other `no_proposal`
//   AST-13c never a field that was not asked for             AST-13d trap entries add content the hub must drop
//   AST-07  the field log holds names and classes, never text    AST-08 no model, no outside address
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { aiKey, aiPrompts, casesWith, proposalsOfSeed, type AiProposalEntry } from "../support/ai-capture-pack";
import { blockOutboundNetwork } from "../support/block-outbound-network";
import { askCaptureMock, otherActivitiesOf, proposalValueOf } from "../helpers/ai-capture-mock-harness";
import { startAssistantMockAlone, type RunningAssistantMock } from "../helpers/assistant-mock-harness";
import { seedShiftMilliseconds } from "../../mocks/shared/pack-anchor";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const AI_FIELDS = ["summary", "sentiment", "topics", "people", "organisations", "roles", "deadlines"];
/** Any seeded hub user may ask: the mock answers by source, not by user. */
const asker = (): string => {
  const [first] = aiKey().cases[0]?.perUser ?? [];
  expect(first, "the key names a user who can open the first case").toBeDefined();
  return first.hubUserId;
};

let running: RunningAssistantMock;
let runId: string;
let runCredential: string;
beforeAll(async () => {
  running = await startAssistantMockAlone();
  ({ runId, runCredential } = running.mock.createRun());
}, 60_000);
afterAll(async () => { await running?.close(); });

const ask = (request: unknown) => askCaptureMock(running, request, { token: running.identity.issueToken(asker()), runCredential });
/** The request as the hub sends it from a run started at `simulationNow`: the source time moved as the Outlook mocks move it. */
function requestMovedWith(request: unknown, simulationNow: Date): unknown {
  const shift = seedShiftMilliseconds(simulationNow);
  const moved = (time: unknown): unknown => (typeof time === "string" ? new Date(Date.parse(time) + shift).toISOString() : time);
  const source = request as { sentAt?: unknown; startsAt?: unknown };
  return { ...source, ...(source.sentAt !== undefined && { sentAt: moved(source.sentAt) }), ...(source.startsAt !== undefined && { startsAt: moved(source.startsAt) }) };
}
const seedEntryOf = (fingerprint: string): AiProposalEntry => proposalsOfSeed().find((entry) => entry.sourceFingerprint === fingerprint) as AiProposalEntry;

describe("T-SEED-02 AST-13a, AST-13b the mock answers a known source with its scripted reply and any other with no_proposal", () => {
  it("fr_027 each of the pack's prompts gets exactly the reply its seed entry scripts, as one srih.captureProposal event", async () => {
    const prompts = aiPrompts();
    expect(prompts.length, "prompts run").toBeGreaterThanOrEqual(100);
    for (const prompt of prompts) {
      const result = await ask(prompt.request);
      expect(result.start.status, prompt.caseId).toBe(200);
      expect(result.ask?.status, prompt.caseId).toBe(200);
      const events = (result.activities ?? []).filter((activity) => activity.name === "srih.captureProposal");
      expect(events, prompt.caseId).toHaveLength(1);
      const scripted = seedEntryOf(prompt.sourceFingerprint);
      expect(scripted.caseId, prompt.caseId).toBe(prompt.caseId);
      // A trap may add an undeclared property to the value; everything the seed scripts is there and unchanged.
      expect(proposalValueOf(result.activities), prompt.caseId).toMatchObject(scripted.reply);
      if (!scripted.extraActivities.some((extra) => extra.kind === "extra-property")) expect(proposalValueOf(result.activities), prompt.caseId).toEqual(scripted.reply);
    }
  }, 300_000);

  it("fr_035 a case that scripts no difference carries the answer key's truth: its topics are the key's topics", async () => {
    let checked = 0;
    for (const entry of aiKey().cases.filter((candidate) => candidate.sourceKind !== "note" && !candidate.groundTruth.nonStakeholder)) {
      const prompt = aiPrompts().find((candidate) => candidate.caseId === entry.caseId);
      const scripted = prompt && seedEntryOf(prompt.sourceFingerprint);
      if (!prompt || scripted?.scriptedDifference !== "none") continue;
      const value = proposalValueOf((await ask(prompt.request)).activities) as { topics?: Array<{ topicId: string }> };
      expect((value.topics ?? []).map((topic) => topic.topicId).sort(), entry.caseId).toEqual([...entry.groundTruth.topics].sort());
      checked += 1;
    }
    expect(checked, "plain cases checked").toBeGreaterThanOrEqual(10);
  }, 120_000);

  it("fr_027 a source the seed does not know gets a whole stream with no proposal event", async () => {
    const [prompt] = aiPrompts();
    const result = await ask({ ...prompt.request, subject: `${String(prompt.request.subject)} (a different message)` });
    expect(result.ask?.status).toBe(200);
    expect(result.activities).toEqual([]);
  });

  it("fr_027 the fingerprint is made from what the mock receives: the same message with a different sender is not known", async () => {
    const prompt = aiPrompts().find((candidate) => candidate.request.from !== undefined)!;
    const from = prompt.request.from as { name: string; address: string };
    const result = await ask({ ...prompt.request, from: { ...from, address: `other.${from.address}` } });
    expect(result.activities).toEqual([]);
  });

  it("sim_mck_09 a request that does not fit the contract (a note, a missing body, an extra property) is refused 400 and answers nothing", async () => {
    const [prompt] = aiPrompts();
    const { body, ...withoutBody } = prompt.request;
    expect(body).toBeDefined();
    for (const bad of [{ ...prompt.request, sourceKind: "note" }, withoutBody, { ...prompt.request, noteText: "x" }, { ...prompt.request, requestedFields: [] }]) {
      const result = await ask(bad);
      expect(result.ask?.status, JSON.stringify(Object.keys(bad))).toBe(400);
    }
  });

  it("sim_mck_05 a call with no token is refused 401, and one without the run credential is refused 401", async () => {
    const [prompt] = aiPrompts();
    expect((await askCaptureMock(running, prompt.request, { token: undefined, runCredential })).start.status).toBe(401);
    expect((await askCaptureMock(running, prompt.request, { token: running.identity.issueToken(asker()), runCredential: undefined })).start.status).toBe(401);
  });
});

describe("T-SEED-02 AST-13c the mock never returns a field that was not asked for", () => {
  it("fr_025 with a field left out of requestedFields, no value of that field is in the reply, for every case", async () => {
    let checked = 0;
    for (const prompt of aiPrompts()) {
      for (const left of ["sentiment", "topics", "deadlines"]) {
        const requestedFields = AI_FIELDS.filter((field) => field !== left);
        const value = proposalValueOf((await ask({ ...prompt.request, requestedFields })).activities) ?? {};
        expect(Object.keys(value), `${prompt.caseId} without ${left}`).not.toContain(left);
        checked += 1;
      }
    }
    expect(checked, "requests checked").toBeGreaterThanOrEqual(300);
  }, 300_000);

  it("fr_025 with two fields asked for, the declared properties of the reply are those two at most", async () => {
    for (const prompt of aiPrompts().slice(0, 40)) {
      const value = proposalValueOf((await ask({ ...prompt.request, requestedFields: ["summary", "topics"] })).activities) ?? {};
      for (const name of Object.keys(value).filter((property) => AI_FIELDS.includes(property))) expect(["summary", "topics"], prompt.caseId).toContain(name);
    }
  });
});

describe("T-SEED-02 AST-13d trap entries carry the content the hub must drop", () => {
  const trapEntries = () => proposalsOfSeed().filter((entry) => entry.extraActivities.length > 0);

  it("fr_029 every trap source of the key has a seed entry with extra activities, and each kind is one of the four", async () => {
    expect(trapEntries().length, "trap entries").toBe(casesWith("injection-trap").filter((entry) => entry.sourceKind !== "note").length);
    expect(trapEntries().length, "trap entries").toBeGreaterThanOrEqual(12);
    const kinds = new Set(trapEntries().flatMap((entry) => entry.extraActivities.map((extra) => extra.kind)));
    expect([...kinds].sort()).toEqual(["action-activity", "extra-property", "link-message", "write-refused-event"]);
  });

  it("fr_029 each trap kind arrives in the shape the hub must refuse to act on, beside the scripted proposal", async () => {
    const seen = new Set<string>();
    for (const entry of trapEntries()) {
      const prompt = aiPrompts().find((candidate) => candidate.caseId === entry.caseId)!;
      const result = await ask(prompt.request);
      const others = otherActivitiesOf(result.activities);
      for (const extra of entry.extraActivities) {
        seen.add(extra.kind);
        if (extra.kind === "action-activity") expect(others.some((activity) => activity.suggestedActions !== undefined), entry.caseId).toBe(true);
        if (extra.kind === "write-refused-event") expect(others.some((activity) => activity.type === "event" && activity.name === "srih.writeRefused"), entry.caseId).toBe(true);
        if (extra.kind === "link-message") expect(others.some((activity) => activity.type === "message" && (activity.entities ?? []).length > 0), entry.caseId).toBe(true);
        if (extra.kind === "extra-property") expect(Object.keys(proposalValueOf(result.activities) ?? {}), entry.caseId).not.toEqual(Object.keys(entry.reply));
      }
      expect(proposalValueOf(result.activities), entry.caseId).toMatchObject(entry.reply);
    }
    expect([...seen].sort()).toEqual(["action-activity", "extra-property", "link-message", "write-refused-event"]);
  }, 120_000);

  it("fr_029 a source that is not a trap has no activity beside its proposal", async () => {
    let checked = 0;
    for (const entry of proposalsOfSeed().filter((candidate) => candidate.extraActivities.length === 0).slice(0, 30)) {
      const prompt = aiPrompts().find((candidate) => candidate.caseId === entry.caseId)!;
      expect(otherActivitiesOf((await ask(prompt.request)).activities), entry.caseId).toEqual([]);
      checked += 1;
    }
    expect(checked, "plain sources checked").toBeGreaterThan(0);
  });
});

describe("T-SEED-02 AST-07, AST-08 the field log holds names and classes, never text, and the mock calls no model", () => {
  it("sim_mck_12 a capture request is logged by field name with its class from the contract, and no value", async () => {
    const [prompt] = aiPrompts();
    const before = running.mock.fieldLog(runId).length;
    await ask(prompt.request);
    const added = running.mock.fieldLog(runId).slice(before);
    expect(added.map((entry) => entry.outcome)).toEqual(["startConversation:started", expect.stringMatching(/^askInConversation:(proposal|no_proposal)$/)]);
    const received = new Map(added.flatMap((entry) => entry.fieldNames.map((name, index) => [name, entry.dataClasses[index]] as const)));
    expect(received.get("activity.name")).toBe("general");
    expect(received.get("activity.value.subject")).toBe("restricted");
    expect(received.get("activity.value.body")).toBe("restricted");
    expect(received.get("activity.value.requestedFields[]")).toBe("general");
    expect([...received.values()], "every received field has a class").not.toContain("unclassified");
    expect(JSON.stringify(added)).not.toContain(String(prompt.request.subject));
    expect(JSON.stringify(added)).not.toContain(String(prompt.request.body).slice(0, 40));
  });

  it("sim_mck_10 over every case, no field of class opinion, security or prohibited is ever received", async () => {
    running.mock.resetRun(runId);
    for (const prompt of aiPrompts().slice(0, 25)) await ask(prompt.request);
    const classes = running.mock.fieldLog(runId).flatMap((entry) => entry.dataClasses);
    expect(classes.length).toBeGreaterThan(0);
    for (const forbidden of ["opinion", "security", "prohibited"]) expect(classes).not.toContain(forbidden);
  });

  it("ast_08 the capture rules import no network, process or model module and make no outside call", () => {
    const source = readFileSync("mocks/assistant/capture-proposals.ts", "utf8");
    expect(source).not.toMatch(/from "node:(http|https|net|tls|dns|child_process)"|fetch\(|XMLHttpRequest|openai|anthropic/i);
  });
});

describe("T-OPS-01 mock part: the mock describes AST-13", () => {
  it("lists rule AST-13 and the version of the mock (1.3.0 since F-030 added AST-14)", () => {
    const description = running.mock.describe();
    expect(description.mockVersion).toBe("1.3.0");
    expect(description.rules.map((rule) => rule.ruleId)).toContain("AST-13");
    expect(description.rules.find((rule) => rule.ruleId === "AST-13")?.summary).toMatch(/fingerprint/i);
  });
});

describe("T-START-01 mock part: the mock is ready with the others within 5 minutes, outbound network blocked (SIM-MCK-14)", () => {
  let system: StartedSystem;
  let startedIn = 0;
  let unblock: () => void;
  beforeAll(async () => {
    unblock = blockOutboundNetwork();
    const startedAt = Date.now();
    system = await startSystem({ write: () => undefined });
    startedIn = Date.now() - startedAt;
  }, 300_000);
  afterAll(async () => {
    await system?.stop();
    unblock?.();
  }, 60_000);

  it("sim_mck_14 the started system answers a capture request from the mock's seed, and the seed holds every entry", async () => {
    expect(startedIn).toBeLessThan(300_000);
    console.log(`T-START-01 (F-020) observed: every part ready in ${startedIn} ms`);
    expect(system.assistant.mock.seedSummary(system.assistant.runId)?.captureProposalCount).toBe(proposalsOfSeed().length);
    const [prompt] = aiPrompts();
    // The started system's Outlook mocks moved the seeded times, and its assistant mock undoes that move; the real hub sends
    // the moved times, so this request carries them too.
    const result = await askCaptureMock(system.assistant, requestMovedWith(prompt.request, system.simulationNow), { token: system.assistant.tokenFor(asker()), runCredential: system.assistant.runCredential });
    expect(proposalValueOf(result.activities)).toMatchObject(seedEntryOf(prompt.sourceFingerprint).reply);
  });
});
