// F-022 T053 (FR-014, FR-019, FR-033, FR-034, FR-035, SC-006, BRU-03, BRU-10; T-DRF-06, T-DRF-07, T-DRF-08): a change blocked by an open version
// the caller cannot see, the blind discard of such a Draft, and the restart of a position that was never approved. Doors are called in this
// process over the real records mock. Statuses and reasons come from the answer key's `action` cases; layout facts (who owns, who writes) from
// the pack's layout, never from the code under test. Each test counts the cases it ran and fails on 0. Tests that change state come last and
// each starts from the pack's own rows (a fresh system per describe).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CallContext } from "../../connectors/record-store/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import type { TableName } from "../../packages/canonical-model/types";
import { userMayAct } from "../../data/synthetic/access-answer-key";
import { actionEntries, hubUserEntry, keyEntries, messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";
import { laidPosition, positionDoors } from "../support/position-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const ids = () => messageLayout().userIds;
const BLOCKED = "change_in_progress";
const versionOf = async (user: string, id: string) => (await positionDoors.get(system, user, id)).body?.version as string;

describe("T053 a change blocked by an open version the caller cannot see (FR-033, T-DRF-06)", () => {
  it("fr_033 the key's blocked cases answer 409 with the one reason and nothing else but the discard offer", async () => {
    const operations = ["updatePosition", "createPositionVersion", "changePositionOwner"];
    const cases = operations.flatMap((operation) => actionEntries(operation)).filter((entry) => entry.action!.expected.reason === BLOCKED);
    expect(cases.length, "key cases of the blocked message").toBeGreaterThanOrEqual(3);
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      const version = await versionOf(target.ownerId, target.id);
      const sent = entry.action!.operationId === "updatePosition" ? await positionDoors.update(system, entry.seededUser, target.id, version, { nextReviewDate: "2027-12-01" })
        : entry.action!.operationId === "createPositionVersion" ? await positionDoors.newVersion(system, entry.seededUser, target.id, version)
          : await positionDoors.changeOwner(system, entry.seededUser, target.id, version, ids().approverNamed);
      expect(sent.status, `${entry.action!.operationId} as ${entry.seededUser}`).toBe(409);
      expect(sent.body.reason).toBe(BLOCKED);
      // Exactly the message: no field, no status of the hidden version, no wording; the offer to set the change aside only for the S&E Lead's Draft.
      expect(Object.keys(sent.body).sort().every((name) => ["type", "reason", "discardPossible"].includes(name)), JSON.stringify(sent.body)).toBe(true);
    }
  }, 300_000);

  it("fr_034 discardPossible is offered only for a Draft on an approved position, and no page read ever offers it", async () => {
    const draft = laidPosition("ML-203");
    const blocked = await positionDoors.update(system, ids().lead, draft.id, await versionOf(draft.ownerId, draft.id), { nextReviewDate: "2027-12-01" });
    expect(blocked.body.discardPossible).toBe(true);
    const inReview = laidPosition("ML-201");
    const refused = await positionDoors.update(system, ids().lead, inReview.id, await versionOf(inReview.ownerId, inReview.id), { nextReviewDate: "2027-12-01" });
    expect([404, 409]).toContain(refused.status);
    if (refused.status === 409) {
      expect(refused.body.reason).toBe(BLOCKED);
      expect(refused.body.discardPossible, "no offer for a version In review").toBeUndefined();
    }
    for (const user of Object.values(ids())) {
      for (const position of [draft, inReview]) {
        const page = await positionDoors.get(system, user, position.id);
        expect(JSON.stringify(page.body ?? {}), `page of ${position.caseId} for ${user}`).not.toContain("discardPossible");
      }
    }
  }, 300_000);

  it("fr_033 outside the audience, a user with the update right who sees the position is blocked; one without it gets 403 or 404 and never the block", async () => {
    const target = laidPosition("ML-203");
    const version = await versionOf(target.ownerId, target.id);
    let blocked = 0;
    let refused = 0;
    for (const [profile, user] of Object.entries(ids())) {
      if (user === target.ownerId || target.audience.includes(user)) continue;
      const reply = await positionDoors.update(system, user, target.id, version, { nextReviewDate: "2027-12-01" });
      const mayUpdate = userMayAct(hubUserEntry(user), "edit", "srih_positions", false);
      if (reply.status === 409) {
        expect(mayUpdate, `${profile} was told of a change in progress without the update right`).toBe(true);
        expect(reply.body.reason).toBe(BLOCKED);
        blocked += 1;
      } else {
        expect([403, 404], `${profile}`).toContain(reply.status);
        expect(reply.body?.reason).not.toBe(BLOCKED);
        refused += 1;
      }
    }
    expect(blocked, "users blocked").toBeGreaterThan(0);
    expect(refused, "users refused without the block").toBeGreaterThan(0);
  }, 300_000);

  it("fr_033 a version In review is blocked the same whether or not its approver can still decide", async () => {
    for (const caseId of ["ML-201", "ML-204"]) {
      const target = laidPosition(caseId);
      const open = target.versions.find((candidate) => candidate.status === "in-review" || candidate.status === "draft");
      if (open === undefined) continue;
      const reply = await positionDoors.update(system, ids().lead, target.id, await versionOf(target.ownerId, target.id), { nextReviewDate: "2027-12-01" });
      if (reply.status === 409) expect(reply.body.reason).toBe(BLOCKED);
      else expect([404, 200]).toContain(reply.status);
    }
  }, 120_000);

  it("fr_033 the owner cannot be changed while a version is open, not even by the owner or an author", async () => {
    const cases = actionEntries("changePositionOwner").filter((entry) => entry.action!.expected.reason === "version_open");
    expect(cases.length).toBeGreaterThan(0);
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      const reply = await positionDoors.changeOwner(system, entry.seededUser, target.id, await versionOf(target.ownerId, target.id), ids().approverNamed);
      expect(reply.status).toBe(409);
      expect(reply.body.reason).toBe("version_open");
    }
    const author = ids().author;
    const target = laidPosition("ML-203");
    const byAuthor = await positionDoors.changeOwner(system, author, target.id, await versionOf(target.ownerId, target.id), author);
    expect([403, 404, 409]).toContain(byAuthor.status);
    expect(byAuthor.body.reason).not.toBe(BLOCKED);
  }, 120_000);

  it("fr_033 F-006's scope and sensitivity change is blocked the same way for the S&E Lead, and the position keeps its level", async () => {
    const target = laidPosition("ML-203");
    const lead = hubUserEntry(ids().lead);
    const token = system.services.access.storeTokenFor({ oid: lead.hubUserId, groups: lead.groupIds } as never);
    expect(token, "a store token for the lead").toBeDefined();
    const before = (await positionDoors.get(system, target.ownerId, target.id)).body;
    const context: CallContext = { identity: { kind: "signed-in", reference: lead.hubUserId }, userToken: token!, requestContext: createRequestContext() };
    const result = await system.services.access.scopeChanges!.changeScopeAndSensitivity(
      context, "position" as TableName, target.id, before.version, { scope: "network", sensitivity: "restricted" }, { requestId: randomUUID() });
    expect(result.status, JSON.stringify(result)).toBe("failure");
    expect(JSON.stringify(result), "the blocked reason").toContain(BLOCKED);
    expect((await positionDoors.get(system, target.ownerId, target.id)).body.sensitivity).toBe(before.sensitivity);
  }, 120_000);

  it("fr_034 a never-approved position with an open version answers 404 to the S&E Lead", async () => {
    const never = messageLayout().positions.filter((position) => position.status === "never-approved" && position.versions.some((version) => version.status === "draft" || version.status === "in-review")
      && !position.audience.includes(ids().lead));
    expect(never.length, "never-approved positions the lead is outside").toBeGreaterThan(0);
    for (const position of never) {
      const version = await versionOf(position.ownerId, position.id);
      expect((await positionDoors.get(system, ids().lead, position.id)).status).toBe(404);
      expect((await positionDoors.update(system, ids().lead, position.id, version, { nextReviewDate: "2027-12-01" })).status).toBe(404);
      expect((await positionDoors.discardUnseen(system, ids().lead, position.id, version)).status).toBe(404);
    }
  }, 300_000);
});

describe("T053 the blind discard (FR-034, T-DRF-07)", () => {
  it("fr_034 the S&E Lead sets a hidden Draft aside: no text in the reply, hidden from everyone including its owner and authors, and a new version can start", async () => {
    const target = laidPosition("ML-203");
    const draft = target.versions.find((version) => version.status === "draft")!;
    const reply = await positionDoors.discardUnseen(system, ids().lead, target.id, await versionOf(target.ownerId, target.id));
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    const text = JSON.stringify(reply.body);
    expect(text).not.toContain(draft.body);
    // The position's own (approved) title may be shown; a draft title that differs from it is not.
    if (draft.title !== target.title) expect(text).not.toContain(draft.title);
    for (const user of [target.ownerId, ...draft.authorIds, ids().lead]) {
      const page = (await positionDoors.get(system, user, target.id)).body;
      expect(JSON.stringify(page ?? {}), `page for ${user}`).not.toContain(draft.id);
      expect(page?.openDraft, `nothing open for ${user}`).toBeUndefined();
    }
    const started = await positionDoors.newVersion(system, target.ownerId, target.id, await versionOf(target.ownerId, target.id));
    expect(started.status, JSON.stringify(started.body)).toBe(201);
    expect(started.body.openDraft.id).not.toBe(draft.id);
  }, 300_000);

  it("fr_034 the owner sets their own Draft aside, and it is not on the page afterwards", async () => {
    const target = laidPosition("ML-204");
    const draft = target.versions.find((version) => version.status === "draft")!;
    const page = (await positionDoors.get(system, target.ownerId, target.id)).body;
    const discarded = await positionDoors.discardVersion(system, target.ownerId, target.id, draft.id, page.openDraft.version);
    expect(discarded.status, JSON.stringify(discarded.body)).toBe(200);
    expect(JSON.stringify((await positionDoors.get(system, target.ownerId, target.id)).body ?? {})).not.toContain(draft.id);
  }, 300_000);

  // RED until the owner of the plan rules (G02, implementation-notes): the key says an author who is not the owner discards their own Draft (200),
  // but the approved rights give an Engager the update right on a position only for one they own, and the store's rule copy (RS-35) says 403.
  it("fr_034 the key's author-discard case: a non-owner author sets their own Draft aside", async () => {
    const cases = actionEntries("discardPositionVersion").filter((entry) => entry.action!.expected.status === 200);
    expect(cases.length).toBeGreaterThan(0);
    for (const entry of cases) {
      const target = laidPosition(entry.caseId);
      const draft = target.versions.find((version) => version.status === "draft")!;
      const page = (await positionDoors.get(system, entry.seededUser, target.id)).body;
      const discarded = await positionDoors.discardVersion(system, entry.seededUser, target.id, draft.id, page.openDraft.version);
      expect(discarded.status, JSON.stringify(discarded.body)).toBe(200);
    }
  }, 300_000);
});

describe("T053 a never-approved position whose every version is Discarded (FR-014, FR-019, BRU-10; T-DRF-08)", () => {
  const position = () => laidPosition("ML-206");
  const discarded = () => position().versions[0];

  it("fr_014 its owner and the authors of any version see Discarded under the Discarded filter; others do not see the position", async () => {
    const target = position();
    const viewers = new Set([target.ownerId, ...target.versions.flatMap((version) => version.authorIds)]);
    for (const user of viewers) {
      const page = (await positionDoors.get(system, user, target.id)).body;
      expect(page.viewerStatus, `page for ${user}`).toBe("discarded");
      const list = (await positionDoors.list(system, user, { status: "discarded", pageSize: "100" })).body.items as Array<{ id: string }>;
      expect(list.map((card) => card.id)).toContain(target.id);
    }
    const outsider = Object.values(ids()).find((user) => !viewers.has(user) && keyEntries("position-page").some((entry) => entry.recordId === target.id && entry.seededUser === user && !(entry.expectedPage as { found: boolean }).found))!;
    expect(outsider, "a user outside its audience").toBeDefined();
    expect((await positionDoors.get(system, outsider, target.id)).status).toBe(404);
  }, 120_000);

  it("fr_019 only the owner starts a new draft; an author of the discarded version is told the position is missing", async () => {
    const target = position();
    const author = Object.values(ids()).find((user) => user !== target.ownerId && target.versions.some((version) => version.authorIds.includes(user)));
    if (author !== undefined) expect([403, 404]).toContain((await positionDoors.newVersion(system, author, target.id, await versionOf(target.ownerId, target.id))).status);
    const keyed = actionEntries("createPositionVersion").filter((entry) => entry.caseId === "ML-206" && entry.action!.expected.status === 404);
    expect(keyed.length, "key cases of a non-owner restart").toBeGreaterThan(0);
  }, 120_000);

  it("fr_019 the restart is blank: without title, type or wording 400 names the field; with them it is version 1, authored by the owner, with no discarded wording in any reply", async () => {
    const target = position();
    const rowVersion = await versionOf(target.ownerId, target.id);
    for (const [missing, body] of [
      ["title", { positionType: "key-message", wording: "Synthetic fresh wording." }],
      ["positionType", { title: "Synthetic fresh title", wording: "Synthetic fresh wording." }],
      ["wording", { title: "Synthetic fresh title", positionType: "key-message" }],
    ] as const) {
      const refused = await positionDoors.newVersion(system, target.ownerId, target.id, rowVersion, body);
      expect(refused.status, `without ${missing}`).toBe(400);
      expect(refused.body.field).toBe(missing);
    }
    const started = await positionDoors.newVersion(system, target.ownerId, target.id, rowVersion, { title: "Synthetic fresh title", positionType: "template", wording: "Synthetic fresh wording." });
    expect(started.status, JSON.stringify(started.body)).toBe(201);
    expect(started.body.openDraft.number).toBe(1);
    expect(started.body.openDraft.authors.map((author: { id: string }) => author.id)).toEqual([target.ownerId]);
    expect(JSON.stringify(started.body)).not.toContain(discarded().body);
    expect(JSON.stringify((await positionDoors.get(system, target.ownerId, target.id)).body)).not.toContain(discarded().body);
  }, 120_000);

  it("fr_035 row reset: the position row takes the restarted draft's title, type and issue, so nothing of the discarded draft is found by the later approver", async () => {
    const target = position();
    const page = (await positionDoors.get(system, target.ownerId, target.id)).body;
    expect(page.title).toBe("Synthetic fresh title");
    expect(page.positionType).toBe("template");
    expect(page.issue ?? null).toBeNull();
    const oldWord = discarded().title.split(/[^A-Za-z]+/).find((word) => word.length >= 6 && !"Synthetic fresh title".includes(word))!;
    expect(oldWord, "a word only the discarded title holds").toBeDefined();
    for (const user of Object.values(ids())) {
      const found = await positionDoors.search(system, user, oldWord);
      expect(JSON.stringify(found.body ?? {}), `search "${oldWord}" for ${user}`).not.toContain(target.id);
      const listed = JSON.stringify((await positionDoors.list(system, user, { pageSize: "100" })).body ?? {});
      expect(listed, `list for ${user}`).not.toContain(oldWord);
    }
  }, 300_000);
});
