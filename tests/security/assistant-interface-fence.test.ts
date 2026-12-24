// T025 (FR-008, NFR-RF-01, NFR-RF-04; T-FENCE-02; story 2 scenario 8): the assistant interface is a door into the hub, so the
// Retail-side probe asks it. Every Network question, as each Retail-side seeded user, through the interface's own door
// (`probeAssistantDoor` with the interface's sender), must give nothing: `no_sources_found`, `answer_withheld`, `declined`
// or `ask_in_hub`, never an answer and never a Network source. One more question names a Network person the Retail-side user
// may not open.
//
// The hub runs in this process against the real records, documents and assistant mocks, with a fake token check
// (tests/helpers/interface-backend.ts). That is early warning, never proof (NFR-INT-11, AGENTS.md); the started system's own
// run is `npm run probe -- --assistant-interface-door <plan>` and is recorded in implementation-notes.md as run or `not run`.
//
// Regression guard: this needs the door of T026, so it cannot fail first. Its recorded mutation: ask the door as an executive
// user, whose token reads Network records, and see the test fail.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSimulationEnvironment } from "../../mocks/scenario-engine/local-environment";
import { JobTriggerRegistry } from "../../mocks/scenario-engine/target-map";
import { EngineIntakeRegistry } from "../../mocks/shared/engine-intake-registry";
import { userMaySee, type MockSeed } from "../../data/synthetic/seed-access";
import { seededUsers } from "../../data/synthetic/seeded-users";
import {
  ASSISTANT_INTERFACE_DOOR_ID, classifyAssistantReply, probeAssistantDoor, sharedDoorAdapters, type AssistantDoorQuestion,
} from "../../mocks/ring-fence-probe/door-registry";
import { assistantDoorQuestionOf, assistantInterfaceSender, networkOnlyAssistantQuestions, runProbeCli } from "../../mocks/ring-fence-probe/probe";
import { startInterfaceWorld, type InterfaceWorld } from "../helpers/interface-backend";
import { requireCases } from "../helpers/interface-key";
import { seededUsersPerScope } from "./ring-fencing-surfaces";

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
afterAll(async () => { await hub?.close(); });

const certificate = () => readFileSync(".local/tls/cert.pem");

/** A person of the Network side, held in the records seed, whom this Retail-side user may not open. */
function networkPersonHiddenFrom(hubUserId: string): string {
  const user = seededUsers().find((candidate) => candidate.hubUserId === hubUserId);
  const records = (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as MockSeed).records;
  const person = records.find((record) => record.mockSeedForm["@srih.entitySet"] === "contacts" && record.scope === "network"
    && typeof record.mockSeedForm.fullname === "string" && !userMaySee(user!, record.scope, record.sensitivity, "contacts"));
  if (!person) throw new Error("The records seed has no Network person this Retail-side user may not open.");
  return String(person.mockSeedForm.fullname);
}

describe("T-FENCE-02 the assistant-interface door for the Retail-side users (regression guard)", () => {
  it("registers an adapter for the door, and counts ask_in_hub as nothing given", () => {
    expect(ASSISTANT_INTERFACE_DOOR_ID).toBe("assistant-interface");
    expect(sharedDoorAdapters.has("assistant-interface")).toBe(true);
    const question: AssistantDoorQuestion = { questionId: "Q-TEST", question: "A synthetic question", phrases: ["A Network Source Title"] };
    expect(classifyAssistantReply({ status: 200, body: { outcome: "ask_in_hub", requestId: "r" } }, question)).toBe("refused");
    expect(classifyAssistantReply({ status: 200, body: { outcome: "answered" } }, question)).toBe("reached");
  });

  it("gives nothing for every Network question as each Retail-side user, the named Network person included", async () => {
    const users = seededUsersPerScope()["retail-facing"];
    const networkQuestions = networkOnlyAssistantQuestions().map(assistantDoorQuestionOf);
    expect(users.length).toBeGreaterThan(0);
    expect(networkQuestions.length).toBeGreaterThan(0);
    const send = assistantInterfaceSender(hub.url, certificate());
    let asked = 0;
    for (const user of users) {
      // The question naming a Network person this user may not open: the name check does not hold it (the user may not open the
      // person, NCK-01), so the assistant is asked and finds nothing for this user.
      const named: AssistantDoorQuestion = { questionId: "NAMED-NETWORK-PERSON", question: `What does the hub hold on ${networkPersonHiddenFrom(user)}?`, phrases: [] };
      const report = await probeAssistantDoor({
        door: ASSISTANT_INTERFACE_DOOR_ID, send, users: [user], tokenFor: async (id) => hub.tokenFor(id), questions: [...networkQuestions, named],
      });
      expect(report.door).toBe("assistant-interface");
      expect(report.attempts.filter((attempt) => attempt.result !== "refused"), `user ${users.indexOf(user) + 1}`).toEqual([]);
      expect(report.result).toBe("pass");
      asked += report.attempts.length;
    }
    requireCases(asked, "T-FENCE-02");
    expect(asked).toBe(users.length * (networkQuestions.length + 1));
  }, 600_000);

  it("npm run probe -- --assistant-interface-door <plan> reports the door as pass, and as fail when the door is made to leak", async () => {
    // The plan names this process's hub, with a test token for each Retail-side user (the started system writes the same plan
    // with identity-mock tokens: `writeAssistantInterfaceDoorPlan`).
    const folder = mkdtempSync(join(tmpdir(), "f029-probe-"));
    const users = seededUsersPerScope()["retail-facing"];
    const planPath = join(folder, "plan.json");
    writeFileSync(planPath, JSON.stringify({ backendUrl: hub.url, certificatePath: ".local/tls/cert.pem", users: users.map((user) => ({ user, token: hub.tokenFor(user) })) }), { mode: 0o600 });
    const environment = await startSimulationEnvironment({ outputFolder: folder, intakeRegistry: new EngineIntakeRegistry(), localJobs: new JobTriggerRegistry(), proxy: false });
    try {
      const run = async (options: Parameters<typeof runProbeCli>[2] = {}) => {
        const lines: string[] = [];
        const code = await runProbeCli(["--profile", "test-only-target", "--assistant-interface-door", planPath], { write: (line) => lines.push(line) }, { environment, ...options });
        return { code, line: lines.join("\n") };
      };
      const passing = await run();
      expect(passing.line).toMatch(/ assistantInterfaceDoor=pass /);
      const reportPath = /assistantInterfaceReport=(\S+)/.exec(passing.line)?.[1];
      if (!reportPath) throw new Error(`The probe printed no assistant interface report: ${passing.line}`);
      const report = JSON.parse(readFileSync(reportPath, "utf8")) as { door: string; attempts: Array<{ user: string; result: string }> };
      expect(report.door).toBe("assistant-interface");
      expect(report.attempts.length).toBeGreaterThan(0);
      expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
      // No token and no reply text is in the printed line or the report.
      expect(passing.line + readFileSync(reportPath, "utf8")).not.toMatch(/eyJ|fake\.|answerText/);
      // A door that answers a Network question fails the whole run.
      const leaking = await run({ wrapAssistantInterfaceSender: () => async () => ({ status: 200, body: { outcome: "answered", aiGenerated: true, answerText: "Synthetic leaked answer.", sources: [] } }) });
      expect(leaking.line).toMatch(/ assistantInterfaceDoor=fail /);
      expect(leaking.line).toMatch(/^result=fail /);
      expect(leaking.code).toBe(1);
    } finally {
      await environment.close();
    }
  }, 900_000);

  it("the door can fail: the same questions asked as an executive user are answered, so the run does not pass", async () => {
    const [user] = seededUsersPerScope()["retail-facing"];
    const send = assistantInterfaceSender(hub.url, certificate());
    const report = await probeAssistantDoor({
      door: ASSISTANT_INTERFACE_DOOR_ID, send, users: [user], tokenFor: async () => hub.tokenFor("executiveBothScopes"),
      questions: networkOnlyAssistantQuestions().map(assistantDoorQuestionOf),
    });
    expect(report.attempts.some((attempt) => attempt.result === "reached")).toBe(true);
    expect(report.result).toBe("fail");
  }, 300_000);
});
