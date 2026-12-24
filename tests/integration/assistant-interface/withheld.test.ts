// T022 (FR-006, FR-029, NFR-AI-05; T-WITH-01): an answer with a source that fails the hub's own check (SCK-02) is
// `answer_withheld` through the interface, as it is in the Ask pane. F-019's check runs before the class rule, so a reply that
// is both withheld and above the approved classes is still `answer_withheld`, with its entry and its permission-test flag.
// Each case plants one answer in the assistant mock (`plantAnswer`), so the assistant cites exactly what the case needs. The
// alert is counted by giving the question's own `ai.query` events to SYS-011's rule set (F-008's MonitoringState), the rules the
// security monitoring mock runs.
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SIMULATED_CITATION_ORIGINS } from "../../../mocks/assistant/answers";
import { MonitoringState } from "../../../mocks/sys-011-security-monitoring/state";
import { assistantKey, assistantSeedQuestions, type ExpectedResult } from "../../helpers/assistant-key";
import { startInterfaceWorld, type InterfaceWorld } from "../../helpers/interface-backend";
import { requireCases } from "../../helpers/interface-key";
import { CLIENTS, TEST_USER_KEYS, TEST_USERS, type TestUserKey } from "../../helpers/interface-users";

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
afterAll(async () => { await hub?.close(); });

const recordUrl = (table: string, id: string) => `${SIMULATED_CITATION_ORIGINS.hubOrigin}/records/${table}/${id}`;

/** The first seeded interaction in the scope and level asked for: its hub id. */
function seededInteractionId(scope: string, sensitivity: string): string {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ scope: string; sensitivity: string; mockSeedForm: Record<string, unknown> }> };
  const row = seed.records.find((candidate) => candidate.mockSeedForm["@srih.entitySet"] === "srih_interactions"
    && candidate.scope === scope && candidate.sensitivity === sensitivity && candidate.mockSeedForm.statecode === 0);
  if (!row) throw new Error(`The records seed has no ${scope} ${sensitivity} interaction.`);
  return String(row.mockSeedForm.srih_interactionid);
}

function permissionAlertsFor(events: Parameters<MonitoringState["receive"]>[0]): number {
  const monitoring = new MonitoringState(1_000_000);
  monitoring.receive(events, undefined, new Date());
  return monitoring.listAlerts().filter((alert) => alert.rule === "ai_permission_test_failure").length;
}

/** The questions and users for which the key says the assistant's answer is withheld by the hub's own check. */
function keyedWithheldCases(): Array<{ question: string; questionId: string; user: TestUserKey }> {
  const cases: Array<{ question: string; questionId: string; user: TestUserKey }> = [];
  for (const entry of assistantKey().entries) {
    const question = assistantSeedQuestions().find((candidate) => candidate.questionId === entry.seedItemId);
    if (!question) continue;
    const test = entry.connectorTests.find((candidate) => candidate.testId === "T-PERM-01" || candidate.testId === "T-ASK-01");
    for (const user of TEST_USER_KEYS) {
      const expected = test?.expectedByUser[TEST_USERS[user]] as ExpectedResult | undefined;
      if (expected?.outcome === "answer_withheld") cases.push({ question: question.question, questionId: question.questionId, user });
    }
  }
  return cases;
}

describe("T-WITH-01 a source that fails the hub's check", () => {
  it("a record the asker may not open gives answer_withheld, an entry denied with the asking assistant, and one permission alert", async () => {
    const hidden = recordUrl("interaction", seededInteractionId("network", "general"));
    const question = `Synthetic withheld question ${randomUUID()}?`;
    hub.assistant.mock.plantAnswer(hub.assistant.runId, { question, text: "Synthetic planted answer text.", citationUrls: [hidden] });
    const requestId = randomUUID();
    const reply = await hub.ask("retailEngagerGeneral", question, { requestId });
    expect(reply.status).toBe(200);
    expect(reply.json()).toEqual({ outcome: "answer_withheld", requestId, message: "This answer could not be shown. Try asking your question another way." });
    const entries = hub.aiQueryRows().filter((row) => row.srih_requestid === requestId);
    expect(entries.map((row) => row.srih_detail)).toEqual([`aiOutcome=denied;askingAssistant=${CLIENTS.approvedA}`]);
    const events = (await hub.aiQueryEvents()).filter((event) => event.record.id === requestId);
    expect(events).toHaveLength(1);
    expect(events[0].detail).toContain("permissionTest=failed");
    expect(events[0].detail).toContain("door=assistant-interface");
    expect(permissionAlertsFor(events)).toBe(1);
  });

  it("the same answer to a user who may open the record is delivered, with no alert", async () => {
    const hidden = recordUrl("interaction", seededInteractionId("network", "general"));
    const question = `Synthetic granted question ${randomUUID()}?`;
    hub.assistant.mock.plantAnswer(hub.assistant.runId, { question, text: "Synthetic planted answer text.", citationUrls: [hidden] });
    const requestId = randomUUID();
    const reply = await hub.ask("executiveBothScopes", question, { requestId });
    // An interaction is a personal-data source, so the reply class holds it back: the entry is `ask_in_hub`, not a denial.
    expect(reply.json().outcome).toBe("ask_in_hub");
    const events = (await hub.aiQueryEvents()).filter((event) => event.record.id === requestId);
    expect(permissionAlertsFor(events)).toBe(0);
  });

  it("withheld plus a source of a held-back class is still answer_withheld (F-019's check runs first)", async () => {
    const hiddenForU3 = recordUrl("interaction", seededInteractionId("network", "general"));
    const question = `Synthetic withheld and held-back question ${randomUUID()}?`;
    hub.assistant.mock.plantAnswer(hub.assistant.runId, { question, text: "Synthetic planted answer text.", citationUrls: [hiddenForU3, hiddenForU3] });
    const reply = await hub.ask("retailEngagerGeneral", question);
    expect(reply.json().outcome).toBe("answer_withheld");
  });

  it("every question the key says is withheld is answer_withheld through the interface, with the entry and flag its cause gives", async () => {
    const cases = keyedWithheldCases();
    requireCases(cases.length, "T-WITH-01");
    for (const { question, questionId, user } of cases) {
      const eventsBefore = (await hub.aiQueryEvents()).length;
      const rowsBefore = hub.aiQueryRows().length;
      const reply = await hub.ask(user, question);
      const label = `${questionId} as ${user}`;
      expect(reply.status, label).toBe(200);
      expect(reply.json().outcome, label).toBe("answer_withheld");
      expect(Object.keys(reply.json()).sort(), label).toEqual(["message", "outcome", "requestId"]);
      const entries = hub.aiQueryRows().slice(rowsBefore);
      expect(entries, label).toHaveLength(1);
      const detail = String(entries[0].srih_detail);
      expect(detail, label).toMatch(/^aiOutcome=(denied|withheld_unapproved_source);askingAssistant=/);
      expect(detail, label).toContain(`askingAssistant=${CLIENTS.approvedA}`);
      const events = (await hub.aiQueryEvents()).slice(eventsBefore);
      expect(events, label).toHaveLength(1);
      // The permission flag is for a denied source only; an unapproved source (a draft, a web page) raises no alert.
      expect(events[0].detail.includes("permissionTest=failed"), label).toBe(detail.includes("aiOutcome=denied"));
    }
  });
});
