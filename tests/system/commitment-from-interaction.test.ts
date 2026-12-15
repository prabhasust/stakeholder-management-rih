// F-021 T029 (TS-07; FR-003, FS-INT-03): "Add commitment" on an interaction's page. The backend lists the place `add-commitment`
// for a user whose own F-006 `create` right lets them make a commitment where the interaction is, and for no one else (an
// Executive may not create commitments). Nothing is registered by this test: F-021 fills the place itself (T031).
// The web half (the form opens with the source set and each person linked with the role they held) is in
// tests/e2e/commitment-from-interaction.spec.ts.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { decideAction } from "../../packages/access-model";
import { factsOf } from "../../services/bff/src/access/record-facts";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionWrites, storedInteraction } from "../support/interaction-writes";
import { sweepProfilePath } from "../support/register-doors";
import { accessOfSeeded } from "../support/register-writes";
import { commitmentLayout } from "../support/commitment-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** An interaction that commitments of the pack name as their source, so several seeded users can open it. */
function aSourceInteraction(): string {
  const source = commitmentLayout().commitments.find((laid) => typeof laid.sourceInteractionId === "string");
  if (source === undefined) throw new Error("No commitment of the pack names a source interaction.");
  return source.sourceInteractionId as string;
}

describe("T029 the interaction page offers Add commitment (FR-003)", () => {
  it("fr_003 add-commitment is listed for exactly the users F-006 lets create a commitment there, and an Executive is not one", async () => {
    const interaction = aSourceInteraction();
    const stored = storedInteraction(system, interaction)!;
    const mayCreate = (user: string) => decideAction(
      accessOfSeeded(user), "create",
      factsOf("commitment", { scope: String(stored.scope), sensitivity: String(stored.sensitivity), responsiblePerson: user }),
    ).allowed;

    const openers: string[] = [];
    for (const user of seededUsers()) {
      const reply = await interactionWrites.get(system, await system.tokenFor(user.hubUserId), interaction);
      if (reply.status !== 200) continue;
      openers.push(user.hubUserId);
      const places = reply.body.interactionActions.followUpPlaces as string[];
      expect(places.includes("add-commitment"), `${user.hubUserId}: ${JSON.stringify(places)}`).toBe(mayCreate(user.hubUserId));
    }
    // Both sides of the rule are exercised, and the Executive of the plan is on the "no" side.
    expect(openers.some(mayCreate), "a user who may create sees the place").toBe(true);
    expect(openers.some((user) => !mayCreate(user)), "a user who may not create does not").toBe(true);
    const executive = commitmentLayout().userIds.execFull;
    if (openers.includes(executive)) expect(mayCreate(executive)).toBe(false);
  }, 120_000);
});
