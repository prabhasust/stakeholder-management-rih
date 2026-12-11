// T014 (TS-04; FR-001, FR-004, FR-022; CR-F015-01 part A): `getTimeline` with `lens` on the person timeline (LS-02) and the
// organisation timeline (LS-04), through the started system.
// - Which interactions a user sees for each role choice equals the answer key (RL-TWO-ROLES-MEETING, RL-THREE-ROLES,
//   RL-SCOPE-SPREAD). The key's order is newest first and the timeline puts upcoming first, so the two are compared as sets.
// - The timeline's own role filter and the lens both apply; leaving the filters out leaves the lens.
// - An entry kind that does not support the lens adds entries under "All contexts" and none with a role chosen.
// - A cursor made with one lens is refused with another (400, `cursor`); a role of the wrong side is 400 naming the field.
// ASSUMPTION: LS-08 (the proving timeline page) has no door of its own: it shows the same `getTimeline` reply for a fixed
// person, so its rule is the one these two surfaces test. The key's LS-08 lists (all interactions, no subject) are not read.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { countEntryRun, entriesFor, expectEntriesRun, resetEntryCount } from "../helpers/role-lens-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, timelinePages, type TimelineEntryReply } from "../support/interaction-doors";
import { hubIdOfItem, lensOfChoice, organisationOfPersonItem, type KeyChoice } from "../support/role-lens-ids";
import { userOfProfile } from "../support/role-lens-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const CASES = ["RL-TWO-ROLES-MEETING", "RL-THREE-ROLES", "RL-SCOPE-SPREAD"];

interface Subject { recordType: "person" | "organisation"; recordId: string }

/** Every page of one timeline with a lens, following the cursor (pages of 100). */
async function lensPages(user: string, subject: Subject, lens: KeyChoice, filters?: Record<string, string>): Promise<TimelineEntryReply[]> {
  const token = await system.tokenFor(user);
  const pages: TimelineEntryReply[] = [];
  let cursor: string | undefined;
  do {
    const reply = await interactionDoors.getTimeline(system, token, { ...subject, pageSize: 100, lens, ...(filters === undefined ? {} : { filters }), ...(cursor === undefined ? {} : { cursor }) });
    if (reply.status !== 200) throw new Error(`getTimeline answered ${reply.status}: ${reply.text}`);
    pages.push(...(reply.body.entries as TimelineEntryReply[]));
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined);
  return pages;
}

const interactionIds = (entries: readonly TimelineEntryReply[]) => entries.filter((entry) => entry.kind === "interaction").map((entry) => entry.id).sort();

describe("TS-04 a lens on the timelines gives the key's interactions (FR-001, FR-004)", () => {
  it("fr_004 each user, subject and role choice of the key lists exactly the key's interactions", async () => {
    resetEntryCount();
    let compared = 0;
    for (const entry of entriesFor(CASES)) {
      countEntryRun();
      const user = userOfProfile(entry.user);
      for (const surface of (entry.surfaces ?? []).filter((one) => one.surface === "LS-02" || one.surface === "LS-04")) {
        const personItem = surface.subject!;
        const subject: Subject = surface.surface === "LS-02"
          ? { recordType: "person", recordId: hubIdOfItem(personItem) }
          : { recordType: "organisation", recordId: organisationOfPersonItem(personItem) };
        const shown = interactionIds(await lensPages(user, subject, lensOfChoice(surface.choice)));
        const expected = surface.listed.map(hubIdOfItem).sort();
        expect(shown, `${entry.caseKey} ${entry.user} ${surface.surface} ${personItem} ${JSON.stringify(surface.choice)}`).toEqual(expected);
        for (const hidden of surface.mustNotAppear) {
          expect(shown, `${entry.caseKey} ${surface.surface} must not show ${hidden}`).not.toContain(hubIdOfItem(hidden));
        }
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
    expectEntriesRun(CASES);
  }, 600_000);

  it("fr_004 'All contexts' (an empty lens) gives the same entries as no lens", async () => {
    const entry = entriesFor(["RL-TWO-ROLES-MEETING"])[0];
    const user = userOfProfile(entry.user);
    const subject: Subject = { recordType: "person", recordId: hubIdOfItem(entry.surfaces![0].subject!) };
    const without = (await timelinePages(system, await system.tokenFor(user), subject, 100)).flat();
    expect(interactionIds(await lensPages(user, subject, {}))).toEqual(interactionIds(without));
  });
});

describe("TS-04 the timeline's own role filter and the lens both apply (FR-004)", () => {
  it("fr_004 lens Owner with the filter Regulator keeps what both roles keep; leaving the filters out leaves the lens", async () => {
    const entry = entriesFor(["RL-TWO-ROLES-MEETING"])[0];
    const user = userOfProfile(entry.user);
    const personItem = entry.surfaces![0].subject!;
    const listedFor = (role: string) => entry.surfaces!.find((one) => one.surface === "LS-02" && one.subject === personItem && one.choice.externalRole === role)!.listed.map(hubIdOfItem);
    const owner = listedFor("Owner");
    const regulator = listedFor("Regulator");
    const both = owner.filter((id) => regulator.includes(id)).sort();
    const subject: Subject = { recordType: "person", recordId: hubIdOfItem(personItem) };
    const regulatorId = lensOfChoice({ externalRole: "Regulator" }).externalRole!;
    expect(interactionIds(await lensPages(user, subject, lensOfChoice({ externalRole: "Owner" }), { role: regulatorId })), "both apply").toEqual(both);
    // "Clear all filters" sends no filters: the lens stays.
    expect(interactionIds(await lensPages(user, subject, lensOfChoice({ externalRole: "Owner" }))), "lens only").toEqual([...owner].sort());
    expect(both.length, "the two roles together are fewer than Owner alone, so the filter changed something").toBeLessThan(owner.length);
  });
});

describe("TS-04 an entry kind that does not support the lens (FR-022)", () => {
  it("fr_022 the commitment kind adds entries under All contexts and none with a role chosen", async () => {
    const entry = entriesFor(["RL-TWO-ROLES-MEETING"])[0];
    const user = userOfProfile(entry.user);
    let withCommitments = 0;
    for (const personItem of new Set(entry.surfaces!.filter((one) => one.surface === "LS-02").map((one) => one.subject!))) {
      const subject: Subject = { recordType: "person", recordId: hubIdOfItem(personItem) };
      const all = await lensPages(user, subject, {});
      const chosen = await lensPages(user, subject, lensOfChoice({ externalRole: "Owner" }));
      if (all.some((one) => one.kind === "commitment")) withCommitments += 1;
      expect(chosen.filter((one) => one.kind !== "interaction"), `${personItem} no other kind with a role chosen`).toEqual([]);
    }
    expect(withCommitments, "at least one of the key's people has a commitment on the timeline under All contexts").toBeGreaterThan(0);
  });
});

describe("TS-04 the cursor is bound to the lens, and the lens input is checked (FR-001)", () => {
  it("fr_004 a cursor made with one lens is 400 with another lens or none", async () => {
    const entry = entriesFor(["RL-TWO-ROLES-MEETING"])[0];
    const token = await system.tokenFor(userOfProfile(entry.user));
    const subject: Subject = { recordType: "person", recordId: hubIdOfItem(entry.surfaces![0].subject!) };
    const lens = lensOfChoice({ externalRole: "Policy setter" });
    const first = await interactionDoors.getTimeline(system, token, { ...subject, pageSize: 1, lens });
    expect(first.status).toBe(200);
    const cursor = first.body.nextCursor as string;
    expect(cursor, "the first page of one has a next page").toBeTruthy();
    const other = await interactionDoors.getTimeline(system, token, { ...subject, pageSize: 1, lens: lensOfChoice({ externalRole: "Owner" }), cursor });
    expect(other.status).toBe(400);
    expect((other.body as { field?: string }).field).toBe("cursor");
    expect((await interactionDoors.getTimeline(system, token, { ...subject, pageSize: 1, cursor })).status).toBe(400);
    expect((await interactionDoors.getTimeline(system, token, { ...subject, pageSize: 1, lens, cursor })).status).toBe(200);
  });

  it("fr_001 a role of the wrong side, an id that is no role and an extra field are 400 naming the field", async () => {
    const entry = entriesFor(["RL-TWO-ROLES-MEETING"])[0];
    const token = await system.tokenFor(userOfProfile(entry.user));
    const subject: Subject = { recordType: "person", recordId: hubIdOfItem(entry.surfaces![0].subject!) };
    const ownerId = lensOfChoice({ externalRole: "Owner" }).externalRole!;
    const fieldOf = async (lens: unknown) => {
      const reply = await interactionDoors.getTimeline(system, token, { ...subject, lens });
      return { status: reply.status, field: (reply.body as { field?: string }).field };
    };
    expect(await fieldOf({ internalRole: ownerId })).toEqual({ status: 400, field: "lens.internalRole" });
    expect(await fieldOf({ externalRole: "7b1e0f0e-0000-4000-8000-000000000000" })).toEqual({ status: 400, field: "lens.externalRole" });
    expect(await fieldOf({ externalRole: ownerId, extra: 1 })).toEqual({ status: 400, field: "lens" });
    expect(await fieldOf("Owner")).toEqual({ status: 400, field: "lens" });
  });
});
