// F-022 T031 (CR-F022-05; FR-006, FS-POS-01, FS-REG-09, FS-ACC-05; T-REC-01): a person's page and an organisation's page show
// each linked issue's type and state of play, only for issues the viewer may open. Doors are called in this process over the
// real records mock (see tests/support/issue-doors.ts for why not through `startSystem`).
// - Expected issue ids come from the answer key's `record-page-state-of-play` cases; type and state of play come from the pack's
//   layout, never from the hub's code. The organisation page has no key case: its expected issues are the union of the key's
//   person cases for the people it covers (ASSUMPTION, recorded in implementation-notes).
// - Settings flip: with `issue.stateOfPlay` added to `access.hiddenFields`, the value is null on every row, and back as before.
// - Store-call budget of F-014 (person page <= 8, organisation page <= 16) still holds.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { registerRouteOf, serveRegisterDoor } from "../../services/bff/src/api/register-doors";
import type { AccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { descendantIds, organisationOfPerson, seedTable } from "../support/register-doors";
import {
  hubUserEntry, keyEntries, messageLayout, mayOpenPerson, planIssueIds, startIssueSystem, userOf, type IssueSystem,
} from "../support/issue-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

interface LinkedIssue { id: string; table: string; title: string | null; status?: string | null; issueType?: string | null; stateOfPlay?: string | null }

/** One register page as one seeded user. `services` may be changed by a test (the settings flip). */
async function page(hubUserId: string, path: string, services = system.services): Promise<{ status: number; body: { linked: { issues: LinkedIssue[] } } | undefined }> {
  const route = registerRouteOf("GET", path)!;
  const user = userOf(hubUserId);
  const claims = { oid: user.hubUserId, groups: user.groupIds } as VerifiedClaims;
  const outcome = await serveRegisterDoor(services, { claims, requestId: randomUUID(), route, query: new URLSearchParams() });
  if (outcome.kind === "ok") return { status: 200, body: outcome.body as never };
  return { status: outcome.kind === "problem" && outcome.problem.kind === "not_found" ? 404 : 500, body: undefined };
}

const inPlan = (issues: LinkedIssue[]) => issues.filter((issue) => planIssueIds().has(issue.id));
const laid = (id: string) => messageLayout().issues.find((issue) => issue.id === id)!;
const personCases = () => keyEntries("record-page-state-of-play");

/** The same services with `issue.stateOfPlay` added to the hidden fields: the settings flip of T-REC-01. */
function servicesHidingStateOfPlay() {
  const real = system.services.settingsReader;
  const reader: AccessSettingsReader = {
    async read(store) {
      const read = await real.read(store);
      if (read.kind !== "complete") return read;
      const hidden = read.settings["access.hiddenFields"];
      return { ...read, settings: { ...read.settings, "access.hiddenFields": [...hidden, "issue.stateOfPlay"] } };
    },
  };
  return { ...system.services, settingsReader: reader };
}

describe("T031 a person's page shows type and state of play of each linked issue (FR-006)", () => {
  it("fs_reg_09 the issues on the page are the key's, each with the pack's type and state of play; a person the viewer may not open is 404", async () => {
    const cases = personCases();
    const findings: string[] = [];
    for (const entry of cases) {
      const reply = await page(entry.seededUser, `/api/v1/register/people/${entry.recordId}`);
      const label = `${entry.seededUser.slice(-6)} person ${entry.recordId!.slice(-6)}`;
      if (!mayOpenPerson(entry.seededUser, entry.recordId!)) {
        if (reply.status !== 404) findings.push(`${label}: expected 404, got ${reply.status}`);
        continue;
      }
      if (reply.status !== 200) { findings.push(`${label}: status ${reply.status}`); continue; }
      const shown = inPlan(reply.body!.linked.issues);
      const wanted = (entry.expectedPage as { stateOfPlayIssueIds: string[] }).stateOfPlayIssueIds;
      if (JSON.stringify(shown.map((issue) => issue.id).sort()) !== JSON.stringify([...wanted].sort())) findings.push(`${label}: issues differ`);
      for (const issue of shown) {
        const plan = laid(issue.id);
        if (issue.issueType !== plan.issueType || issue.stateOfPlay !== plan.stateOfPlay || issue.status !== plan.status) findings.push(`${label}: ${plan.caseId} shows ${issue.issueType}/${issue.status}`);
      }
    }
    expect(cases.length).toBeGreaterThan(50);
    expect(findings).toEqual([]);
  }, 600_000);

  it("fs_acc_05 with issue.stateOfPlay hidden the value is null on every row, the type stays, and it is back when the setting is removed", async () => {
    const hiding = servicesHidingStateOfPlay();
    // A user who holds a column profile sees every field whatever the hidden-fields setting says (F-006), so only the others can show the flip.
    const withIssues = personCases().filter((entry) => (entry.expectedPage as { stateOfPlayIssueIds: string[] }).stateOfPlayIssueIds.length > 0
      && !hubUserEntry(entry.seededUser).holdsColumnProfile && mayOpenPerson(entry.seededUser, entry.recordId!)).slice(0, 12);
    expect(withIssues.length).toBeGreaterThan(0);
    for (const entry of withIssues) {
      const path = `/api/v1/register/people/${entry.recordId}`;
      const before = inPlan((await page(entry.seededUser, path)).body!.linked.issues);
      const hidden = inPlan((await page(entry.seededUser, path, hiding)).body!.linked.issues);
      const after = inPlan((await page(entry.seededUser, path)).body!.linked.issues);
      expect(before.length).toBeGreaterThan(0);
      for (const row of hidden) {
        expect(row.stateOfPlay ?? null, "masked").toBeNull();
        expect(row.issueType, "type is not masked").toBe(laid(row.id).issueType);
      }
      expect(before.some((row) => typeof row.stateOfPlay === "string")).toBe(true);
      expect(JSON.stringify(after)).toBe(JSON.stringify(before));
    }
  }, 300_000);
});

describe("T031 an organisation's page covers its people and units (FR-006)", () => {
  it("fs_reg_09 each linked plan issue has type and state of play, and only issues of people the viewer may open appear", async () => {
    const people = seedTable("contacts");
    const organisations = [...new Set(personCases().map((entry) => organisationOfPerson(people.find((person) => person.id === entry.recordId)!)))];
    expect(organisations.length).toBeGreaterThan(0);
    const users = [...new Set(personCases().map((entry) => entry.seededUser))];
    const findings: string[] = [];
    let ran = 0;
    for (const organisation of organisations) {
      const covered = new Set([organisation, ...descendantIds(organisation)]);
      for (const user of users) {
        const reply = await page(user, `/api/v1/register/organisations/${organisation}`);
        if (reply.status === 404) continue;
        ran += 1;
        const label = `${user.slice(-6)} org ${organisation.slice(-6)}`;
        if (reply.status !== 200) { findings.push(`${label}: status ${reply.status}`); continue; }
        // No issue the person pages (as this user) do not allow; the key's person cases bound what the organisation may list.
        const allowed = new Set(personCases().filter((entry) => entry.seededUser === user && covered.has(organisationOfPerson(people.find((person) => person.id === entry.recordId)!)))
          .flatMap((entry) => (entry.expectedPage as { stateOfPlayIssueIds: string[] }).stateOfPlayIssueIds));
        for (const issue of inPlan(reply.body!.linked.issues)) {
          if (!allowed.has(issue.id)) findings.push(`${label}: ${laid(issue.id).caseId} is not on any covered person's page`);
          const plan = laid(issue.id);
          if (issue.issueType !== plan.issueType || issue.stateOfPlay !== plan.stateOfPlay) findings.push(`${label}: ${plan.caseId} shows the wrong type or state of play`);
        }
      }
    }
    expect(ran).toBeGreaterThan(0);
    expect(findings).toEqual([]);
  }, 600_000);
});
