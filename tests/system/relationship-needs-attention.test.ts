// F-025 T078 (TS-16; FR-014, FR-015, FS-PRI-05, SC-004, Story 5 sc. 1 to 3, 5): listNeedsAttention for each key user under each
// accepted threshold configuration of the key (the hub administrator changes the settings between them).
// - Ids, order, `owned`, reasons and days equal the key. A case's stakeholder is listed or not as the key says
//   (ASM-STALE-60 not, ASM-STALE-61 yes, ASM-DRAFT-ONLY yes, ASM-NEVER not, ASM-ARCHIVED never).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { StartedSystem } from "../helpers/started-system";
import { allPages, applyThresholds, entriesOf, expectedOf, relationshipKey, stakeholderOf, startRelationshipSystem, type KeyEntry } from "../support/relationship-key";

interface Item { stakeholder: { id: string }; owned: boolean; reasons: Array<{ kind: string; days?: number }> }
interface Seen { stakeholderId: string; owned: boolean; reasons: string[]; days?: number }

let system: StartedSystem;
beforeAll(async () => { system = await startRelationshipSystem(); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** What the key lists for one reply item: ids, `owned`, the reason words and the days of a no-contact reason. */
const seenOf = (item: Item): Seen => {
  const days = item.reasons.find((reason) => reason.kind === "no-contact")?.days;
  return { stakeholderId: item.stakeholder.id, owned: item.owned, reasons: item.reasons.map((reason) => reason.kind), ...(days === undefined ? {} : { days }) };
};

const entriesWithAttention = (): KeyEntry[] => relationshipKey().entries.filter((entry) => expectedOf(entry).needsAttention !== undefined);
const isWholeList = (caseId: string) => caseId === "ASM-VOLUME";
const ACCEPTED = relationshipKey().thresholdConfigurations.filter((configuration) => configuration.accepted).map((configuration) => configuration.configurationId);

describe("TS-16 who needs attention (FR-014, FR-015)", () => {
  it("fr_014 under each accepted threshold configuration the list equals the key (default first, then the administrator's changes)", async () => {
    let compared = 0;
    for (const configurationId of ACCEPTED) {
      if (configurationId !== "default") await applyThresholds(system, configurationId);
      for (const entry of entriesWithAttention()) {
        const expected = expectedOf(entry).needsAttention!.find((candidate) => candidate.configurationId === configurationId)!;
        const { items, first } = await allPages(system, entry.seededUser, "/needs-attention?pageSize=100", (body) => body.items);
        const listed = (items as Item[]).map(seenOf);
        const label = `${configurationId} ${entry.caseId} ${entry.seededUser}`;
        expect(first.settingsReady, label).toBe(true);
        if (isWholeList(entry.caseId)) expect(listed, label).toEqual(expected.items);
        else {
          const caseId = stakeholderOf(entry.caseId).id;
          expect(listed.filter((item) => item.stakeholderId === caseId), label).toEqual(expected.items);
        }
        compared += 1;
      }
    }
    expect(compared).toBeGreaterThan(0);
  }, 600_000);

  it("fr_014 a non-holder sees no-contact reasons only", async () => {
    await applyThresholds(system, "cooling-added");
    const entry = entriesOf("ASM-VOLUME").find((candidate) => !expectedOf(candidate).assessmentAccess)!;
    const { items } = await allPages(system, entry.seededUser, "/needs-attention?pageSize=100", (body) => body.items);
    expect((items as Item[]).length).toBeGreaterThan(0);
    expect((items as Item[]).every((item) => item.reasons.every((reason) => reason.kind === "no-contact"))).toBe(true);
  });

  it("fr_014 the archived stakeholder is not listed for any reason (ASM-ARCHIVED)", async () => {
    const archived = stakeholderOf("ASM-ARCHIVED").id;
    for (const entry of entriesOf("ASM-VOLUME")) {
      const { items } = await allPages(system, entry.seededUser, "/needs-attention?pageSize=100", (body) => body.items);
      expect((items as Item[]).map((item) => item.stakeholder.id)).not.toContain(archived);
    }
  }, 60_000);
});
