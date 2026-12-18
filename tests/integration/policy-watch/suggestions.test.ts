// F-045 T053 (T-SUG-01, T-SUG-04, T-SUG-05, T-SUG-06, T-SUG-08; FR-005, FR-006, FR-007; US2-1, US2-7, US2-8, US2-10; FS-ACC-01, FS-ACC-02,
// FS-ACC-04): the suggestions on `getWatchItem` and `listWatchItems`, as each seeded user, over the records mock after the watch read has
// stored the pack's feed items. The answer key (policy-watch-answer-key.json) is the oracle: it names the people and issues each user
// must see and must not see for each item.
//   - T-SUG-01  suggestions equal the key for every item and user; nothing is linked and nothing is written by opening an item.
//   - T-SUG-04  an issue above a user's clearance is absent and not counted for them (`suggestionCount`), and shown to a cleared user.
//   - T-SUG-05  an Executive sees the item, its suggestions and links with `actions` all false, and each write is 403 and logged.
//   - T-SUG-06  a person and an issue added after storing are not found by any re-check (nothing links or stores by itself); a hand link works.
//   - T-SUG-08  an archived, closed or moved-out target is not shown, and accepting it is 409 `not_suggested`.
// The read-only cases run first: the cases after them change records, so the order of the describe blocks is the order of the file.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ConnectorResult } from "../../../connectors/shared/result";
import { hubIdOfPackItem, packItemOfHubId, seededRoleIds } from "../../helpers/policy-watch-pack-ids";
import { startJobBench, type JobBench } from "../../helpers/policy-watch-job";
import { newPersonFieldsLike, seededExternalPerson } from "../../support/register-store-harness";

let bench: JobBench;
let hubIdOfSourceItem: Map<string, string>;

/** The key's cases that are about suggestions. The receipt, setting and fault cases list users with no suggestion to check. */
const SUGGESTION_CASES = [
  "org-with-people-and-open-issue", "b4-consultation-suggested-issue", "policy-publish-consultation", "org-with-no-people", "people-only-closed-issues",
  "issue-above-clearance", "retail-facing-same-organisation", "q4-actors-and-read-only", "consultation-closes-during-run",
];

interface KeyUser {
  hubUserId: string; seesItem: boolean; mayAct?: boolean; suggestedPeople: string[]; suggestedIssues: string[]; notShown: string[];
}
interface Shown { people: Array<{ personId: string }>; issues: Array<{ issueId: string }>; moreNotShown: boolean }
interface ItemView { suggestions: Shown; links: unknown[]; actions: Record<string, boolean> }
interface Row { id: string; suggestionCount: number }

beforeAll(async () => {
  bench = await startJobBench();
  expect((await bench.runOnce()).outcome).toBe("succeeded");
  const mock = bench.harness.records.running;
  hubIdOfSourceItem = new Map(mock.mock.readRows(mock.run.runId, "srih_watchitems").map((row) => [String(row.srih_sourceitemid), String(row.srih_watchitemid)]));
});
afterAll(async () => { await bench?.close(); });

/** The value of a store call a test makes to set up a case; a failed call stops the test with the store's answer. */
function valueOf<T>(result: ConnectorResult<T>): T {
  if (result.status !== "success") throw new Error(`The store refused a set-up call: ${JSON.stringify(result.error)}`);
  return result.value;
}

const mock = () => bench.harness.records.running;
const rowsOf = (entitySet: string) => mock().mock.readRows(mock().run.runId, entitySet);
const writtenRows = () => ["srih_watchdecisions", "srih_watchitemissues", "srih_links"].map((entitySet) => rowsOf(entitySet).length);

const itemOf = async (user: string, sourceItemId: string) => bench.harness.callDoor(user, "GET", `/items/${hubIdOfSourceItem.get(sourceItemId)}`);
const packIdsOf = (shown: Shown) => ({
  people: shown.people.map((entry) => packItemOfHubId(entry.personId)).sort(),
  issues: shown.issues.map((entry) => packItemOfHubId(entry.issueId)).sort(),
});

/** Every (item, user) the key describes for a suggestion case, once each. */
function keyedViews(): Array<{ caseId: string; sourceItemId: string; user: KeyUser }> {
  const seen = new Set<string>();
  return bench.harness.answerKey().entries.flatMap((entry) => {
    if (!SUGGESTION_CASES.includes(entry.caseId)) return [];
    const sourceItemId = (entry.itemIds as string[]).find((id) => hubIdOfSourceItem.has(id));
    if (sourceItemId === undefined) return [];
    return (entry.users as KeyUser[]).flatMap((user) => {
      const once = `${sourceItemId} ${user.hubUserId}`;
      if (seen.has(once)) return [];
      seen.add(once);
      return [{ caseId: entry.caseId, sourceItemId, user }];
    });
  });
}

async function listRows(user: string): Promise<Row[]> {
  const rows: Row[] = [];
  let cursor: string | undefined;
  for (let pages = 0; pages < 10; pages += 1) {
    const reply = await bench.harness.callDoor(user, "GET", "/items", { query: { pageSize: "50", ...(cursor === undefined ? {} : { cursor }) } });
    expect(reply.status).toBe(200);
    expect(reply.contractProblems).toEqual([]);
    const page = reply.body as { items: Row[]; nextCursor?: string };
    rows.push(...page.items);
    cursor = page.nextCursor;
    if (cursor === undefined) return rows;
  }
  throw new Error("The list did not end.");
}

describe("T-SUG-01 suggestions equal the answer key for each item and user, and opening writes nothing (fr_006, US2-1, FS-ACC-01)", () => {
  it("fr_006 each key user sees exactly the people and issues the key names, never one it says is not shown, with links empty", async () => {
    const views = keyedViews();
    expect(views.length).toBeGreaterThan(10);
    const before = writtenRows();
    for (const { caseId, sourceItemId, user } of views) {
      if (!user.seesItem) continue;
      const reply = await itemOf(user.hubUserId, sourceItemId);
      expect(reply.status, `${caseId} ${sourceItemId} ${user.hubUserId}`).toBe(200);
      expect(reply.contractProblems).toEqual([]);
      const view = reply.body as ItemView;
      expect(packIdsOf(view.suggestions), `${caseId} ${sourceItemId} ${user.hubUserId}`).toEqual({ people: [...user.suggestedPeople].sort(), issues: [...user.suggestedIssues].sort() });
      expect(view.suggestions.moreNotShown).toBe(false);
      expect(view.links).toEqual([]);
      const text = JSON.stringify(reply.body);
      for (const hidden of user.notShown) expect(text, `${caseId} ${user.hubUserId} must not show ${hidden}`).not.toContain(hubIdOfPackItem(hidden));
    }
    expect(writtenRows()).toEqual(before);
    // This loop opens one item for every key user, so it takes longer than the 5-second default.
  }, 60_000);

  it("fr_006 the list counts the same people and issues for each row, and the item page and the list agree", async () => {
    let ran = 0;
    for (const { sourceItemId, user } of keyedViews()) {
      if (!user.seesItem) continue;
      const row = (await listRows(user.hubUserId)).find((candidate) => candidate.id === hubIdOfSourceItem.get(sourceItemId));
      expect(row, `${sourceItemId} listed for ${user.hubUserId}`).toBeDefined();
      expect(row!.suggestionCount, `${sourceItemId} ${user.hubUserId}`).toBe(user.suggestedPeople.length + user.suggestedIssues.length);
      ran += 1;
    }
    expect(ran).toBeGreaterThan(10);
    // This loop lists every page for every key user, so it takes longer than the 5-second default.
  }, 60_000);

  it("fr_006 an item with no people in its organisation has no suggestion, and people with only Closed issues give people only (T-SUG-09)", async () => {
    const lead = (bench.harness.answerKey().entries[0].users as KeyUser[]).find((user) => user.mayAct)!.hubUserId;
    expect((await itemOf(lead, "PACK-ITEM-720003")).body).toMatchObject({ suggestions: { people: [], issues: [], moreNotShown: false } });
    const closedOnly = (await itemOf(lead, "PACK-ITEM-720004")).body as ItemView;
    expect(closedOnly.suggestions.people.length).toBeGreaterThan(0);
    expect(closedOnly.suggestions.issues).toEqual([]);
  });
});

describe("T-SUG-04 an issue above a user's clearance is absent and not counted (fr_005, fr_006, US2-7, FS-ACC-02)", () => {
  it("fr_005 the sensitive issue is shown to the cleared users and never to the general-cleared Network user, in the item and in the count", async () => {
    const entry = bench.harness.answerKey().entries.find((candidate) => candidate.caseId === "issue-above-clearance")!;
    const sensitiveIssue = hubIdOfPackItem("PACK-ISS-80002");
    let cleared = 0;
    let uncleared = 0;
    for (const user of entry.users as KeyUser[]) {
      const reply = await itemOf(user.hubUserId, "PACK-ITEM-720001");
      const view = reply.body as ItemView;
      const shows = view.suggestions.issues.some((issue) => issue.issueId === sensitiveIssue);
      expect(shows, user.hubUserId).toBe(user.suggestedIssues.includes("PACK-ISS-80002"));
      const row = (await listRows(user.hubUserId)).find((candidate) => candidate.id === hubIdOfSourceItem.get("PACK-ITEM-720001"))!;
      expect(row.suggestionCount).toBe(user.suggestedPeople.length + user.suggestedIssues.length);
      if (shows) cleared += 1; else { uncleared += 1; expect(JSON.stringify(reply.body)).not.toContain(sensitiveIssue); }
    }
    expect(cleared).toBeGreaterThan(0);
    expect(uncleared).toBeGreaterThan(0);
  }, 60_000);
});

describe("T-SUG-05 an Executive sees, and every write is refused and logged (fr_005, US2-8, FS-ACC-04)", () => {
  const executive = () => (bench.harness.answerKey().entries.find((entry) => entry.caseId === "q4-actors-and-read-only")!.users as KeyUser[]).find((user) => !user.mayAct)!.hubUserId;
  const logEntriesOf = (requestId: string) => rowsOf("srih_accesslogentries").filter((row) => row.srih_requestid === requestId);

  it("fr_005 the Executive sees the item, its suggestions and its links, with every action false", async () => {
    const reply = await itemOf(executive(), "PACK-ITEM-720001");
    expect(reply.status).toBe(200);
    const view = reply.body as ItemView;
    expect(view.suggestions.people.length).toBeGreaterThan(0);
    expect(Object.values(view.actions)).toEqual([false, false, false, false]);
  });

  it("fr_007 accept, reject, hand link and unlink are each 403 for the Executive, each logged as refused, and nothing is written", async () => {
    const item = hubIdOfSourceItem.get("PACK-ITEM-720001");
    const person = hubIdOfPackItem("PACK-PER-3001");
    const before = writtenRows();
    const writes = [
      { method: "POST", path: `/items/${item}/decisions`, body: { targetKind: "person", targetId: person, outcome: "accept", role: seededRoleIds("stakeholder")[0] } },
      { method: "POST", path: `/items/${item}/decisions`, body: { targetKind: "person", targetId: person, outcome: "reject" } },
      { method: "POST", path: `/items/${item}/links`, body: { issue: hubIdOfPackItem("PACK-ISS-80001") } },
      { method: "DELETE", path: `/items/${item}/links/${randomUUID()}`, body: undefined, ifMatch: "1" },
    ];
    for (const write of writes) {
      const reply = await bench.harness.callDoor(executive(), write.method, write.path, { body: write.body, headers: { idempotencyKey: randomUUID(), ifMatch: write.ifMatch } });
      expect(reply.status, `${write.method} ${write.path}`).toBe(403);
      expect(reply.body).toEqual({ kind: "not_allowed" });
      expect(logEntriesOf(reply.requestId).map((row) => row.srih_outcome)).toContain("refused");
    }
    expect(writtenRows()).toEqual(before);
  });
});

describe("T-SUG-08 an archived, closed or moved-out target is not shown, and accept is 409 not_suggested (FR-007, US2-8)", () => {
  const lead = () => (bench.harness.answerKey().entries[0].users as KeyUser[]).find((user) => user.mayAct)!.hubUserId;

  it("fr_007 a closed issue, an archived person and a person moved to another organisation drop out of the suggestions; accepting each is refused", async () => {
    const { connector } = bench.harness.records;
    const as = bench.harness.records.as(lead());
    const closedIssue = hubIdOfPackItem("PACK-ISS-80001");
    const archivedPerson = hubIdOfPackItem("PACK-PER-3005");
    const movedPerson = hubIdOfPackItem("PACK-PER-3006");
    const otherOrganisation = String(valueOf(await connector.readRecord(as, "person", hubIdOfPackItem("PACK-PER-3017"), ["organisation"])).organisation);

    const issue = valueOf(await connector.readRecord(as, "issue", closedIssue, ["status"]));
    valueOf(await connector.updateRecord(as, "issue", closedIssue, issue.version, { status: "closed" }));
    const archived = valueOf(await connector.readRecord(as, "person", archivedPerson, ["organisation"]));
    valueOf(await connector.archiveRecord(as, "person", archivedPerson, archived.version));
    const moved = valueOf(await connector.readRecord(as, "person", movedPerson, ["organisation"]));
    valueOf(await connector.updateRecord(as, "person", movedPerson, moved.version, { organisation: otherOrganisation }));

    const view = (await itemOf(lead(), "PACK-ITEM-720001")).body as ItemView;
    const shown = packIdsOf(view.suggestions);
    expect(shown.issues).not.toContain("PACK-ISS-80001");
    expect(shown.people).not.toContain("PACK-PER-3005");
    expect(shown.people).not.toContain("PACK-PER-3006");
    expect(shown.people).toContain("PACK-PER-3001");

    const item = hubIdOfSourceItem.get("PACK-ITEM-720001");
    const before = writtenRows();
    const role = seededRoleIds("stakeholder")[0];
    for (const body of [
      { targetKind: "issue", targetId: closedIssue, outcome: "accept" },
      { targetKind: "person", targetId: archivedPerson, outcome: "accept", role },
      { targetKind: "person", targetId: movedPerson, outcome: "accept", role },
    ]) {
      const reply = await bench.harness.callDoor(lead(), "POST", `/items/${item}/decisions`, { body, headers: { idempotencyKey: randomUUID() } });
      expect(reply.status, JSON.stringify(body)).toBe(409);
      expect(reply.body).toMatchObject({ kind: "refused", reason: "not_suggested" });
    }
    expect(writtenRows()).toEqual(before);
  });
});

describe("T-SUG-06 a person and an issue added after storing are not found by any re-check; a hand link works (FR-006, FR-008, US2-10)", () => {
  const lead = () => (bench.harness.answerKey().entries[0].users as KeyUser[]).find((user) => user.mayAct)!.hubUserId;

  it("fr_006 adding a person and an Open issue to the publisher's organisation writes no decision or link of its own, and the hand link to each is 200", async () => {
    const { connector } = bench.harness.records;
    const as = bench.harness.records.as(lead());
    const organisation = String(valueOf(await connector.readRecord(as, "person", hubIdOfPackItem("PACK-PER-3001"), ["organisation"])).organisation);
    const personFields = { ...newPersonFieldsLike(seededExternalPerson(), lead()), organisation, personStatus: "active", scope: "network", sensitivity: "general" };
    const writtenBefore = writtenRows();
    const personId = valueOf(await connector.createRecord(as, "person", personFields)).id;
    const issueId = valueOf(await connector.createRecord(as, "issue", {
      title: "SIMULATED DATA – an issue added after storing", issueType: "issue", stateOfPlay: "SIMULATED DATA", status: "open", scope: "network", sensitivity: "general", responsiblePerson: lead(),
    })).id;

    // Nothing was decided or linked on the item's behalf by the additions: only a user's own hand link does that.
    expect(writtenRows()).toEqual(writtenBefore);
    const item = hubIdOfSourceItem.get("PACK-ITEM-720001");
    const linkedByHand = await bench.harness.callDoor(lead(), "POST", `/items/${item}/links`, { body: { issue: issueId }, headers: { idempotencyKey: randomUUID() } });
    expect(linkedByHand.status, JSON.stringify(linkedByHand.body)).toBe(200);
    expect(linkedByHand.contractProblems).toEqual([]);
    expect((linkedByHand.body as { links: Array<{ issue?: { issueId: string }; linkSource: string }> }).links.some((link) => link.issue?.issueId === issueId && link.linkSource === "by_hand")).toBe(true);
    const linkedPerson = await bench.harness.callDoor(lead(), "POST", `/items/${item}/links`, { body: { person: personId, role: seededRoleIds("stakeholder")[0] }, headers: { idempotencyKey: randomUUID() } });
    expect(linkedPerson.status, JSON.stringify(linkedPerson.body)).toBe(200);
  });
});
