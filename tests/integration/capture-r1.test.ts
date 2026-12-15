// G2 binding condition R1 (TS-14; FR-006, FR-007, FR-041, DEC-F018-01): an "on" made under one access is never used
// under another, even after the access comes back. Each path ends with a run that answers off, with no calendar read.
//
// A change of access is shown the way the hub sees it: the user's next token carries another seeded user's groups, and
// the records mock is told the same. Path B has one session tick while the scope is lost: a change the hub is never
// asked during is the recorded limit R-08 (data-model §3).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SeededUser } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { calendarRequests } from "../support/capture-calls";
import { ENGAGER01, liveRows, matchingAs, optInRows, seededUser } from "../support/capture-matching";
import { engagerOf } from "../support/capture-reader";
import { decidedUnderAccessOf } from "../../services/bff/src/capture/calendar-matching";

/** The pack's user with two team scopes (EVO-009). */
const TWO_SCOPES = "0e5a1000-0000-5000-8000-01f3f46eb9ad";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
// The calendar mock's log is not reset between tests, so each path counts from where it began.
let readsBefore = 0;
beforeEach(() => {
  system.records.reset();
  readsBefore = calendarRequests(system).length;
});

/** One user whose access a test changes; every call is made with the access they hold at that moment. */
function userOnTheMove(userId: string) {
  const matching = matchingAs(system, userId);
  let groupIds = seededUser(userId).groupIds;
  return {
    holds(access: SeededUser) {
      groupIds = access.groupIds;
      system.records.changeUserAccess(userId, { scopes: access.scopes, clearance: access.clearance });
    },
    set: (state: "on" | "off") => matching.set(state, { groupIds }),
    run: () => matching.run({ groupIds }),
    decision: () => matching.decision({ groupIds }),
  };
}

async function expectOffWithNoRead(user: ReturnType<typeof userOnTheMove>, userId: string) {
  expect(await user.run()).toMatchObject({ kind: "ran", state: "off", offered: 0 });
  expect(calendarRequests(system)).toHaveLength(readsBefore);
  expect(liveRows(optInRows(system, userId))).toHaveLength(1);
  await user.set("on");
  expect(await user.decision()).toMatchObject({ status: "success", value: { state: "on" } });
}

describe("TS-14 an old opt-in never comes back (G2 R1)", () => {
  it("r1 path A: a scope is lost, the user opts out, and regains it", async () => {
    const user = userOnTheMove(TWO_SCOPES);
    await user.set("on");
    user.holds(engagerOf("network", "sensitive"));
    await user.set("off");
    user.holds(seededUser(TWO_SCOPES));
    await expectOffWithNoRead(user, TWO_SCOPES);
  });

  it("r1 path B: a scope is lost, the user does nothing but a tick runs, and regains it", async () => {
    const user = userOnTheMove(TWO_SCOPES);
    await user.set("on");
    user.holds(engagerOf("network", "sensitive"));
    expect(await user.run()).toMatchObject({ state: "off" });
    expect(liveRows(optInRows(system, TWO_SCOPES))[0]).toMatchObject({ srih_decision: "off", srih_recordedby: "access_changed" });
    user.holds(seededUser(TWO_SCOPES));
    await expectOffWithNoRead(user, TWO_SCOPES);
  });

  it("r1 path P1: a scope is gained, the user opts out there, and loses it", async () => {
    const user = userOnTheMove(ENGAGER01);
    user.holds(seededUser(TWO_SCOPES));
    await user.set("off");
    user.holds(seededUser(ENGAGER01));
    await expectOffWithNoRead(user, ENGAGER01);
  });

  it("r1 path P2: a move to another team, a request there, and the move back", async () => {
    const user = userOnTheMove(ENGAGER01);
    user.holds(engagerOf("retail-facing", "sensitive"));
    expect(await user.run()).toMatchObject({ state: "off" });
    expect(liveRows(optInRows(system, ENGAGER01))[0]).toMatchObject({ srih_decision: "off", srih_recordedby: "access_changed" });
    user.holds(seededUser(ENGAGER01));
    await expectOffWithNoRead(user, ENGAGER01);
  });

  it("r1 path P3: the clearance is raised, a request is made, and it is lowered again", async () => {
    const user = userOnTheMove(ENGAGER01);
    user.holds(engagerOf("network", "restricted"));
    expect(await user.run()).toMatchObject({ state: "off" });
    user.holds(seededUser(ENGAGER01));
    await expectOffWithNoRead(user, ENGAGER01);
  });

  it("r1 the same access held in another order gives the same stored text", () => {
    const clearance = { network: "restricted", "retail-facing": "sensitive" } as const;
    const one = decidedUnderAccessOf({ scopes: ["retail-facing", "network"], clearance } as never);
    expect(one).toBe("network:restricted,retail-facing:sensitive");
    expect(decidedUnderAccessOf({ scopes: ["network", "retail-facing"], clearance } as never)).toBe(one);
  });
});
