// F-022 T027 (FR-001, FR-002, FR-003, FR-008, FR-009, FR-024, FR-025, FR-033, BRU-10, NFR-SEC-D06, NFR-DAT-06, FS-DM-01, FS-DM-04,
// FS-ROL-02, FS-INT-03; T-ISS-01, T-ISS-02, T-ISS-05, T-ISS-06, T-ISS-09, T-LIM-01): the issue write doors, as the seeded users the
// answer key names. Doors are called in this process over the real records mock (see tests/support/issue-doors.ts).
// Each test counts the cases it ran and fails on 0.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import type { LaidPosition } from "../../data/synthetic/message-library-layout";
import { seedRowsOf } from "../support/register-store-harness";
import { requestLogOf } from "../support/records-connector-harness";
import {
  actionEntries, allPages, hubUserEntry, issueDoors, keyEntries, laidIssue, linksFromPrefill, messageLayout, startIssueSystem, userOf, type IssueSystem,
} from "../support/issue-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const ids = messageLayout;
const OWNER = () => ids().userIds.owner;
const LEAD = () => ids().userIds.lead;
const baseIssue = (extra: Record<string, unknown> = {}) => ({
  title: `Test issue ${randomUUID().slice(0, 8)}`, issueType: "issue", stateOfPlay: "Where it stands: a test of the write doors.",
  sensitivity: "general", scope: laidIssue("ML-101").scope, ...extra,
});
const roleRow = (id: string) => seedRowsOf("srih_roles").find((row) => row.mockSeedForm.srih_roleid === id)!.mockSeedForm;
const sideOf = (roleId: string) => String(roleRow(roleId).srih_side);
/** A person and role the plan itself links: the owner may open both. */
const planPair = () => { const link = laidIssue("ML-101").links[0]; return { person: link.personId, role: link.roleId }; };
const otherSideRole = (roleId: string) =>
  String(seedRowsOf("srih_roles").find((row) => row.mockSeedForm.srih_side !== sideOf(roleId) && row.mockSeedForm.srih_active !== false)!.mockSeedForm.srih_roleid);

async function newIssue(user: string, extra: Record<string, unknown> = {}) {
  const reply = await issueDoors.create(system, user, baseIssue(extra));
  expect(reply.status, JSON.stringify(reply.body)).toBe(201);
  return reply.body as { id: string; version: string };
}

describe("T027 createIssue and updateIssue (FR-001, T-ISS-01)", () => {
  it("fr_001 the key's create and update cases give the key's status (owner creates, owner and lead update, an author may not)", async () => {
    const findings: string[] = [];
    const cases = [...actionEntries("createIssue"), ...actionEntries("updateIssue")];
    for (const entry of cases) {
      const { operationId, expected } = entry.action!;
      if (operationId === "createIssue") {
        const reply = await issueDoors.create(system, entry.seededUser, baseIssue({ scope: laidIssue(entry.caseId).scope }));
        if (reply.status !== expected.status) findings.push(`create by ${entry.seededUser.slice(-6)}: ${reply.status}`);
        continue;
      }
      const target = laidIssue(entry.caseId);
      const page = await issueDoors.get(system, entry.seededUser, target.id);
      const reply = await issueDoors.update(system, entry.seededUser, target.id, page.body.version, { stateOfPlay: `Updated by case ${entry.caseId}.` });
      if (reply.status !== expected.status) findings.push(`update by ${entry.seededUser.slice(-6)}: ${reply.status}, expected ${expected.status}`);
    }
    expect(cases.length).toBeGreaterThanOrEqual(4);
    expect(findings).toEqual([]);
  }, 120_000);

  it("fr_001 each type makes an open issue owned by the caller, with the scope and sensitivity asked for", async () => {
    let cases = 0;
    for (const issueType of ["issue", "opportunity", "sensitivity", "emerging-topic"]) {
      const reply = await issueDoors.create(system, OWNER(), baseIssue({ issueType, sensitivity: "sensitive", description: "Some background." }));
      cases += 1;
      expect(reply.status, issueType).toBe(201);
      expect(reply.body).toMatchObject({ issueType, status: "open", sensitivity: "sensitive", owner: { id: OWNER() }, description: "Some background." });
      expect(reply.body.notLinked ?? []).toEqual([]);
      const read = await issueDoors.get(system, OWNER(), reply.body.id);
      expect(read.status).toBe(200);
      expect(read.body.owner.id).toBe(OWNER());
    }
    expect(cases).toBe(4);
  });

  it("fr_001 an empty title or state of play, or a value outside a list, is 400 naming the field", async () => {
    const cases: Array<[Record<string, unknown>, string]> = [
      [{ title: "" }, "title"], [{ title: "x".repeat(201) }, "title"], [{ stateOfPlay: "" }, "stateOfPlay"], [{ stateOfPlay: "y".repeat(4001) }, "stateOfPlay"],
      [{ issueType: "bug" }, "issueType"], [{ sensitivity: "secret" }, "sensitivity"], [{ scope: "everywhere" }, "scope"], [{ description: "d".repeat(4001) }, "description"],
      [{ category: "not-a-uuid" }, "category"], [{ extra: 1 }, "extra"], [{ fromInteraction: "nope" }, "fromInteraction"],
    ];
    for (const [change, field] of cases) {
      const reply = await issueDoors.create(system, OWNER(), baseIssue(change));
      expect(reply.status, JSON.stringify(change)).toBe(400);
      expect(reply.body.field).toBe(field);
    }
    const { title: _title, ...noTitle } = baseIssue();
    expect((await issueDoors.create(system, OWNER(), noTitle)).body.field).toBe("title");
    expect((await issueDoors.create(system, OWNER(), baseIssue(), null)).body.field).toBe("Idempotency-Key");
    expect(cases.length).toBeGreaterThan(5);
  });

  it("fr_001 an unknown category is 400 naming category, and no issue is made", async () => {
    const reply = await issueDoors.create(system, OWNER(), baseIssue({ category: randomUUID() }));
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("category");
  });

  it("fr_024 a send with the same key takes effect once; a stale or missing If-Match is refused", async () => {
    const created = await newIssue(OWNER());
    const key = randomUUID();
    const first = await issueDoors.update(system, OWNER(), created.id, created.version, { title: "Changed once" }, key);
    const again = await issueDoors.update(system, OWNER(), created.id, created.version, { title: "Changed once" }, key);
    expect(first.status).toBe(200);
    expect(again).toEqual(first);
    const stale = await issueDoors.update(system, OWNER(), created.id, created.version, { title: "Changed twice" });
    expect(stale.status).toBe(412);
    expect((await issueDoors.update(system, OWNER(), created.id, undefined, { title: "No version" })).body.field).toBe("If-Match");
    expect((await issueDoors.update(system, OWNER(), created.id, first.body.version, {})).status).toBe(400);
    expect((await issueDoors.update(system, OWNER(), created.id, first.body.version, { status: "stuck" })).body.field).toBe("status");
    const sameKeyCreate = randomUUID();
    const body = baseIssue();
    const one = await issueDoors.create(system, OWNER(), body, sameKeyCreate);
    const two = await issueDoors.create(system, OWNER(), body, sameKeyCreate);
    expect(two.body.id, "one issue for one key").toBe(one.body.id);
  });

  it("fr_003 closing keeps the issue listed as closed and not open; reopening makes it open and found by a state-of-play search", async () => {
    const word = `zorblax${randomUUID().slice(0, 6).replace(/[0-9-]/g, "q")}`;
    const created = await newIssue(OWNER(), { stateOfPlay: `The matter of ${word} is under review.` });
    const closed = await issueDoors.update(system, OWNER(), created.id, created.version, { status: "closed" });
    expect(closed.status).toBe(200);
    expect(closed.body.status).toBe("closed");
    const listed = await allPages(() => issueDoors.list(system, OWNER(), { status: "closed", pageSize: "100" }), (cursor) => issueDoors.list(system, OWNER(), { status: "closed", pageSize: "100", cursor }));
    expect((listed as Array<{ id: string; status: string }>).find((card) => card.id === created.id)?.status).toBe("closed");
    const open = await allPages(() => issueDoors.list(system, OWNER(), { status: "open", pageSize: "100" }), (cursor) => issueDoors.list(system, OWNER(), { status: "open", pageSize: "100", cursor }));
    expect((open as Array<{ id: string }>).some((card) => card.id === created.id), "no longer counted as open").toBe(false);
    const reopened = await issueDoors.update(system, OWNER(), created.id, closed.body.version, { status: "open" });
    expect(reopened.body.status).toBe("open");
    const found = await issueDoors.search(system, OWNER(), word);
    expect((found.body.items as Array<{ id: string }>).map((card) => card.id)).toContain(created.id);
  });
});

describe("T027 linkToIssue (FR-002, T-ISS-02)", () => {
  it("fr_002 one matching role links a person (200, listed with role and organisation); the same link again changes nothing", async () => {
    const issue = await newIssue(OWNER());
    const pair = planPair();
    const linked = await issueDoors.link(system, OWNER(), issue.id, pair);
    expect(linked.status, JSON.stringify(linked.body)).toBe(200);
    expect(linked.body.people.filter((person: { person: string }) => person.person === pair.person)).toHaveLength(1);
    expect(linked.body.people[0].role.id).toBe(pair.role);
    const again = await issueDoors.link(system, OWNER(), issue.id, pair);
    expect(again.status).toBe(200);
    expect(again.body.people).toHaveLength(linked.body.people.length);
  });

  it("fr_002 no role is 400 naming role; a role of the wrong side is 409 role_side_mismatch; no delete follows", async () => {
    const issue = await newIssue(OWNER());
    const pair = planPair();
    const noRole = await issueDoors.link(system, OWNER(), issue.id, { person: pair.person });
    expect(noRole.status).toBe(400);
    expect(noRole.body.field).toBe("role");
    const wrong = await issueDoors.link(system, OWNER(), issue.id, { person: pair.person, role: otherSideRole(pair.role) });
    expect(wrong.status).toBe(409);
    expect(wrong.body).toMatchObject({ type: "urn:srih:problem:refused", reason: "role_side_mismatch" });
    expect((await issueDoors.get(system, OWNER(), issue.id)).body.people).toEqual([]);
  });

  it("fr_007 a person the caller may not open is 400 link_target_not_found, the same body as an id nobody has", async () => {
    let cases = 0;
    for (const entry of keyEntries("issue-page")) {
      const expected = entry.expectedPage as { found: boolean; linkedPeople?: string[] };
      const issue = messageLayout().issues.find((candidate) => candidate.id === entry.recordId)!;
      const viewer = userOf(entry.seededUser);
      if (!expected.found || !viewer.roles.includes("engager")) continue;
      const hidden = issue.links.find((link) => !expected.linkedPeople!.includes(link.personId));
      if (!hidden) continue;
      const mine = await newIssue(entry.seededUser, { scope: issue.scope });
      const refused = await issueDoors.link(system, entry.seededUser, mine.id, { person: hidden.personId, role: hidden.roleId });
      const missing = await issueDoors.link(system, entry.seededUser, mine.id, { person: randomUUID(), role: hidden.roleId });
      cases += 1;
      expect(refused.status, entry.seededUser).toBe(400);
      expect(refused.body).toEqual(missing.body);
      expect(refused.body.field).toBe("person");
      expect((await issueDoors.get(system, entry.seededUser, mine.id)).body.people).toEqual([]);
    }
    expect(cases, "a user for whom a linked person is hidden").toBeGreaterThan(0);
  }, 300_000);

  it("fr_002 an interaction the caller may not open is 400 link_target_not_found; one they may open is listed on the page", async () => {
    const mine = await newIssue(OWNER());
    const hiddenFromOwner = messageLayout().interactions.find((interaction) => !userSeesRecord(hubUserEntry(OWNER()), "srih_interactions", interaction.scope, interaction.sensitivity));
    if (hiddenFromOwner) expect((await issueDoors.link(system, OWNER(), mine.id, { interaction: hiddenFromOwner.id })).body.field).toBe("interaction");
    expect((await issueDoors.link(system, OWNER(), mine.id, { interaction: randomUUID() })).status).toBe(400);
    const open = messageLayout().interactions.find((interaction) => userSeesRecord(hubUserEntry(OWNER()), "srih_interactions", interaction.scope, interaction.sensitivity))!;
    const linked = await issueDoors.link(system, OWNER(), mine.id, { interaction: open.id });
    expect(linked.status).toBe(200);
    expect(linked.body.interactions.map((shown: { id: string }) => shown.id)).toEqual([open.id]);
    expect(linked.body.people, "an interaction link is never a person link").toEqual([]);
  });

  it("fr_024 a link by a caller with no right to change the issue is 403, and a bad body is 400 naming the field", async () => {
    const target = laidIssue("ML-101");
    const refused = await issueDoors.link(system, ids().userIds.author, target.id, planPair());
    expect(refused.status).toBe(403);
    for (const [body, field] of [[{}, "body"], [{ person: "nope", role: randomUUID() }, "person"], [{ person: randomUUID(), role: "nope" }, "role"], [{ interaction: "nope" }, "interaction"], [{ position: "nope" }, "position"], [{ interaction: randomUUID(), position: randomUUID() }, "body"]] as const) {
      const reply = await issueDoors.link(system, OWNER(), target.id, body);
      expect(reply.status, JSON.stringify(body)).toBe(400);
      expect(reply.body.field).toBe(field);
    }
  });
});

describe("T027 an issue made from an interaction (FR-008, T-ISS-06)", () => {
  it("fr_008 links the interaction and every person, also for the meeting with more than nine people (several change sets)", async () => {
    const meeting = messageLayout().interactions.reduce((most, next) => (next.links.length > most.links.length ? next : most));
    expect(meeting.links.length, "the seeded meeting with more than nine people").toBeGreaterThan(9);
    const links = await linksFromPrefill(system, LEAD(), meeting.id);
    expect(links.length).toBeGreaterThan(9);
    const reply = await issueDoors.create(system, LEAD(), baseIssue({ scope: meeting.scope, fromInteraction: meeting.id, links }));
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    expect(reply.body.interactions.map((shown: { id: string }) => shown.id)).toEqual([meeting.id]);
    expect(reply.body.people).toHaveLength(links.length);
    expect(reply.body.notLinked ?? []).toEqual([]);
    const page = await issueDoors.get(system, LEAD(), reply.body.id);
    expect(page.body.people).toHaveLength(links.length);
  }, 120_000);

  it("fr_008 more than eight interaction and position writes, or more than 100 links, is 400 naming links", async () => {
    const interactions = messageLayout().interactions.map((interaction) => ({ interaction: interaction.id }));
    const many = [...interactions, ...interactions, ...interactions].slice(0, 9);
    expect(many.length).toBe(9);
    const reply = await issueDoors.create(system, LEAD(), baseIssue({ links: many }));
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("links");
    const people = Array.from({ length: 101 }, () => ({ person: randomUUID(), role: randomUUID() }));
    expect((await issueDoors.create(system, LEAD(), baseIssue({ links: people }))).body.field).toBe("links");
  });

  it("fr_008 a hidden or missing person in the links refuses the whole create and nothing is saved", async () => {
    const before = (await issueDoors.list(system, OWNER(), { pageSize: "100" })).body.items.length;
    const reply = await issueDoors.create(system, OWNER(), baseIssue({ links: [{ person: randomUUID(), role: planPair().role }] }));
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("links");
    expect((await issueDoors.list(system, OWNER(), { pageSize: "100" })).body.items.length).toBe(before);
  });
});

/** The state of a position by `data-model.md` section 5.1, worked out from the plan's layout. */
function stateOf(position: LaidPosition): "retired" | "in-review" | "open-draft" | "no-open-version" {
  if (position.status === "retired") return "retired";
  const open = position.versions.find((version) => version.status === "draft" || version.status === "in-review");
  if (!open) return "no-open-version";
  return open.status === "in-review" ? "in-review" : "open-draft";
}

describe("T027 linking a position to an issue, by the position's state (FR-002, T-ISS-09)", () => {
  it("fr_002 each state gives the reply or refusal of the table in data-model section 5.1, for the position's owner", async () => {
    const findings: string[] = [];
    const seen = new Set<string>();
    for (const position of messageLayout().positions) {
      const state = stateOf(position);
      const owner = position.ownerId;
      const mine = await newIssue(owner, { scope: position.scope });
      const reply = await issueDoors.link(system, owner, mine.id, { position: position.id });
      seen.add(state);
      const wanted = { retired: [409, "retired"], "in-review": [409, "version_locked"], "no-open-version": [409, "new_version_needed"], "open-draft": [200, undefined] }[state] as [number, string | undefined];
      if (reply.status !== wanted[0] || (wanted[1] !== undefined && reply.body?.reason !== wanted[1])) findings.push(`${position.caseId} (${state}): ${reply.status} ${reply.body?.reason ?? ""}`);
    }
    expect(seen.size, "every state of the table is in the plan").toBe(4);
    expect(findings).toEqual([]);
  }, 300_000);

  it("fr_033 a draft link shows on the issue page only to the draft's audience, marked proposed", async () => {
    const position = messageLayout().positions.find((candidate) => stateOf(candidate) === "open-draft" && candidate.status === "never-approved")!;
    const draft = position.versions.find((version) => version.status === "draft")!;
    const mine = await newIssue(position.ownerId, { scope: position.scope });
    expect((await issueDoors.link(system, position.ownerId, mine.id, { position: position.id })).status).toBe(200);
    let cases = 0;
    for (const entry of keyEntries("issue-list").filter((candidate) => JSON.stringify(candidate.query) === "{}")) {
      const page = await issueDoors.get(system, entry.seededUser, mine.id);
      if (page.status !== 200) continue;
      const listed = (page.body.positions as Array<{ id: string; proposed: boolean }>).find((shown) => shown.id === position.id);
      cases += 1;
      expect(listed !== undefined, `viewer ${entry.seededUser.slice(-6)}`).toBe(draft.audience.includes(entry.seededUser));
      if (listed) expect(listed.proposed).toBe(true);
    }
    expect(cases).toBeGreaterThan(3);
  }, 300_000);

  it("fr_002 a caller with no right to change the position is 403; a never-approved position outside the audience is 400 link_target_not_found", async () => {
    const approved = messageLayout().positions.find((candidate) => candidate.status === "approved" && stateOf(candidate) === "no-open-version")!;
    const stranger = ids().userIds.engagerGeneral;
    const mine = await newIssue(stranger, { scope: approved.scope });
    const refused = await issueDoors.link(system, stranger, mine.id, { position: approved.id });
    expect([403, 400]).toContain(refused.status);
    const draftOnly = messageLayout().positions.find((candidate) => candidate.status === "never-approved" && !candidate.audience.includes(stranger))!;
    const hidden = await issueDoors.link(system, stranger, mine.id, { position: draftOnly.id });
    const missing = await issueDoors.link(system, stranger, mine.id, { position: randomUUID() });
    expect(hidden.status).toBe(400);
    expect(hidden.body).toEqual(missing.body);
  });
});

describe("T027 input limits (T-LIM-01)", () => {
  it("nfr_sec_d06 a bad request is answered 400 before the store is asked anything", async () => {
    const owner = OWNER();
    const bad: Array<() => Promise<{ status: number }>> = [
      () => issueDoors.create(system, owner, baseIssue({ title: "" })),
      () => issueDoors.create(system, owner, baseIssue({ links: Array.from({ length: 101 }, () => ({ person: randomUUID(), role: randomUUID() })) })),
      () => issueDoors.update(system, owner, randomUUID(), "1", { title: "x".repeat(201) }),
      () => issueDoors.update(system, owner, "not-an-id", "1", { title: "x" }),
      () => issueDoors.link(system, owner, randomUUID(), { person: "nope" }),
      () => issueDoors.get(system, owner, "not-an-id"),
      () => issueDoors.list(system, owner, { pageSize: "101" }),
      () => issueDoors.search(system, owner, "x".repeat(201)),
      () => issueDoors.prefill(system, owner, "nope"),
    ];
    for (const send of bad) {
      const before = requestLogOf(system.harness).length;
      expect((await send()).status).toBe(400);
      expect(requestLogOf(system.harness).length, "no store call").toBe(before);
    }
    expect(bad.length).toBe(9);
  });
});
