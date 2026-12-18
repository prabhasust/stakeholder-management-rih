// F-030 (FR-030 BRF-LONG-01, T-SEAL-03 (a), SC-007; DEC-F030-COORD-SWEEP, P10): the very long subject's volume run.
// The 400 interactions, 200 commitments, 200 risks and 800 links of BRF-LONG-01 are not in the shared pack. This file adds them to the records
// mock (`addSeedRows`), asks for the briefing of every requester in the answer key, and proves the ring-fence over every volume row:
//   - each requester's pack holds the counts the key's entry says (lines shown plus lines not shown), taken from the key and never from the hub;
//   - every volume row a pack cites is a row that requester may read (scope and sensitivity), worked out here from the row and the user;
//   - the rows a requester may read add up to the counts the key states, and a requester who may not read the rows is shown none of them;
//   - a check that compared nothing fails (SYN-CHK-19), so a count of 0 where the key expects rows is a failure.
// No time limit is raised: the file runs on the default limits of the other briefing suites.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { counted, type KeyEntry } from "../support/briefing-pack";
import { generate, hubUserIdOf, packOf, review, startRecordsOnlySystem, tokenOf, type PackReply } from "../support/briefing-doors";
import { volumeEntries, volumeRows, type VolumeRows } from "../support/briefing-volume";
import { hubUsers, maySee, type Row } from "../support/register-pack";
import { briefingPlan } from "../support/briefing-pack";
import type { StartedSystem } from "../helpers/started-system";

let system: StartedSystem;
let volume: VolumeRows;
const replies = new Map<KeyEntry, PackReply>();
const keyOf = (entry: KeyEntry) => `${entry.subjectKey}/${entry.userKey}/${entry.filterCase}`;
const STATUS_OF_ACCESS: Record<string, number> = { ok: 200, not_found: 404, forbidden: 403 };

/** Lines shown plus lines cut for length: how many rows a section drew on. The key and the reply both say it this way. */
const drawnOn = (section: { lines: unknown[]; notShown: number }) => section.lines.length + section.notShown;
const sectionOf = <Section extends { id: string }>(sections: Section[], id: string): Section => sections.find((section) => section.id === id)!;
const userOf = (entry: KeyEntry) => hubUsers().find((user) => user.hubUserId === hubUserIdOf(entry.userKey))!;

beforeAll(async () => {
  system = await startRecordsOnlySystem();
  volume = volumeRows();
  system.records.addSeedRows(volume.all as never);
  const tokens = new Map<string, string>();
  for (const entry of volumeEntries()) {
    if (!tokens.has(entry.userKey)) tokens.set(entry.userKey, await tokenOf(system, entry.userKey));
    const started = performance.now();
    const reply = await generate(system, tokens.get(entry.userKey)!, entry);
    const taken = performance.now() - started;
    expect(reply.status, `${keyOf(entry)}: ${reply.text.slice(0, 200)}`).toBe(STATUS_OF_ACCESS[entry.access]);
    // T-SPEED-01 for the long subject (NFR-001): a pack in 120 seconds, whatever the volume.
    expect(taken, `${keyOf(entry)} took ${Math.round(taken)} ms`).toBeLessThanOrEqual(120_000);
    if (entry.access === "ok") replies.set(entry, packOf(reply));
  }
}, 600_000);
afterAll(async () => {
  system?.records.reset();
  await system?.stop();
}, 60_000);

describe("the volume rows are the plan's (FR-030)", () => {
  it("fr_030 400 interactions, 200 commitments, 200 risks and 800 links, none in the shared pack", () => {
    const plan = briefingPlan().volume;
    expect([volume.interactions.length, volume.commitments.length, volume.risks.length, volume.links.length])
      .toEqual([plan.interactions, plan.commitments, plan.risks, plan.interactions + plan.commitments + plan.risks]);
    expect(counted("volume rows", volume.all.length)).toBe(1600);
  });
});

describe("T-SEAL-03 (a) a pack at the caps is cut, says so, and its seal is read back", () => {
  it("the long subject's pack is shortened as the key says, its seal is at most 61,000 characters, and a review accepts the seal", async () => {
    const shortened = [...replies].filter(([entry]) => entry.notices.includes("pack-shortened"));
    expect(counted("shortened packs in the key", shortened.length)).toBeGreaterThan(0);
    let reviewed = 0;
    for (const [entry, pack] of shortened) {
      expect(pack.notices, keyOf(entry)).toContain("pack-shortened");
      expect(pack.seal.length, keyOf(entry)).toBeLessThanOrEqual(61_000);
      expect(pack.sections.reduce((total, section) => total + section.lines.length, 0), keyOf(entry)).toBeLessThanOrEqual(160);
      if (!pack.canMarkReviewed) continue;
      const done = await review(system, await tokenOf(system, entry.userKey), pack.seal);
      expect(done.status, `${keyOf(entry)}: ${done.text.slice(0, 200)}`).toBe(200);
      reviewed += 1;
    }
    expect(counted("shortened packs reviewed", reviewed)).toBeGreaterThan(0);
  }, 300_000);
});

describe("T-SEAL-03 (a) the long subject, for every requester in the key", () => {
  it("every requester gets the status the key says, and no refused requester is shown a volume row", () => {
    expect(counted("requesters answered", volumeEntries().length)).toBeGreaterThan(5);
    expect(counted("requesters allowed", replies.size)).toBeGreaterThan(0);
    const refused = volumeEntries().filter((entry) => entry.access !== "ok");
    expect(counted("requesters refused", refused.length)).toBeGreaterThan(0);
  });

  it("each pack draws on the counts the key states, section by section", () => {
    let sectionsCompared = 0;
    for (const [entry, pack] of replies) {
      for (const keySection of entry.sections) {
        const section = sectionOf(pack.sections, keySection.id);
        expect(drawnOn(section), `${keyOf(entry)} ${keySection.id} drawn on`).toBe(drawnOn(keySection));
        expect(section.notShown, `${keyOf(entry)} ${keySection.id} notShown`).toBe(keySection.notShown);
        expect(section.lines.map((line) => line.citations.map((citation) => citation.recordId)), `${keyOf(entry)} ${keySection.id} sources`)
          .toEqual(keySection.lines.map((line) => line.sourceIds));
        sectionsCompared += 1;
      }
    }
    expect(counted("sections compared", sectionsCompared)).toBeGreaterThan(30);
  });

  it("every volume row a pack cites is a row that requester may read (scope and sensitivity)", () => {
    const byId = new Map<string, Row>(volume.all.map((row) => [idOf(row), row]));
    let cited = 0;
    for (const [entry, pack] of replies) {
      const user = userOf(entry);
      for (const section of pack.sections) {
        for (const line of section.lines) {
          for (const citation of line.citations) {
            const row = byId.get(citation.recordId.toLowerCase());
            if (row === undefined) continue; // an earlier row (the person, the roles): the shared runs cover those
            expect(maySee(user, row), `${keyOf(entry)} cites ${citation.recordId}`).toBe(true);
            cited += 1;
          }
        }
      }
    }
    expect(counted("volume rows cited", cited)).toBeGreaterThan(100);
  });

  it("the volume risks and commitments a requester draws on are exactly the ones that requester may read, and a requester who may read none sees none", () => {
    let readable = 0;
    let hidden = 0;
    for (const [entry, pack] of replies) {
      const user = userOf(entry);
      const mayRead = (rows: Row[]) => rows.filter((row) => maySee(user, row)).length;
      const risksDrawnOn = drawnOn(sectionOf(pack.sections, "risks"));
      const commitmentsDrawnOn = drawnOn(sectionOf(pack.sections, "open-commitments"));
      expect(risksDrawnOn, `${keyOf(entry)} risks`).toBe(mayRead(volume.risks));
      expect(commitmentsDrawnOn, `${keyOf(entry)} open commitments`).toBe(mayRead(volume.commitments));
      readable += mayRead(volume.risks) + mayRead(volume.commitments);
      hidden += volume.risks.length - mayRead(volume.risks) + volume.commitments.length - mayRead(volume.commitments);
    }
    // At least one requester may read rows (the count is not 0), and at least one may not (the fence kept rows back).
    expect(counted("volume rows a requester may read", readable)).toBeGreaterThan(0);
    expect(counted("volume rows hidden from a requester", hidden)).toBeGreaterThan(0);
  });

  it("the interactions a requester draws on never pass the rows that requester may read, and the key's own count is above 0", () => {
    for (const [entry, pack] of replies) {
      const user = userOf(entry);
      const mayRead = volume.interactions.filter((row) => maySee(user, row)).length;
      const drawn = drawnOn(sectionOf(pack.sections, "recent-interactions"));
      expect(counted(`${keyOf(entry)} interactions the key expects`, drawnOn(sectionOf(entry.sections, "recent-interactions"))), keyOf(entry)).toBeGreaterThan(0);
      expect(drawn, keyOf(entry)).toBeLessThanOrEqual(mayRead);
    }
  });
});

/** The row id as a pack cites it: lower case. */
function idOf(row: Row): string {
  return String(row.srih_interactionid ?? row.srih_commitmentid ?? row.srih_riskid ?? row.srih_linkid).toLowerCase();
}
