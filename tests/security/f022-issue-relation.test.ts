// F-022 T026 (FR-002, FR-004, FR-007, BRU-09, NFR-DAT-10; T-REL-01): an interaction linked to an issue is listed only to users who
// may open both ends, the relation row takes the stricter level of the two, and a second link of a pair adds nothing.
// The pack's relation rows and the key's page cases are the oracle; the store is read as each user, straight through the
// connector (the same rows a list, a count or the change feed would be made from), and through the issue page.
// Not covered here: the change feed read and a reclassification of either end (the mock's rule is tested at T010/T011; the
// scope-change door is still F-049's stub, see implementation-notes).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { userSeesRecord } from "../../data/synthetic/access-answer-key";
import { keyEntries, issueDoors, messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const LEVELS = ["general", "sensitive", "restricted"];
const stricter = (first: string, second: string) => (LEVELS.indexOf(first) >= LEVELS.indexOf(second) ? first : second);

async function relationRowsAs(user: string, issue: string): Promise<Array<{ interaction: string; sensitivity: string }>> {
  const listed = await system.harness.connector.listRecords(system.harness.as(user), "issue-interaction", { where: { issue }, fields: ["issue", "interaction", "sensitivity"], pageSize: 100 });
  if (listed.status === "failure") return [];
  return listed.value.records.map((row) => ({ interaction: String(row.interaction), sensitivity: String(row.sensitivity) }));
}

describe("T-REL-01 a relation row is read only by users who may open both ends (FR-007)", () => {
  it("fr_007 for every user in the key, the rows the store lists are exactly the interactions the key says the page shows", async () => {
    const pages = keyEntries("issue-page").filter((entry) => (entry.expectedPage as { found: boolean }).found);
    const findings: string[] = [];
    let withRelations = 0;
    for (const entry of pages) {
      const shown = ((entry.expectedPage as { linkedInteractions: string[] }).linkedInteractions).sort();
      const rows = (await relationRowsAs(entry.seededUser, entry.recordId!)).map((row) => row.interaction).sort();
      if (shown.length > 0) withRelations += 1;
      if (JSON.stringify(rows) !== JSON.stringify(shown)) findings.push(`${entry.caseId} ${entry.seededUser.slice(-6)}: store lists ${rows.length}, key says ${shown.length}`);
    }
    expect(pages.length).toBeGreaterThan(20);
    expect(withRelations, "at least one page with a linked interaction").toBeGreaterThan(0);
    // A pair some user may not open must be there, or this proves nothing about hiding.
    const hiddenSomewhere = messageLayout().issues.some((issue) => pages.some((entry) => entry.recordId === issue.id && (entry.expectedPage as { linkedInteractions: string[] }).linkedInteractions.length < issue.relations.length));
    expect(hiddenSomewhere).toBe(true);
    expect(findings).toEqual([]);
  }, 300_000);

  it("fr_007 each seeded row has the stricter level of its issue and its interaction", async () => {
    const lead = messageLayout().userIds.lead;
    let rows = 0;
    for (const issue of messageLayout().issues) {
      const stored = await relationRowsAs(lead, issue.id);
      for (const relation of issue.relations) {
        const interaction = messageLayout().interactions.find((candidate) => candidate.id === relation.interactionId)!;
        const row = stored.find((candidate) => candidate.interaction === relation.interactionId);
        if (!row) continue;
        rows += 1;
        expect(row.sensitivity, `${issue.caseId} ${interaction.key}`).toBe(stricter(issue.sensitivity, interaction.sensitivity));
      }
    }
    expect(rows).toBeGreaterThan(0);
  }, 120_000);

  it("fr_002 a relation made through the hub takes the stricter level, shows only to users who may open both, and a second link adds nothing", async () => {
    const owner = messageLayout().userIds.owner;
    const hubUsers = keyEntries("issue-list").map((entry) => entry.seededUser);
    const interaction = messageLayout().interactions.find((candidate) => candidate.sensitivity !== "general")!;
    expect(interaction, "an interaction above general in the plan").toBeDefined();
    const created = await issueDoors.create(system, owner, { title: "Relation test", issueType: "issue", stateOfPlay: "A test of the relation row.", sensitivity: "general", scope: interaction.scope });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    const issueId = created.body.id as string;
    expect((await issueDoors.link(system, owner, issueId, { interaction: interaction.id })).status).toBe(200);
    expect((await issueDoors.link(system, owner, issueId, { interaction: interaction.id })).status, "the same pair again").toBe(200);
    const rows = await relationRowsAs(owner, issueId);
    expect(rows).toHaveLength(1);
    expect(rows[0].sensitivity).toBe(stricter("general", interaction.sensitivity));
    const seeded = JSON.parse((await import("node:fs")).readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")).seededHubUsers;
    let cases = 0;
    for (const hubUserId of new Set(hubUsers)) {
      const viewer = seeded.find((user: { hubUserId: string }) => user.hubUserId === hubUserId);
      const mayOpenIssue = userSeesRecord(viewer, "srih_issues", interaction.scope, "general");
      if (!mayOpenIssue) continue;
      const mayOpenBoth = userSeesRecord(viewer, "srih_interactions", interaction.scope, interaction.sensitivity);
      const page = await issueDoors.get(system, hubUserId, issueId);
      expect(page.status, hubUserId).toBe(200);
      expect(page.body.interactions.some((shown: { id: string }) => shown.id === interaction.id), `viewer ${hubUserId.slice(-6)}`).toBe(mayOpenBoth);
      cases += 1;
    }
    expect(cases).toBeGreaterThan(3);
  }, 120_000);
});
