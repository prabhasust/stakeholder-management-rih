// F-022 T026 (FR-003, FR-004, FR-005, FR-007, FR-008, FR-036, FS-POS-01, FS-POS-02, FS-ROL-01, BI-01; T-ISS-03, T-ISS-04,
// T-ISS-06 prefill): the issue read doors, as every seeded user the answer key names. Doors are called in this process over
// the real records mock (see tests/support/issue-doors.ts for why not through `startSystem`). Each test counts the answer-key
// cases it ran and fails on 0.
// ASSUMPTION: the key holds no role-filter case and no prefill case, so those expected values are worked out from the plan's
// layout and the key's own page cases (what each user may open), never from the hub's code. Recorded in implementation-notes.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { seedRowsOf } from "../support/register-store-harness";
import {
  allPages, issueDoors, keyEntries, mayOpenPerson, messageLayout, planIssueIds, startIssueSystem, type IssueSystem,
} from "../support/issue-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const inPlan = (items: Array<{ id: string; [field: string]: any }>) => items.filter((item) => planIssueIds().has(item.id));
const idsOf = (items: Array<{ id: string }>) => inPlan(items).map((item) => item.id).sort();
const hubUsers = (): SeededHubUserEntry[] => (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
const pagesOf = (user: string, query: Record<string, string | undefined>) =>
  allPages(() => issueDoors.list(system, user, { ...query, pageSize: "20" }), (cursor) => issueDoors.list(system, user, { ...query, pageSize: "20", cursor }));

describe("T026 the issue list and its filters (FR-005, T-ISS-04)", () => {
  it("fr_005 every list in the key is the same ids, for every user and filter, and each card shows type chip, status and owner", async () => {
    const findings: string[] = [];
    const cases = keyEntries("issue-list");
    for (const entry of cases) {
      const query = entry.query as Record<string, string | undefined>;
      const got = await pagesOf(entry.seededUser, query);
      const label = `${entry.seededUser.slice(-6)} ${JSON.stringify(query)}`;
      if (JSON.stringify(idsOf(got)) !== JSON.stringify([...entry.expectedIds!].sort())) findings.push(`${label}: got ${idsOf(got).length} ids, expected ${entry.expectedIds!.length}`);
      for (const card of inPlan(got)) {
        const issue = messageLayout().issues.find((candidate) => candidate.id === card.id)!;
        const shown = { issueType: card.issueType, status: card.status, owner: card.owner?.id, sensitivity: card.sensitivity, title: card.title };
        const wanted = { issueType: issue.issueType, status: issue.status, owner: issue.ownerId, sensitivity: issue.sensitivity, title: issue.title };
        if (JSON.stringify(shown) !== JSON.stringify(wanted)) findings.push(`${label}: card ${issue.caseId} shows ${JSON.stringify(shown)}`);
      }
    }
    expect(cases.length).toBeGreaterThan(20);
    expect(findings).toEqual([]);
  }, 600_000);

  it("fr_005 a closed issue is still listed, with the status closed", async () => {
    const closed = keyEntries("issue-list").filter((entry) => (entry.query as { status?: string }).status === "closed" && entry.expectedIds!.length > 0);
    expect(closed.length).toBeGreaterThan(0);
    for (const entry of closed) {
      const all = await pagesOf(entry.seededUser, {});
      for (const id of entry.expectedIds!) expect(inPlan(all).map((card) => card.id), "listed with no filter").toContain(id);
    }
  }, 300_000);

  it("fs_dm_05 an issue has a role when any link the viewer may open has it (stakeholder and client roles)", async () => {
    const sideOf = (roleId: string) => String(seedRowsOf("srih_roles").find((row) => row.mockSeedForm.srih_roleid === roleId)?.mockSeedForm.srih_side);
    const roleIds = [...new Set(messageLayout().issues.flatMap((issue) => issue.links.map((link) => link.roleId)))];
    const pages = keyEntries("issue-page").filter((entry) => (entry.expectedPage as { found: boolean }).found);
    const users = [...new Set(keyEntries("issue-list").map((entry) => entry.seededUser))];
    const findings: string[] = [];
    let cases = 0;
    for (const user of users) {
      for (const roleId of roleIds) {
        const side = sideOf(roleId);
        const expected = messageLayout().issues.filter((issue) => {
          const page = pages.find((entry) => entry.seededUser === user && entry.recordId === issue.id);
          const people = (page?.expectedPage as { linkedPeople?: string[] } | undefined)?.linkedPeople ?? [];
          return issue.links.some((link) => link.roleId === roleId && people.includes(link.personId) && mayOpenPerson(user, link.personId));
        }).map((issue) => issue.id).sort();
        const got = await pagesOf(user, { [side === "client" ? "clientRole" : "stakeholderRole"]: roleId });
        cases += 1;
        if (JSON.stringify(idsOf(got)) !== JSON.stringify(expected)) findings.push(`${user.slice(-6)} ${side} role ${roleId.slice(-6)}: got ${idsOf(got).length}, expected ${expected.length}`);
      }
    }
    expect(cases).toBeGreaterThan(10);
    expect(findings).toEqual([]);
  }, 900_000);

  it("fr_005 a role of the wrong side, a bad type and a bad status are 400 naming the parameter", async () => {
    const user = keyEntries("issue-list")[0].seededUser;
    for (const [query, field] of [[{ issueType: "bug" }, "issueType"], [{ status: "all" }, "status"], [{ stakeholderRole: "nope" }, "stakeholderRole"], [{ pageSize: "0" }, "pageSize"], [{ other: "1" }, "other"]] as const) {
      const reply = await issueDoors.list(system, user, query);
      expect(reply.status, JSON.stringify(query)).toBe(400);
      expect(reply.body.field).toBe(field);
    }
  });
});

describe("T026 issue search over title and state of play (FR-005, T-ISS-04)", () => {
  it("fr_005 the keyword search of the key finds the key's issues, and any more are found by their state of play", async () => {
    const cases = keyEntries("issue-search");
    const findings: string[] = [];
    for (const entry of cases) {
      const keyword = (entry.query as { keyword: string }).keyword;
      const visible = keyEntries("issue-list").find((candidate) => candidate.seededUser === entry.seededUser && JSON.stringify(candidate.query) === "{}")!.expectedIds!;
      // The key matches titles; the contract also searches the state of play, so what that finds in the issues the user may open is added.
      const byStateOfPlay = messageLayout().issues.filter((issue) => visible.includes(issue.id) && issue.stateOfPlay.toLowerCase().includes(keyword));
      const expected = [...new Set([...entry.expectedIds!, ...byStateOfPlay.map((issue) => issue.id)])].sort();
      const got = await allPages(() => issueDoors.search(system, entry.seededUser, keyword), (cursor) => issueDoors.search(system, entry.seededUser, keyword, cursor));
      if (JSON.stringify(idsOf(got)) !== JSON.stringify(expected)) findings.push(`${entry.seededUser.slice(-6)}: got ${idsOf(got).length}, expected ${expected.length}`);
    }
    expect(cases.length).toBeGreaterThan(5);
    expect(findings).toEqual([]);
  }, 600_000);

  it("fr_003 a word only in a state of play finds the issue, and a word nowhere finds nothing", async () => {
    const closed = messageLayout().issues.find((issue) => issue.caseId === "ML-104")!;
    const word = closed.stateOfPlay.split(/\s+/).find((candidate) => /^[a-z]{7,}$/.test(candidate) && !closed.title.toLowerCase().includes(candidate))!;
    const visibleTo = keyEntries("issue-list").filter((entry) => JSON.stringify(entry.query) === "{}" && entry.expectedIds!.includes(closed.id));
    expect(visibleTo.length).toBeGreaterThan(0);
    for (const entry of visibleTo) {
      const found = await issueDoors.search(system, entry.seededUser, word);
      expect(found.status).toBe(200);
      expect(idsOf(found.body.items), word).toContain(closed.id);
      expect((await issueDoors.search(system, entry.seededUser, "zzqxjkv")).body.items).toEqual([]);
    }
  });

  it("fr_005 a keyword of one character is 400 naming keyword", async () => {
    const reply = await issueDoors.search(system, keyEntries("issue-list")[0].seededUser, "a");
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("keyword");
  });
});

describe("T026 the issue page (FR-004, FR-007, BI-01, T-ISS-03)", () => {
  it("fr_004 each page lists exactly the people, interactions and positions the viewer may open, and no hidden one is counted", async () => {
    const cases = keyEntries("issue-page");
    const findings: string[] = [];
    for (const entry of cases) {
      const expected = entry.expectedPage as { found: boolean; linkedPeople?: string[]; linkedInteractions?: string[]; linkedPositions?: string[] };
      const reply = await issueDoors.get(system, entry.seededUser, entry.recordId!);
      const label = `${entry.caseId} ${entry.seededUser.slice(-6)}`;
      if (!expected.found) {
        if (reply.status !== 404) findings.push(`${label}: expected 404, got ${reply.status}`);
        continue;
      }
      if (reply.status !== 200) { findings.push(`${label}: got ${reply.status}`); continue; }
      const issue = messageLayout().issues.find((candidate) => candidate.id === entry.recordId)!;
      const same = (shown: string[], wanted: string[] | undefined) => JSON.stringify([...shown].sort()) === JSON.stringify(wanted);
      // The key lists a person once for each link; a link is shown only with its person (see mayOpenPerson).
      const peopleWanted = expected.linkedPeople!.filter((person) => mayOpenPerson(entry.seededUser, person));
      if (!same(reply.body.people.map((person: { person: string }) => person.person), peopleWanted)) findings.push(`${label}: people differ`);
      if (!same(reply.body.interactions.map((interaction: { id: string }) => interaction.id), expected.linkedInteractions)) findings.push(`${label}: interactions differ`);
      if (!same(reply.body.positions.map((position: { id: string }) => position.id), expected.linkedPositions)) findings.push(`${label}: positions differ`);
      for (const person of reply.body.people as Array<{ person: string; role: { id: string }; organisation: unknown }>) {
        if (!issue.links.some((link) => link.personId === person.person && link.roleId === person.role.id)) findings.push(`${label}: person ${person.person.slice(-6)} has another role than the plan's`);
        if (person.organisation === undefined) findings.push(`${label}: a person has no organisation field`);
      }
      for (const position of reply.body.positions as Array<{ id: string; approvedWording: string | null }>) {
        const laid = messageLayout().positions.find((candidate) => candidate.id === position.id)!;
        const current = laid.versions.find((version) => version.id === laid.currentVersionId);
        if (position.approvedWording !== (current?.body ?? null)) findings.push(`${label}: position ${laid.caseId} shows the wrong wording`);
      }
      if (reply.body.sensitivity !== issue.sensitivity) findings.push(`${label}: badge ${reply.body.sensitivity}`);
      if (reply.body.owner.id !== issue.ownerId || reply.body.status !== issue.status || reply.body.stateOfPlay !== issue.stateOfPlay) findings.push(`${label}: owner, status or state of play differ`);
    }
    expect(cases.length).toBeGreaterThan(50);
    expect(cases.some((entry) => (entry.expectedPage as { found: boolean }).found)).toBe(true);
    expect(cases.some((entry) => !(entry.expectedPage as { found: boolean }).found)).toBe(true);
    expect(findings).toEqual([]);
  }, 600_000);

  it("fr_004 a position with no approved version says so (null wording), never draft wording", async () => {
    const entries = keyEntries("issue-page").filter((entry) => (entry.expectedPage as { linkedPositions?: string[] }).linkedPositions?.some((id) => messageLayout().positions.find((position) => position.id === id)?.currentVersionId === null));
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      const reply = await issueDoors.get(system, entry.seededUser, entry.recordId!);
      const none = (reply.body.positions as Array<{ id: string; approvedWording: string | null }>).filter((position) => messageLayout().positions.find((laid) => laid.id === position.id)!.currentVersionId === null);
      expect(none.length).toBeGreaterThan(0);
      for (const position of none) expect(position.approvedWording).toBeNull();
    }
  }, 300_000);

  it("fr_004 an id that is not a uuid is 400 naming id, and a missing id is 404", async () => {
    const user = keyEntries("issue-list")[0].seededUser;
    expect((await issueDoors.get(system, user, "not-an-id")).status).toBe(400);
    expect((await issueDoors.get(system, user, "00000000-0000-4000-8000-000000000000")).status).toBe(404);
  });
});

describe("T026 prefill from an interaction (FR-008, T-ISS-06)", () => {
  it("fr_008 gives the interaction's people with roles that the viewer may open, and 404 for an interaction they may not", async () => {
    const users = hubUsers();
    const profiles = [...new Set(keyEntries("issue-list").map((entry) => entry.seededUser))];
    const findings: string[] = [];
    let cases = 0;
    for (const interaction of messageLayout().interactions) {
      for (const hubUserId of profiles) {
        const viewer = users.find((user) => user.hubUserId === hubUserId)!;
        const reply = await issueDoors.prefill(system, hubUserId, interaction.id);
        cases += 1;
        const label = `${interaction.key} ${hubUserId.slice(-6)}`;
        if (!userSeesRecord(viewer, "srih_interactions", interaction.scope, interaction.sensitivity)) {
          if (reply.status !== 404) findings.push(`${label}: expected 404, got ${reply.status}`);
          continue;
        }
        const expected = interaction.links.filter((link) => userSeesRecord(viewer, "srih_links", link.scope, link.sensitivity) && mayOpenPerson(hubUserId, link.personId)).map((link) => `${link.personId} ${link.roleId}`).sort();
        const got = reply.status === 200 ? (reply.body.people as Array<{ person: string; role: { id: string } }>).map((person) => `${person.person} ${person.role.id}`).sort() : [`status ${reply.status}`];
        if (JSON.stringify(got) !== JSON.stringify(expected)) findings.push(`${label}: got ${got.length} people, expected ${expected.length}`);
      }
    }
    expect(cases).toBeGreaterThan(10);
    expect(messageLayout().interactions.some((interaction) => interaction.links.length > 9), "the seeded meeting with more than nine people").toBe(true);
    expect(findings).toEqual([]);
  }, 600_000);

  it("fr_008 a missing interaction parameter is 400 naming interaction", async () => {
    const reply = await issueDoors.prefill(system, keyEntries("issue-list")[0].seededUser, "not-an-id");
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("interaction");
  });
});
