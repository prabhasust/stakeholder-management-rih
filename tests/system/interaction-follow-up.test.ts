// T030 (TS-18 follow-up part; FR-025, NFR-002, FS-INT-03, FS-ACC-01): `followUpPlaces` on an interaction's page.
// A place is listed only when a later feature has filled it (a registration the backend holds) and the user's own rights
// let them create that record where the interaction is. The right is F-006's `create` decision, asked here of the same
// access model the door uses, so no role is named in this test.
//
// Written first: it fails until T031 builds the backend's place registry and `followUpPlaces`.
import { existsSync, readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { decideAction } from "../../packages/access-model";
import { factsOf } from "../../services/bff/src/access/record-facts";
import { registerFollowUpPlace } from "../../services/bff/src/interactions/follow-up-places";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accessOfSeeded } from "../support/register-writes";
import { interactionWrites, storedInteraction } from "../support/interaction-writes";

const KEY_PATH = "data/synthetic/answer-key/interaction-answer-key.json";

/** A confirmed interaction of the key, seen by several seeded users: the first source case. */
function keyedInteraction(): string {
  if (!existsSync(KEY_PATH)) throw new Error(`${KEY_PATH} is missing: run npm run generate.`);
  const key = JSON.parse(readFileSync(KEY_PATH, "utf8")) as { sources: Array<{ interactionId: string }> };
  return key.sources[0].interactionId;
}

let system: StartedSystem;
const removers: Array<() => void> = [];
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { while (removers.length > 0) removers.pop()!(); });

/** What each seeded user's page of the interaction lists, or undefined when the user may not open it. */
async function placesSeenBy(interaction: string): Promise<Map<string, string[] | undefined>> {
  const seen = new Map<string, string[] | undefined>();
  for (const user of seededUsers()) {
    const reply = await interactionWrites.get(system, await system.tokenFor(user.hubUserId), interaction);
    seen.set(user.hubUserId, reply.status === 200 ? reply.body.interactionActions.followUpPlaces as string[] : undefined);
  }
  return seen;
}

describe("TS-18 follow-up places on the interaction's page", () => {
  it("fr_025 lists no place a feature has not filled: F-021 fills add-commitment only, so no user is offered add-issue or add-risk", async () => {
    const seen = await placesSeenBy(keyedInteraction());
    expect([...seen.values()].filter((places) => places !== undefined).length).toBeGreaterThan(0);
    // F-021 T031 fills "add-commitment" when the backend starts; the other two stay empty until F-022 and F-023 fill them.
    for (const [user, places] of seen) if (places !== undefined) expect(places.filter((place) => place !== "add-commitment"), user).toEqual([]);
  }, 120_000);

  it("fr_025 lists a filled place for exactly the users F-006 lets create that record there", async () => {
    const interaction = keyedInteraction();
    const stored = storedInteraction(system, interaction)!;
    removers.push(registerFollowUpPlace({ place: "add-commitment", table: "commitment" }));
    const seen = await placesSeenBy(interaction);

    const mayCreate = (user: string) => decideAction(
      accessOfSeeded(user), "create",
      factsOf("commitment", { scope: String(stored.scope), sensitivity: String(stored.sensitivity), responsiblePerson: user }),
    ).allowed;
    const openers = [...seen].filter(([, places]) => places !== undefined).map(([user]) => user);
    for (const user of openers) expect(seen.get(user), user).toEqual(mayCreate(user) ? ["add-commitment"] : []);
    // Both sides of the rule are exercised: someone sees the place and someone who can open the page does not.
    expect(openers.some(mayCreate), "a user who may create sees the place").toBe(true);
    expect(openers.some((user) => !mayCreate(user)), "a user who may not create does not").toBe(true);
  }, 120_000);

  it("fr_025 lists each filled place under its own name, in the order add-commitment, add-issue, add-risk", async () => {
    const interaction = keyedInteraction();
    const stored = storedInteraction(system, interaction)!;
    for (const [place, table] of [["add-risk", "risk"], ["add-commitment", "commitment"], ["add-issue", "issue"]] as const) {
      removers.push(registerFollowUpPlace({ place, table }));
    }
    const seen = await placesSeenBy(interaction);
    const mayCreateAll = (user: string) => (["commitment", "issue", "risk"] as const).every((table) => decideAction(
      accessOfSeeded(user), "create", factsOf(table, { scope: String(stored.scope), sensitivity: String(stored.sensitivity), responsiblePerson: user }),
    ).allowed);
    const someone = [...seen].find(([user, places]) => places !== undefined && mayCreateAll(user));
    expect(someone, "a user may create all three").toBeDefined();
    expect(someone![1]).toEqual(["add-commitment", "add-issue", "add-risk"]);
  }, 120_000);

  it("fr_025 takes a place away again when its registration is removed", async () => {
    const remove = registerFollowUpPlace({ place: "add-commitment", table: "commitment" });
    remove();
    const seen = await placesSeenBy(keyedInteraction());
    for (const [user, places] of seen) if (places !== undefined) expect(places, user).toEqual([]);
  }, 120_000);
});
