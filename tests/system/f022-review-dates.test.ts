// F-022 T050 (FR-022, FR-023, FS-POS-07, FS-DQ-02, NFR-DAT-08, SC-007; T-REV-01, T-REV-02): a position that is not retired and whose next review
// date is before today in Canberra shows "Review overdue" on its card and page; the retired one and the future-dated one do not; its owner's
// "mine, review overdue" filter lists it; changing the next review date creates no version and unlocks none. Which positions are overdue is read
// from the answer key's cases of kind `review-overdue` and `position-page`, never from the code under test. Each test counts the cases it ran
// and fails on 0. The approval date plus the setting is checked at T041 (f022-decisions.test.ts).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actionEntries, keyEntries, messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";
import { allPages, laidPosition, planPositionIds, positionDoors } from "../support/position-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const inPlan = <T extends { id: string }>(items: T[]) => items.filter((item) => planPositionIds().has(item.id));
const laid = (id: string) => messageLayout().positions.find((position) => position.id === id)!;
const pagesOf = (user: string, query: Record<string, string | undefined>) =>
  allPages(() => positionDoors.list(system, user, { ...query, pageSize: "20" }), (cursor) => positionDoors.list(system, user, { ...query, pageSize: "20", cursor }));
const dayFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

describe("T050 which positions are overdue (FR-023, T-REV-01)", () => {
  it("fr_023 the pack holds an overdue position, a retired one with a past date and a future-dated one", () => {
    const positions = messageLayout().positions;
    expect(positions.some((position) => position.status !== "retired" && (position.nextReviewDaysFromT ?? 1) < 0), "an overdue position").toBe(true);
    expect(positions.some((position) => position.status === "retired" && (position.nextReviewDaysFromT ?? 1) < 0), "a retired position with a past date").toBe(true);
    expect(positions.some((position) => position.status !== "retired" && (position.nextReviewDaysFromT ?? -1) > 0), "a future-dated position").toBe(true);
  });

  it("fr_023 for every user the overdue filter lists the key's overdue positions, each card flagged, and no retired or future-dated one", async () => {
    const cases = keyEntries("review-overdue");
    for (const entry of cases) {
      const cards = inPlan((await pagesOf(entry.seededUser, { reviewOverdue: "true" })) as Array<{ id: string; reviewOverdue: boolean }>);
      expect(cards.map((card) => card.id).sort(), `overdue list of ${entry.seededUser}`).toEqual(entry.expectedIds);
      for (const card of cards) {
        expect(card.reviewOverdue, `card ${card.id}`).toBe(true);
        const position = laid(card.id);
        expect(position.status).not.toBe("retired");
        expect(position.nextReviewDaysFromT).toBeLessThan(0);
      }
    }
    expect(cases.length).toBeGreaterThan(5);
  }, 600_000);

  it("fr_023 the unfiltered list flags exactly the key's overdue positions, and a retired or future-dated card is not flagged", async () => {
    const cases = keyEntries("review-overdue");
    let seenUnflagged = 0;
    for (const entry of cases.slice(0, 8)) {
      const cards = inPlan((await pagesOf(entry.seededUser, {})) as Array<{ id: string; reviewOverdue: boolean }>);
      expect(cards.filter((card) => card.reviewOverdue).map((card) => card.id).sort()).toEqual(entry.expectedIds);
      seenUnflagged += cards.filter((card) => !card.reviewOverdue && (laid(card.id).status === "retired" || (laid(card.id).nextReviewDaysFromT ?? 0) > 0)).length;
    }
    expect(seenUnflagged, "retired or future-dated cards seen unflagged").toBeGreaterThan(0);
  }, 600_000);

  it("fr_023 a position's page says overdue exactly as the key's page case does", async () => {
    const pages = keyEntries("position-page").filter((entry) => (entry.expectedPage as { found: boolean }).found);
    let overdue = 0;
    for (const entry of pages) {
      const reply = await positionDoors.get(system, entry.seededUser, entry.recordId!);
      expect(reply.status).toBe(200);
      const expected = (entry.expectedPage as { reviewOverdue: boolean }).reviewOverdue;
      expect(reply.body.reviewOverdue, `${entry.caseId} as ${entry.seededUser}`).toBe(expected);
      if (expected) overdue += 1;
    }
    expect(pages.length).toBeGreaterThan(10);
    expect(overdue, "overdue pages the key lists").toBeGreaterThan(0);
  }, 600_000);

  it("fr_023 the owner's \"mine, review overdue\" filter lists the overdue positions they own", async () => {
    const owner = messageLayout().userIds.owner;
    const overdue = keyEntries("review-overdue").find((entry) => entry.seededUser === owner)!;
    const owned = (overdue.expectedIds ?? []).filter((id) => laid(id).ownerId === owner);
    expect(owned.length, "an overdue position the owner owns").toBeGreaterThan(0);
    const got = inPlan((await pagesOf(owner, { mine: "true", reviewOverdue: "true" })) as Array<{ id: string }>).map((card) => card.id).sort();
    expect(got).toEqual([...owned].sort());
    // Someone who owns none of them gets none by this filter.
    const other = keyEntries("review-overdue").find((entry) => entry.seededUser !== owner && !(entry.expectedIds ?? []).some((id) => laid(id).ownerId === entry.seededUser))!;
    expect(inPlan((await pagesOf(other.seededUser, { mine: "true", reviewOverdue: "true" })) as Array<{ id: string }>)).toEqual([]);
  }, 300_000);
});

describe("T050 changing the next review date (FR-022, FS-POS-07, T-REV-02)", () => {
  it("fr_022 a user who may update the position changes the date and no version is created, none unlocked, and the row version of the open one is unchanged", async () => {
    const cases = actionEntries("updatePosition").filter((entry) => entry.action!.expected.status === 200);
    expect(cases.length, "key cases of a review-date change that is accepted").toBeGreaterThan(0);
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      const before = (await positionDoors.get(system, entry.seededUser, target.id)).body;
      const date = dayFromNow(120);
      const reply = await positionDoors.update(system, entry.seededUser, target.id, before.version, { nextReviewDate: date });
      expect(reply.status, JSON.stringify(reply.body)).toBe(200);
      const after = reply.body;
      expect(after.nextReviewDate).toBe(date);
      expect(after.reviewOverdue).toBe(false);
      // No version was made or unlocked: the same approved versions, the same current one, the same open version at the same row version.
      expect(after.history.map((version: { id: string }) => version.id)).toEqual(before.history.map((version: { id: string }) => version.id));
      expect(after.currentApproved?.id).toBe(before.currentApproved?.id);
      expect(after.openDraft?.id).toBe(before.openDraft?.id);
      expect(after.openDraft?.version).toBe(before.openDraft?.version);
      expect(after.openDraft?.status).toBe(before.openDraft?.status);
    }
  }, 300_000);

  it("fr_022 an overdue position stops being overdue once its date is moved on, and shows as overdue again for a date in the past", async () => {
    const owner = messageLayout().userIds.owner;
    const overdue = keyEntries("review-overdue").find((entry) => entry.seededUser === owner)!;
    const id = (overdue.expectedIds ?? []).find((candidate) => laid(candidate).ownerId === owner && laid(candidate).status === "approved" && !laid(candidate).versions.some((version) => version.status === "draft" || version.status === "in-review"))!;
    expect(id, "an overdue approved position of the owner with no open version").toBeDefined();
    const page = (await positionDoors.get(system, owner, id)).body;
    expect(page.reviewOverdue).toBe(true);
    const moved = await positionDoors.update(system, owner, id, page.version, { nextReviewDate: dayFromNow(60) });
    expect(moved.status, JSON.stringify(moved.body)).toBe(200);
    expect(moved.body.reviewOverdue).toBe(false);
    const stillListed = inPlan((await pagesOf(owner, { reviewOverdue: "true" })) as Array<{ id: string }>).map((card) => card.id);
    expect(stillListed).not.toContain(id);
    const back = await positionDoors.update(system, owner, id, moved.body.version, { nextReviewDate: dayFromNow(-3) });
    expect(back.status, JSON.stringify(back.body)).toBe(200);
    expect(back.body.reviewOverdue).toBe(true);
  }, 300_000);

  it("fr_022 a retired position's date cannot be changed", async () => {
    const owner = messageLayout().userIds.owner;
    const retired = messageLayout().positions.find((position) => position.status === "retired" && position.ownerId === owner)!;
    const page = (await positionDoors.get(system, owner, retired.id)).body;
    const reply = await positionDoors.update(system, owner, retired.id, page.version, { nextReviewDate: dayFromNow(30) });
    expect([409, 403]).toContain(reply.status);
  });

  it("fr_033 a user outside an open version's audience who may update the position is told of a change in progress, and the date is unchanged", async () => {
    const cases = actionEntries("updatePosition").filter((entry) => entry.action!.expected.reason === "change_in_progress");
    expect(cases.length, "key cases of the blocked message").toBeGreaterThan(0);
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      const owner = (await positionDoors.get(system, target.ownerId, target.id)).body;
      const reply = await positionDoors.update(system, entry.seededUser, target.id, owner.version, { nextReviewDate: dayFromNow(45) });
      expect(reply.status).toBe(409);
      expect(reply.body.reason).toBe("change_in_progress");
      const after = (await positionDoors.get(system, target.ownerId, target.id)).body;
      expect(after.nextReviewDate).toBe(owner.nextReviewDate);
    }
  }, 300_000);

  it("fr_022 a date that is not a real calendar day is refused", async () => {
    const owner = messageLayout().userIds.owner;
    const target = laidPosition("ML-203");
    const page = (await positionDoors.get(system, owner, target.id)).body;
    const reply = await positionDoors.update(system, owner, target.id, page.version, { nextReviewDate: "2027-02-30" });
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("nextReviewDate");
  });
});
