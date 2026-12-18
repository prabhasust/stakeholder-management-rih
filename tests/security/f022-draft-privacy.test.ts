// F-022 T052 (FR-018, FR-019, FR-035, SC-005, SC-006, BRU-03, BRU-06, FS-POS-06; T-DRF-01, T-DRF-02, T-DRF-04, T-DRF-05): the wording of a Draft, an
// In review version and a Discarded version, and a never-approved position, reach only their audience, by every route the hub has.
// Run in this process over the real records mock. The routes of the answer key's `hidden-version-route` cases are:
//   record-read   the position page and the generic record door (here both)
//   record-search the library search, the generic record search and list of the position table
//   change-feed   structural (no position or version table is a feed item: the feed's item tables), read from the feed's own table of paths
//   export        structural (no export list reads a position or version table), read from the export lists
//   ask-pane      T056 (tests/integration/f022-ask.test.ts)
// Each test counts the cases it ran and fails on 0. Expected presence comes from the key, never from the code under test.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PATH_OF } from "../../services/bff/src/activity/feed-items";
import { getRecordDoor, listRecordsDoor, searchRecordsDoor, type RecordDoorOutcome } from "../../services/bff/src/api/record-doors";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { recordDoorFieldsOf } from "../../services/bff/src/records/record-door-fields";
import { EXPORT_LISTS } from "../../services/bff/src/exports/export-lists";
import { keyEntries, messageLayout, startIssueSystem, userOf, type IssueSystem } from "../support/issue-doors";
import { laidPosition, positionDoors } from "../support/position-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const laid = (id: string) => messageLayout().positions.find((position) => position.id === id)!;
const FIELDS = "title,status,positionType";
const claimsOf = (hubUserId: string): VerifiedClaims => ({ oid: userOf(hubUserId).hubUserId, groups: userOf(hubUserId).groupIds }) as VerifiedClaims;
const recordCall = (hubUserId: string, extra: { id?: string; query?: Record<string, string>; body?: unknown }) =>
  ({ claims: claimsOf(hubUserId), requestId: randomUUID(), table: "position", query: new URLSearchParams(extra.query ?? {}), id: extra.id, body: extra.body });
const okBody = (outcome: RecordDoorOutcome) => (outcome.kind === "ok" ? JSON.stringify(outcome.body) : "");

/** A word of the version's title that nothing the user may always see holds: the position's approved title and the other positions' titles. */
function wordOnlyInVersion(position: ReturnType<typeof laid>, versionTitle: string): string | undefined {
  const others = messageLayout().positions.flatMap((candidate) => [candidate.title, ...candidate.versions.filter((v) => v.status === "approved").map((v) => v.title)]).join(" ").toLowerCase();
  return versionTitle.split(/[^A-Za-z]+/).filter((word) => word.length >= 4).find((word) => !others.includes(word.toLowerCase())) ?? (position.title ? undefined : undefined);
}

/** The key's page case of each never-approved position for each tested user: found or not. */
const neverApprovedPages = () => keyEntries("position-page").filter((entry) => laid(entry.recordId!)?.status === "never-approved");
const hiddenCases = (route: string) => keyEntries("hidden-version-route").filter((entry) => entry.route === route);

describe("T052 record-read: a hidden version is on the page and in the record door only for its audience (T-DRF-01)", () => {
  it("fr_019 the position page holds the version for the key's audience and nothing of it for anyone else", async () => {
    const cases = hiddenCases("record-read");
    let present = 0;
    let absent = 0;
    for (const entry of cases) {
      const position = laidPosition(entry.caseId);
      const version = position.versions.find((candidate) => candidate.id === entry.recordId)!;
      const reply = await positionDoors.get(system, entry.seededUser, position.id);
      const text = JSON.stringify(reply.body ?? {});
      if (entry.expectedAbsent) {
        absent += 1;
        expect(text, `${entry.caseId} v${version.number} (${version.status}) for ${entry.seededUser}`).not.toContain(version.id);
        expect(text).not.toContain(version.body);
        if (version.status !== "approved" && version.title !== position.title) expect(text).not.toContain(version.title);
        // A never-approved position is as missing as an unknown id.
        if (position.status === "never-approved" && reply.status !== 200) expect(reply.status).toBe(404);
      } else {
        present += 1;
        expect(reply.status, `${entry.caseId} for ${entry.seededUser}`).toBe(200);
        expect(text).toContain(version.id);
      }
    }
    expect(cases.length).toBeGreaterThan(20);
    expect(present, "cases where the audience sees the version").toBeGreaterThan(0);
    expect(absent, "cases where someone outside it does not").toBeGreaterThan(0);
  }, 600_000);

  it("fr_019 the generic record door gives a never-approved position only to its audience, and no version table is offered", async () => {
    // Whether the user may open the position at all is the key's `position-page` case; a version of it being hidden does not hide the position.
    const cases = neverApprovedPages();
    let missing = 0;
    for (const entry of cases) {
      const outcome = await getRecordDoor(system.services, recordCall(entry.seededUser, { id: entry.recordId, query: { fields: FIELDS } }));
      const found = (entry.expectedPage as { found: boolean }).found;
      expect(outcome.kind, `${entry.caseId} for ${entry.seededUser}`).toBe(found ? "ok" : "problem");
      if (!found) missing += 1;
    }
    expect(cases.length, "never-approved cases").toBeGreaterThan(0);
    expect(missing, "never-approved positions missing to someone").toBeGreaterThan(0);
    for (const table of ["positionversion", "position-version", "srih_positionversion", "version"]) expect(recordDoorFieldsOf(table), table).toBeUndefined();
  }, 600_000);
});

describe("T052 record-search: a title or word only a hidden version holds finds nothing for anyone outside its audience (T-DRF-02)", () => {
  it("fr_019 the library search, the record search and the record list of the position table, for each hidden-version case", async () => {
    const cases = hiddenCases("record-search");
    let searched = 0;
    for (const entry of cases) {
      const position = laidPosition(entry.caseId);
      const version = position.versions.find((candidate) => candidate.id === entry.recordId)!;
      if (!entry.expectedAbsent || version.status === "approved") continue;
      const word = wordOnlyInVersion(position, version.title);
      if (word === undefined) continue;
      searched += 1;
      const found = await positionDoors.search(system, entry.seededUser, word);
      expect(JSON.stringify(found.body ?? {}), `library search "${word}" for ${entry.seededUser}`).not.toContain(position.id);
      const records = await searchRecordsDoor(system.services, recordCall(entry.seededUser, { body: { keyword: word, fields: FIELDS.split(",") } }));
      expect(okBody(records), `record search "${word}" for ${entry.seededUser}`).not.toContain(position.id);
    }
    expect(cases.length).toBeGreaterThan(20);
    expect(searched, "searches run with a word only a hidden version holds").toBeGreaterThan(0);
  }, 900_000);

  it("fr_019 a never-approved position is in no list of the position table for a user outside its audience", async () => {
    const cases = neverApprovedPages().filter((entry) => !(entry.expectedPage as { found: boolean }).found);
    expect(cases.length, "outside-audience never-approved cases").toBeGreaterThan(0);
    const users = [...new Set(cases.map((entry) => entry.seededUser))];
    for (const user of users) {
      const hidden = cases.filter((entry) => entry.seededUser === user).map((entry) => entry.recordId!);
      const library = JSON.stringify((await positionDoors.list(system, user, { pageSize: "100" })).body ?? {});
      const records = okBody(await listRecordsDoor(system.services, recordCall(user, { query: { fields: FIELDS, pageSize: "100" } })));
      for (const id of hidden) {
        expect(library, `library list for ${user}`).not.toContain(id);
        expect(records, `record list for ${user}`).not.toContain(id);
      }
    }
  }, 600_000);
});

describe("T052 the other routes (T-DRF-04)", () => {
  it("fr_019 change-feed: no position or version table is an item of the change feed", () => {
    expect(Object.keys(PATH_OF).sort()).toEqual(["commitment", "interaction", "issue", "organisation", "person"]);
    expect(hiddenCases("change-feed").length, "the key's change-feed cases").toBeGreaterThan(0);
  });

  it("fr_019 export: no export list reads a position or a version table", () => {
    const tables = EXPORT_LISTS.map((list) => String(list.table));
    expect(tables.length).toBeGreaterThan(0);
    expect(tables.filter((table) => /position|version/i.test(table))).toEqual([]);
    expect(hiddenCases("export").length, "the key's export cases").toBeGreaterThan(0);
  });
});

describe("T052 writes on a hidden version change nothing a user outside its audience observes (T-DRF-05)", () => {
  it("fr_035 starting, editing and discarding a Draft leave the page, row version and list of an observer unchanged", async () => {
    const { owner } = messageLayout().userIds;
    const target = messageLayout().positions.find((position) => position.status === "approved" && position.ownerId === owner && !position.versions.some((v) => v.status === "draft" || v.status === "in-review")
      && keyEntries("position-page").some((entry) => entry.recordId === position.id && entry.seededUser !== owner && (entry.expectedPage as { found: boolean }).found));
    expect(target, "an approved position of the owner with no open version that someone else can open").toBeDefined();
    const observer = keyEntries("position-page").find((entry) => entry.recordId === target!.id && entry.seededUser !== owner && (entry.expectedPage as { found: boolean }).found)!.seededUser;
    const look = async () => ({ page: (await positionDoors.get(system, observer, target!.id)).body, list: (await positionDoors.list(system, observer, { pageSize: "100" })).body });
    const before = await look();
    const rowVersion = (await positionDoors.get(system, owner, target!.id)).body.version;
    const started = await positionDoors.newVersion(system, owner, target!.id, rowVersion);
    expect(started.status, JSON.stringify(started.body)).toBe(201);
    expect(await look(), "after a new Draft").toEqual(before);
    const draft = started.body.openDraft;
    const edited = await positionDoors.updateVersion(system, owner, target!.id, draft.id, draft.version, { wording: "Synthetic wording only the audience may read." });
    expect(edited.status, JSON.stringify(edited.body)).toBe(200);
    expect(await look(), "after an edit").toEqual(before);
    const discarded = await positionDoors.discardVersion(system, owner, target!.id, draft.id, edited.body.openDraft.version);
    expect(discarded.status, JSON.stringify(discarded.body)).toBe(200);
    expect(await look(), "after the discard").toEqual(before);
    expect(JSON.stringify(await look())).not.toContain("only the audience may read");
  }, 300_000);

  it("fr_018 only the current approved version is offered as wording to use", async () => {
    const cases = keyEntries("wording-to-use");
    for (const entry of cases.slice(0, 60)) {
      const reply = await positionDoors.get(system, entry.seededUser, entry.recordId!);
      expect(reply.status).toBe(200);
      expect(reply.body.currentApproved?.id, `${entry.caseId} for ${entry.seededUser}`).toBe(entry.expectedIds![0]);
      expect(reply.body.currentApproved.current).toBe(true);
    }
    expect(cases.length).toBeGreaterThan(20);
  }, 300_000);
});
