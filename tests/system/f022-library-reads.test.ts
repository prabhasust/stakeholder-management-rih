// F-022 T035 (FR-011, FR-012, FR-014, FR-018, FR-019, FR-036, FS-POS-03, FS-POS-06, FS-POS-08, BRU-06, BI-18, NFR-DAT-10; T-LIB-02,
// T-LIB-03 system, T-LIB-04, T-LIB-05 view, T-WORD-01): the library read doors, as every seeded user the answer key names. Doors are
// called in this process over the real records mock (tests/support/position-doors.ts). Each test counts the answer-key cases it ran
// and fails on 0. The expected values come from the key and the pack's layout, never from the hub's code.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createRegisterReader } from "../../services/bff/src/register/register-reads";
import { wordingToUse } from "../../services/bff/src/positions/wording-to-use";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { keyEntries, mayOpenPerson, startIssueSystem, userOf, messageLayout, type IssueSystem } from "../support/issue-doors";
import { onRunDay } from "../support/run-day";
import { allPages, laidVersion, planPositionIds, positionDoors } from "../support/position-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const inPlan = <T extends { id: string }>(items: T[]) => items.filter((item) => planPositionIds().has(item.id));
const laid = (id: string) => messageLayout().positions.find((position) => position.id === id)!;
const pageCases = () => keyEntries("position-page");
const keyOf = (user: string, id: string) => pageCases().find((entry) => entry.seededUser === user && entry.recordId === id)!;
const pagesOf = (user: string, query: Record<string, string | undefined>, size = "20") =>
  allPages(() => positionDoors.list(system, user, { ...query, pageSize: size }), (cursor) => positionDoors.list(system, user, { ...query, pageSize: size, cursor }));
const markerWords = (marker: { number: number; status: string } | undefined) =>
  marker === undefined ? null : marker.status === "draft" ? `Draft v${marker.number} in progress` : `v${marker.number} in review`;

describe("T035 the library list and search equal the answer key (FR-011, T-LIB-02)", () => {
  it("fr_011 every list case of the key gives the same ids in the same order, for every user and filter", async () => {
    const findings: string[] = [];
    const cases = keyEntries("library-list");
    for (const entry of cases) {
      const query = Object.fromEntries(Object.entries(entry.query as Record<string, unknown>).map(([name, value]) => [name, String(value)]));
      const got = inPlan((await pagesOf(entry.seededUser, query)) as Array<{ id: string }>).map((card) => card.id);
      if (JSON.stringify(got) !== JSON.stringify(entry.expectedIds)) findings.push(`${entry.seededUser.slice(-6)} ${JSON.stringify(query)}: got ${got.length} ids, expected ${entry.expectedIds!.length}`);
    }
    expect(cases.length).toBeGreaterThan(50);
    expect(findings).toEqual([]);
  }, 900_000);

  it("fr_011 every search case of the key gives the same ids in the same order", async () => {
    const findings: string[] = [];
    const cases = keyEntries("library-search");
    for (const entry of cases) {
      const keyword = String((entry.query as { keyword: string }).keyword);
      const got = inPlan((await allPages(() => positionDoors.search(system, entry.seededUser, keyword), (cursor) => positionDoors.search(system, entry.seededUser, keyword, cursor))) as Array<{ id: string }>).map((card) => card.id);
      if (JSON.stringify(got) !== JSON.stringify(entry.expectedIds)) findings.push(`${entry.seededUser.slice(-6)} ${keyword}: got ${got.length}, expected ${entry.expectedIds!.length}`);
    }
    expect(cases.length).toBeGreaterThan(5);
    expect(findings).toEqual([]);
  }, 600_000);

  it("fr_011 with a page size of 2 a viewer-dependent filter gives full pages until the last", async () => {
    const entry = keyEntries("library-list").find((candidate) => (candidate.query as { status?: string }).status === "approved" && (candidate.expectedIds?.length ?? 0) >= 5)!;
    expect(entry, "the key holds an approved list of 5 or more").toBeDefined();
    let reply = await positionDoors.list(system, entry.seededUser, { status: "approved", pageSize: "2" });
    const sizes: number[] = [];
    for (let page = 0; page < 40; page += 1) {
      expect(reply.status).toBe(200);
      sizes.push(reply.body.items.length);
      if (reply.body.nextCursor === undefined) break;
      reply = await positionDoors.list(system, entry.seededUser, { status: "approved", pageSize: "2", cursor: reply.body.nextCursor });
    }
    expect(sizes.slice(0, -1).every((size) => size === 2), `pages ${sizes}`).toBe(true);
    expect(sizes.at(-1)).toBeGreaterThan(0);
    expect(sizes.reduce((sum, size) => sum + size, 0)).toBeGreaterThanOrEqual(entry.expectedIds!.length);
  }, 300_000);
});

describe("T035 a card and a page show what the key says (FR-012, FR-014, FR-019, T-LIB-04, T-LIB-05)", () => {
  it("fr_012 a card gives title, type, status, review date, marker, overdue flag and badge as the key and layout have them", async () => {
    const findings: string[] = [];
    let cards = 0;
    for (const user of [...new Set(pageCases().map((entry) => entry.seededUser))]) {
      for (const card of inPlan((await pagesOf(user, {})) as Array<{ id: string; title: string; positionType: string; viewerStatus: string; openVersion?: { number: number; status: string }; reviewOverdue: boolean; sensitivity: string; nextReviewDate?: string | null }>)) {
        cards += 1;
        const position = laid(card.id);
        const key = keyOf(user, card.id).expectedPage as { viewerStatus: string; openVersionMarker: string | null; reviewOverdue: boolean; nextReviewDate?: string };
        const open = position.versions.find((version) => version.status === "draft" || version.status === "in-review");
        const title = position.status === "never-approved" && open ? open.title : position.title;
        const label = `${user.slice(-6)} ${position.caseId}`;
        if (card.title !== title) findings.push(`${label}: title`);
        if (card.viewerStatus !== key.viewerStatus) findings.push(`${label}: status ${card.viewerStatus} not ${key.viewerStatus}`);
        if (markerWords(card.openVersion) !== key.openVersionMarker) findings.push(`${label}: marker`);
        if (card.reviewOverdue !== key.reviewOverdue) findings.push(`${label}: overdue`);
        // The key's dates are at the pack's day T; the started store shows them moved to the run day (tests/support/run-day.ts).
        if ((card.nextReviewDate ?? null) !== onRunDay(key.nextReviewDate ?? null)) findings.push(`${label}: review date`);
        if (card.sensitivity !== position.sensitivity) findings.push(`${label}: badge`);
      }
    }
    expect(cards).toBeGreaterThan(30);
    expect(findings).toEqual([]);
  }, 600_000);

  it("fr_012 a position page equals its key case: status, current approved version, history newest first, open draft only for the audience, linked people", async () => {
    const findings: string[] = [];
    const cases = pageCases();
    for (const entry of cases) {
      const reply = await positionDoors.get(system, entry.seededUser, entry.recordId!);
      const label = `${entry.seededUser.slice(-6)} ${laid(entry.recordId!).caseId}`;
      const expected = entry.expectedPage as { found: boolean; viewerStatus?: string; currentApprovedVersion?: string | null; historyVersionIds?: string[]; openVersionVisible?: boolean; linkedPeople?: string[]; returnCommentVisible?: boolean };
      if (!expected.found) { if (reply.status !== 404) findings.push(`${label}: expected 404, got ${reply.status}`); continue; }
      if (reply.status !== 200) { findings.push(`${label}: status ${reply.status}`); continue; }
      const page = reply.body;
      const position = laid(entry.recordId!);
      if (page.viewerStatus !== expected.viewerStatus) findings.push(`${label}: viewerStatus ${page.viewerStatus}`);
      if ((page.currentApproved?.id ?? null) !== (expected.currentApprovedVersion ?? null)) findings.push(`${label}: current approved version`);
      if (JSON.stringify(page.history.map((version: { id: string }) => version.id)) !== JSON.stringify(expected.historyVersionIds)) findings.push(`${label}: history order`);
      for (const shown of page.history as Array<{ id: string; wording: string; number: number }>) {
        const version = laidVersion(position, shown.id);
        if (shown.wording !== version.body || shown.number !== version.number) findings.push(`${label}: version ${version.number} wording`);
        if (shown.id === position.currentVersionId && position.status === "retired") findings.push(`${label}: a retired position shows a current version`);
      }
      if (position.status === "retired" && page.currentApproved !== null && page.currentApproved !== undefined) findings.push(`${label}: retired has current wording`);
      if ((page.openDraft !== undefined) !== expected.openVersionVisible) findings.push(`${label}: open draft shown ${page.openDraft !== undefined}`);
      if (page.openDraft !== undefined && position.status === "approved" && page.openDraft.status === "draft" && JSON.stringify(page).includes("approved-mark")) findings.push(`${label}: draft with the approved mark`);
      const people = (page.people as Array<{ person: string }>).map((person) => person.person).sort();
      const wantedPeople = (expected.linkedPeople ?? []).filter((person) => mayOpenPerson(entry.seededUser, person));
      if (JSON.stringify(people) !== JSON.stringify([...wantedPeople].sort())) findings.push(`${label}: people`);
    }
    expect(cases.length).toBeGreaterThan(50);
    expect(cases.some((entry) => (entry.expectedPage as { found: boolean }).found)).toBe(true);
    expect(cases.some((entry) => !(entry.expectedPage as { found: boolean }).found)).toBe(true);
    expect(findings).toEqual([]);
  }, 600_000);

  it("fr_014 with approved v3 and open v4 a viewer outside the audience sees Approved only, and the position is listed under Approved", async () => {
    const outside = pageCases().find((entry) => {
      const position = laid(entry.recordId!);
      const open = position.versions.find((version) => version.status === "draft" || version.status === "in-review");
      return (entry.expectedPage as { found: boolean }).found && position.status === "approved" && open !== undefined && (entry.expectedPage as { openVersionVisible: boolean }).openVersionVisible === false;
    });
    expect(outside, "the key holds an approved position with an open version hidden from a viewer").toBeDefined();
    const reply = await positionDoors.get(system, outside!.seededUser, outside!.recordId!);
    expect(reply.body.viewerStatus).toBe("approved");
    expect(reply.body.openVersion).toBeUndefined();
    expect(reply.body.openDraft).toBeUndefined();
    const approved = inPlan((await pagesOf(outside!.seededUser, { status: "approved" })) as Array<{ id: string }>).map((card) => card.id);
    expect(approved).toContain(outside!.recordId);
  }, 120_000);
});

describe("T035 wording to use (FR-018, BRU-06, T-WORD-01)", () => {
  it("fr_018 gives the current approved version for every pack position the caller may open, and nothing for a position with none", async () => {
    const findings: string[] = [];
    let ran = 0;
    for (const entry of keyEntries("wording-to-use")) {
      const user = userOf(entry.seededUser);
      const reader = createRegisterReader(system.services, { oid: user.hubUserId, groups: user.groupIds } as VerifiedClaims, randomUUID(), system.services.access.registerStore)!;
      const answer = await wordingToUse(reader, entry.recordId!);
      ran += 1;
      if (answer.kind !== "found" || answer.versionId !== entry.expectedIds![0]) findings.push(`${entry.seededUser.slice(-6)} ${laid(entry.recordId!).caseId}: ${answer.kind}`);
      else if (answer.wording !== laidVersion(laid(entry.recordId!), answer.versionId).body) findings.push(`${laid(entry.recordId!).caseId}: wording`);
    }
    expect(ran).toBeGreaterThan(20);
    expect(findings).toEqual([]);
  }, 300_000);

  it("fr_018 a position with no approved version gives no wording, and a caller outside its audience or clearance gets the missing reply with no title", async () => {
    const users = [...new Set(pageCases().map((entry) => entry.seededUser))];
    const findings: string[] = [];
    let ran = 0;
    for (const position of messageLayout().positions) {
      for (const hubUserId of users) {
        const user = userOf(hubUserId);
        const reader = createRegisterReader(system.services, { oid: user.hubUserId, groups: user.groupIds } as VerifiedClaims, randomUUID(), system.services.access.registerStore)!;
        const answer = await wordingToUse(reader, position.id);
        const key = keyOf(hubUserId, position.id).expectedPage as { found: boolean };
        ran += 1;
        if (!key.found) { if (answer.kind !== "missing" || Object.keys(answer).some((name) => name === "title" || name === "wording")) findings.push(`${position.caseId} ${hubUserId.slice(-6)}: ${JSON.stringify(answer).slice(0, 80)}`); continue; }
        const current = position.status === "approved" && position.currentVersionId !== null;
        if (current && answer.kind !== "found") findings.push(`${position.caseId} ${hubUserId.slice(-6)}: not found`);
        if (!current && answer.kind !== "none") findings.push(`${position.caseId} ${hubUserId.slice(-6)}: ${answer.kind} for a position with no current approved version`);
      }
    }
    expect(ran).toBeGreaterThan(50);
    expect(findings).toEqual([]);
  }, 600_000);
});
