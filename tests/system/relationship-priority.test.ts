// F-025 T061 (TS-13; FR-009, FR-011, FR-020, FS-PRI-03, FS-DM-05, SC-002, Story 3 sc. 1, 2, 7): listPriority under the default
// weights for each key user and each key filter (owner, role, organisation, relationship status).
// - Ids and positions equal the key; the tied pair is in name order; `total` is the rows listed.
// - ASM-ARCHIVED is on no list. No reply holds a priority score under any name (Q3).
// Other weights configurations are T063's.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { RELATIONSHIP_BASE } from "../support/relationship-doors";
import { allPages, entriesOf, expectedOf, queryOf, relationshipKey, stakeholderOf } from "../support/relationship-key";
import { removeRoleLensRows } from "../support/f015-role-lens-rows";

interface Row { position: number; stakeholder: { id: string; name: string } }

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  // F-015 (FR-018) gives the key's people and organisations roles on more links, so a role filter of the priority list finds more of
  // them. The key is of F-025's own rows: F-015's rows are taken out of the run (tests/support/f015-role-lens-rows.ts); what the
  // role filters find of F-015's rows is held by tests/system/role-lens-earlier-filters.test.ts (DEC-F015-COORD-07).
  removeRoleLensRows(system.records);
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const withOrders = () => relationshipKey().entries.filter((entry) => (expectedOf(entry).priorityOrder?.length ?? 0) > 0);
/** The whole-pack and filter cases hold the full list; the others name only the stakeholders whose relative order they prove. */
const isWholeList = (caseId: string) => caseId.startsWith("ASM-VOLUME") || caseId === "ASM-ROLES";
/** Nothing when the lists are equal; else a short line naming the ids only one side has, or that the order differs. */
function differenceOf(label: string, listed: string[], expected: string[]): string[] {
  const extra = listed.filter((id) => !expected.includes(id)).map((id) => id.slice(0, 13) + id.slice(-4));
  const missing = expected.filter((id) => !listed.includes(id)).map((id) => id.slice(0, 13) + id.slice(-4));
  if (extra.length + missing.length > 0) return [`${label}: extra [${extra}] missing [${missing}]`];
  return listed.every((id, index) => id === expected[index]) ? [] : [`${label}: same ids, different order`];
}
const FORBIDDEN_NAMES = /"(priorityScore|score|rating|tier|grade)"\s*:/;

describe("TS-13 the priority list (FR-009, FR-011)", () => {
  it("fr_009 ids and positions equal the key for each user, filter and the default weights", async () => {
    let compared = 0;
    const differences: string[] = [];
    for (const entry of withOrders()) {
      for (const order of expectedOf(entry).priorityOrder!.filter((candidate) => candidate.configurationId === "default")) {
        const query = queryOf({ ...order.filter, pageSize: "100" });
        const { items, first } = await allPages(system, entry.seededUser, `/priority?${query}`, (body) => body.rows);
        const rows = items as Row[];
        const label = `${entry.caseId} ${entry.seededUser} ${JSON.stringify(order.filter)}`;
        const listed = rows.map((row) => row.stakeholder.id);
        if (isWholeList(entry.caseId)) differences.push(...differenceOf(label, listed, order.stakeholderIds));
        else if (order.stakeholderIds.length > 0) differences.push(...differenceOf(label, listed.filter((id) => order.stakeholderIds.includes(id)), order.stakeholderIds));
        else if (listed.includes(stakeholderOf(entry.caseId).id)) differences.push(`${label}: lists a stakeholder the key hides`);
        expect(rows.map((row) => row.position), label).toEqual(rows.map((_, index) => index + 1));
        if (first.assessmentAccess === true) expect(first.total, label).toBe(rows.length);
        compared += 1;
      }
    }
    expect(differences).toEqual([]);
    expect(compared).toBeGreaterThan(0);
  }, 400_000);

  it("fr_011 ASM-TIE-A and ASM-TIE-B come in name order, A before B", async () => {
    const entry = entriesOf("ASM-TIE-A").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).historyIds.length > 0)!;
    const { items } = await allPages(system, entry.seededUser, "/priority?pageSize=100", (body) => body.rows);
    const rows = items as Row[];
    const first = rows.find((row) => row.stakeholder.id === stakeholderOf("ASM-TIE-A").id)!;
    const second = rows.find((row) => row.stakeholder.id === stakeholderOf("ASM-TIE-B").id)!;
    expect(first.position).toBeLessThan(second.position);
    expect(first.stakeholder.name.localeCompare(second.stakeholder.name, "en-AU")).toBeLessThan(0);
  });

  it("fr_025 an archived stakeholder is on no list (ASM-ARCHIVED)", async () => {
    const entry = entriesOf("ASM-ARCHIVED").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).historyIds.length > 0)!;
    const { items } = await allPages(system, entry.seededUser, "/priority?pageSize=100", (body) => body.rows);
    expect((items as Row[]).map((row) => row.stakeholder.id)).not.toContain(stakeholderOf("ASM-ARCHIVED").id);
  });

  it("fr_020 no reply of any F-025 read names a priority score, score, rating, tier or grade", async () => {
    const user = entriesOf("ASM-VOLUME").find((candidate) => expectedOf(candidate).assessmentAccess)!.seededUser;
    const token = await system.tokenFor(user);
    for (const path of ["/priority?pageSize=100", "/priority/map", "/heat-map", "/needs-attention?pageSize=100", "/settings", `/people/${stakeholderOf("ASM-COOLING").id}/assessments`]) {
      const reply = await callBackend(system, token, "GET", `${RELATIONSHIP_BASE}${path}`);
      expect(reply.status, path).toBe(200);
      expect(reply.text, path).not.toMatch(FORBIDDEN_NAMES);
    }
    // DEC-F031-PACK-01: the pack holds more records now, so six reads take longer than the 5 s default; no rule or threshold changed.
  }, 30_000);
});
