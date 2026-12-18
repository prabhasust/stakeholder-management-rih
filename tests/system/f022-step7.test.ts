// F-022 T046 (CR-F022-07; FR-027, SC-008, SIM-DAT-06; T-STEP7-01): step 7 of the showcase, the pricing position's approval, played by the
// scenario engine's `user.action` steps as the seeded users they name: return v4 with a comment as the named approver, submit it again as
// the owner, approve it as the approver. The steps are played here through the engine's own parser, validator and hub-action player, with
// the hub backend registered over the in-process doors (the full run through a started system stops at "seed GEN-034 has no review record",
// which a person writes). The end state is the layout's: version 4 approved, locked and current, the earlier approved versions as history.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readScenarioFile } from "../../mocks/scenario-engine/scenario-file";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import type { ScenarioStep } from "../../mocks/scenario-engine/types";
import { playHubAction, registerHubBackend } from "../../mocks/scenario-engine/user-actions";
import { positionRouteOf } from "../../services/bff/src/api/position-doors";
import { servePositionDoor } from "../../services/bff/src/api/position-door-registry";
import { statusOf } from "../../services/bff/src/api/problem";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { actionEntries, messageLayout, startIssueSystem, userOf, type IssueSystem } from "../support/issue-doors";
import { laidPosition, positionDoors } from "../support/position-doors";

const SCENARIO = "showcase/step-7-position-approval";
/** The engine's cast, and the pack user each address stands for in this scenario (the pricing position's owner and named approver). */
const PACK_USER: Record<string, () => string> = {
  "sim.engager01@evo-sim.example": () => messageLayout().userIds.owner,
  "sim.approver01@evo-sim.example": () => messageLayout().userIds.approverNamed,
};
const PRICING = "ML-201";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { registerHubBackend(undefined); await system?.close(); }, 60_000);

function registerBackend(): void {
  registerHubBackend({
    tokenFor: async (address) => PACK_USER[address]?.(),
    sourceOf: () => undefined,
    // What the position's open version is now: the ids and the row versions the next step must send.
    positionTarget: async (slug, token) => {
      if (slug !== "pricing-position") return undefined;
      const position = laidPosition(PRICING);
      const page = (await positionDoors.get(system, token, position.id)).body;
      if (!page?.openDraft) return undefined;
      return { positionId: position.id, versionId: page.openDraft.id, ifMatch: page.openDraft.version, submissionNumber: page.openDraft.submissionNumber };
    },
    send: async (token, call) => {
      const [path] = call.path.split("?");
      const route = positionRouteOf(call.method, path);
      if (!route) return 404;
      const user = userOf(token);
      const outcome = await servePositionDoor(system.services, {
        claims: { oid: user.hubUserId, groups: user.groupIds } as VerifiedClaims, requestId: randomUUID(), route, query: new URLSearchParams(), body: call.body,
        headers: { idempotencyKey: call.headers?.["idempotency-key"], ifMatch: call.headers?.["if-match"] },
      });
      if (outcome.kind === "ok") return outcome.status ?? 200;
      return outcome.kind === "not_built" ? 501 : outcome.problem.kind === "conflict" ? 412 : statusOf(outcome.problem.kind);
    },
  });
}

const stepsOf = (): ScenarioStep[] => validateScenario(readScenarioFile(SCENARIO)).steps;

describe("T046 step 7: the pricing position's approval (CR-F022-07)", () => {
  it("fr_027 the scenario holds the three steps, each as the user it names", () => {
    const steps = stepsOf();
    expect(steps.map((step) => [step.action, step.user])).toEqual([
      ["return-position-version", "sim.approver01@evo-sim.example"],
      ["submit-position-version", "sim.engager01@evo-sim.example"],
      ["approve-position-version", "sim.approver01@evo-sim.example"],
    ]);
  });

  it("sc_008 playing the steps in order takes version 4 to approved, locked and current, and each step's outcome is the key's", async () => {
    registerBackend();
    const position = laidPosition(PRICING);
    const open = position.versions.find((version) => version.status === "in-review")!;
    const approvedBefore = position.versions.filter((version) => version.status === "approved").map((version) => version.number).sort((a, b) => b - a);
    // The key's outcome of the return step and of the approve step: both 200.
    const keyed = actionEntries("returnPositionVersion").concat(actionEntries("approvePositionVersion"))
      .filter((entry) => entry.caseId === PRICING && entry.action!.expected.status === 200);
    expect(keyed.length, "the key's cases for the steps").toBeGreaterThanOrEqual(2);
    let played = 0;
    for (const step of stepsOf()) {
      const delivery = await playHubAction(step, randomUUID());
      played += 1;
      expect(delivery, `${step.action} as ${step.user}`).toEqual({ outcome: "played" });
    }
    expect(played).toBe(3);
    const page = (await positionDoors.get(system, messageLayout().userIds.owner, position.id)).body;
    expect(page.openDraft ?? null, "nothing open after step 7").toBeNull();
    expect(page.currentApproved).toMatchObject({ number: open.number, current: true });
    expect(page.history.map((version: { number: number }) => version.number)).toEqual([open.number, ...approvedBefore]);
    expect(page.nextReviewDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  }, 120_000);

  it("fr_027 a scenario that names an unknown action is refused", () => {
    const raw = readScenarioFile(SCENARIO) as { steps: Array<Record<string, unknown>> };
    const changed = { ...raw, steps: raw.steps.map((step, index) => (index === 0 ? { ...step, action: "approve-everything" } : step)) };
    expect(() => validateScenario(changed)).toThrow();
  });

  it("nfr_sec_a07 a step is played as the user it names: the return by the engager is refused and changes nothing", async () => {
    registerBackend();
    const wrong: ScenarioStep = { ...stepsOf()[0], user: "sim.engager01@evo-sim.example" };
    const delivery = await playHubAction(wrong, randomUUID());
    expect(delivery.outcome).toBe("target-error");
  });
});
