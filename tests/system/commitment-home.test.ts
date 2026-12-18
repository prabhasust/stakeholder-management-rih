// F-021 T075 (TS-29; FR-031, F-051 FR-040, F-051 FR-041): what Home shows about the user's own commitments, through the started
// system (the e2e half is tests/e2e/commitment-home.spec.ts, written with the screens).
// - `dueThisWeek` counts the user's own open commitments, due in the Monday-to-Sunday week that holds today in Canberra time,
//   overdue ones of that week included; `dueSoon` is at most five rows, overdue first, then due soon, each by due date;
//   `dueSoonTotal` is their number.
// - A user with no view right on commitments gets `mayOpenList: false` and zeros, not a refusal.
// - The tile shows only for the roles that may open the list: the key's `tileShown`.
// - A commitment the user may not open changes no number. The door is a read, as the user.
// The key's own week is the week that holds T, a Tuesday; the run day is not, so the week is worked out here from the user's own
// list (already proved against the key by TS-19), and the week boundaries themselves by tests/unit/commitment-due-state.test.ts.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentContractErrors, commitmentDoors, commitmentKey } from "../support/commitment-doors";
import { listEverything, type ListedRow } from "../support/commitment-lists";
import { users } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

interface Summary { mayOpenList: boolean; dueThisWeek: number; dueSoon: ListedRow[]; dueSoonTotal: number }
const DAY = 24 * 60 * 60 * 1000;

/** The Monday and Sunday around today, as calendar dates, worked out here with plain date arithmetic. */
function thisWeek(): { monday: string; sunday: string } {
  const today = new Date(`${new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Sydney" })}T00:00:00Z`);
  const sinceMonday = (today.getUTCDay() + 6) % 7;
  const day = (offset: number) => new Date(today.getTime() + offset * DAY).toISOString().slice(0, 10);
  return { monday: day(-sinceMonday), sunday: day(6 - sinceMonday) };
}

async function summaryOf(user: string) {
  const reply = await commitmentDoors.summary(system, await system.tokenFor(user));
  expect(reply.status, reply.text).toBe(200);
  expect(commitmentContractErrors("MyCommitmentsSummary", reply.body)).toEqual([]);
  return reply.body as unknown as Summary;
}

/** What the summary must be, from the user's own open commitments as the list gives them. */
async function expectedFor(user: string) {
  const token = await system.tokenFor(user);
  const own = (await listEverything(system, token, { owner: user })).rows;
  const { monday, sunday } = thisWeek();
  const pinned = own.filter((row) => row.pinnedGroup !== null);
  return {
    dueThisWeek: own.filter((row) => row.dueDate >= monday && row.dueDate <= sunday).length,
    card: pinned.slice(0, 5).map((row) => row.id),
    dueSoonTotal: pinned.length,
  };
}

describe("T075 Home's commitments (FR-031)", () => {
  it("fr_031 the summary has the contract's shape, and no store call's number is shown that the list does not hold", async () => {
    const lead = await summaryOf(users().lead);
    expect(lead.mayOpenList).toBe(true);
    expect(lead.dueSoon.length).toBeLessThanOrEqual(5);
  });

  it("fr_031 for each user the key gives a home, the week count, the card rows and the total equal the user's own list", async () => {
    const homes = commitmentKey().entries.filter((entry) => entry.home !== undefined);
    // The key's home is the S&E lead's; the owners of the other cases are asked too, against their own lists.
    const askers = [...new Set([...homes.map((entry) => entry.seededUser), users().engagerOwner, users().relOwner, users().retailOwner])];
    expect(homes.length).toBeGreaterThan(0);
    for (const user of askers) {
      const wanted = await expectedFor(user);
      const got = await summaryOf(user);
      expect(got.dueThisWeek, `${user} week`).toBe(wanted.dueThisWeek);
      expect(got.dueSoon.map((row) => row.id), `${user} card`).toEqual(wanted.card);
      expect(got.dueSoonTotal, `${user} total`).toBe(wanted.dueSoonTotal);
    }
  }, 120_000);

  it("fr_031 the card puts overdue first, then due soon, each by due date, and holds no closed or removed commitment", async () => {
    const { dueSoon } = await summaryOf(users().lead);
    const groups = dueSoon.map((row) => row.pinnedGroup);
    expect(groups).toEqual([...groups].sort((first, second) => (first === "overdue" ? 0 : 1) - (second === "overdue" ? 0 : 1)));
    for (const group of ["overdue", "due-soon"]) {
      const dates = dueSoon.filter((row) => row.pinnedGroup === group).map((row) => row.dueDate);
      expect(dates, group).toEqual([...dates].sort());
    }
    expect(dueSoon.every((row) => row.status === "open" || row.status === "in-progress")).toBe(true);
    expect(dueSoon.every((row) => row.owner.id === users().lead)).toBe(true);
  });

  it("fr_031 the tile and the list are offered only to the roles that may open the list (the key's tileShown)", async () => {
    const homes = commitmentKey().entries.filter((entry) => entry.home !== undefined);
    for (const entry of homes) expect((await summaryOf(entry.seededUser)).mayOpenList, entry.seededUser).toBe(entry.home!.tileShown);
  }, 120_000);

  it("fr_031 a user with no role that views commitments gets mayOpenList false and zeros, not a refusal", async () => {
    const reply = await commitmentDoors.summary(system, await system.tokenFor(users().admin));
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body).toEqual({ mayOpenList: false, dueThisWeek: 0, dueSoon: [], dueSoonTotal: 0 });
  });

  it("fr_031 a commitment the user may not open changes no number", async () => {
    // The Network-only owner owns commitments too; the summary holds none of a scope or level the user is not cleared for.
    const user = users().engagerOwner;
    const got = await summaryOf(user);
    const wanted = await expectedFor(user);
    expect(got.dueSoonTotal).toBe(wanted.dueSoonTotal);
    const visible = new Set((await listEverything(system, await system.tokenFor(user), { status: "all" })).rows.map((row) => row.id));
    for (const row of got.dueSoon) expect(visible.has(row.id)).toBe(true);
  });
});
