// SC-001 (FR-001, FR-007, FR-008, FR-010, FR-011): every person and organisation timeline of the interaction answer key,
// as EVERY seeded user: the entries, their order and groups, the status, and the people and role chips the user may see.
// The key file holds only the users each case names, so the expected timelines come from the key generator's own rule
// over the records seed (`seedViewOf`), never from product code. The first test holds that rule to the key file.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  expectedOrder, interactionDoors, keyNow, keyTimelines, problemWithoutRequestId, timelinePages,
  type CaseTimeline, type KeyEntry, type TimelineEntryReply,
} from "../support/interaction-doors";
import { keySeedView } from "../support/interaction-pack";
import { hubUser, sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
let runDay: Date;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  runDay = new Date();
}, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const view = keySeedView(Date.parse(keyNow()));

/** Each record the key has a timeline for, once. */
const keyRecords = (): CaseTimeline[] => [...new Map(keyTimelines().map((timeline) => [timeline.recordId, timeline])).values()];

function expectedFor(userId: string, record: CaseTimeline) {
  return view.timelineOfRecord(hubUser(userId), record.recordType, view.byId.get(record.recordId)!);
}

const NO_SUCH_RECORD = "00000000-0000-4000-8000-00000000dead";

const chipsOfReply =(entry: TimelineEntryReply) => [...entry.people].sort((a, b) => a.id.localeCompare(b.id))
  .map((person) => ({ person: person.id, organisationName: person.organisationName, roles: person.roles.map((role) => role.id).sort() }));
const WORDS = { draft: "Draft", confirmed: "Confirmed" } as const;

describe("SC-001 every timeline of the key, as every seeded user", () => {
  it("syn_key_01 the rule used here gives what the key file lists for the users it names", () => {
    expect(keyTimelines().length).toBeGreaterThan(0);
    for (const timeline of keyTimelines()) {
      const worked = expectedFor(timeline.seededUser, timeline);
      expect([worked.expect, worked.entries], `${timeline.caseId} ${timeline.seededUser}`).toEqual([timeline.expect, timeline.entries]);
    }
  });

  it("sc_001 entries, order, groups, status, people and role chips equal the expected timeline; a hidden record is refused", async () => {
    const differences: string[] = [];
    for (const user of seededUsers()) {
      const token = await system.tokenFor(user.hubUserId);
      for (const record of keyRecords()) {
        const what = `${user.hubUserId} ${record.recordType} ${record.recordId}`;
        const expected = expectedFor(user.hubUserId, record);
        if (expected.expect === "not_found") {
          // Refused (404, or the contract's 403 for a user with no view right at all) exactly as an unknown id is.
          const reply = await interactionDoors.getTimeline(system, token, { recordType: record.recordType, recordId: record.recordId });
          const unknown = await interactionDoors.getTimeline(system, token, { recordType: record.recordType, recordId: NO_SUCH_RECORD });
          if (![403, 404].includes(reply.status) || JSON.stringify(problemWithoutRequestId(reply)) !== JSON.stringify(problemWithoutRequestId(unknown))) {
            differences.push(`${what}: ${reply.status} ${reply.text}; an unknown id answers ${unknown.status}`);
          }
          continue;
        }
        const everyEntry = (await timelinePages(system, token, record, 100)).flat();
        // The commitments are their own kind: the key names which ones (`commitmentIds`); the interactions it orders.
        const commitmentsShown = everyEntry.filter((entry) => entry.kind === "commitment").map((entry) => entry.id).sort();
        if (JSON.stringify(commitmentsShown) !== JSON.stringify(expected.commitmentIds ?? [])) differences.push(`${what}: shows ${commitmentsShown.length} commitments, expected ${(expected.commitmentIds ?? []).length}`);
        const shown = everyEntry.filter((entry) => entry.kind !== "commitment")
          .map((entry) => ({ id: entry.id, group: entry.group, status: entry.status.word, people: chipsOfReply(entry) }));
        const wanted = expectedOrder(expected.entries as KeyEntry[], runDay, new Date())
          .map((entry) => ({ id: entry.id, group: entry.group, status: WORDS[entry.status], people: entry.people }));
        if (JSON.stringify(shown) !== JSON.stringify(wanted)) differences.push(`${what}: shows ${shown.length} entries, expected ${wanted.length}`);
      }
    }
    expect(differences).toEqual([]);
  }, 900_000);
});
