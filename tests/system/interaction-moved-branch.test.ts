// F-016 T058 (TS-06; FR-008, FR-031 item 3, Story 2 sc. 4): the pack's moved branch. The branch the plan names is moved
// through the register's own door; each organisation's timeline must then be the one the answer key gives, so the
// branch's interactions are under its current parent only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { expectedOrder, timelinePages, type KeyTimeline } from "../support/interaction-doors";
import { interactionPlan, PATHS, readJsonIfThere } from "../support/interaction-pack";
import { registerDoors } from "../support/register-doors";
import { editorOf, organisationNamed } from "../support/register-hierarchy";
import { registerWrites } from "../support/register-writes";

interface MoveCase { caseId: string; move?: { branch: string; from: string; to: string } }
interface MovedEntry { caseId: string; seededUser: string; timelinesAfterMove?: KeyTimeline[] }

const moveCase = (interactionPlan()!.cases as unknown as MoveCase[]).find((planCase) => planCase.move !== undefined)!;
const keyEntries = readJsonIfThere<{ entries: MovedEntry[] }>(PATHS.interactionKey)!.entries.filter((entry) => entry.caseId === moveCase.caseId);

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Moves the plan's branch under its new parent, as a seeded user who may edit it. */
async function moveTheBranch(): Promise<void> {
  const branch = organisationNamed(moveCase.move!.branch);
  const token = await system.tokenFor(editorOf(branch)!);
  const page = await registerDoors.getOrganisationRecord(system, token, branch.id);
  const parentOrganisation = organisationNamed(moveCase.move!.to).id;
  const reply = await registerWrites.updateOrganisation(system, token, branch.id, { parentOrganisation }, { version: page.body.version });
  expect(reply.status, reply.text).toBe(200);
}

async function timelineIds(seededUser: string, recordId: string): Promise<string[]> {
  const pages = await timelinePages(system, await system.tokenFor(seededUser), { recordType: "organisation", recordId });
  return pages.flat().map((entry) => entry.id);
}

describe("TS-06 a moved branch is under its current parent only", () => {
  it("fr_008 after the move, the old and the new parent's timelines are the key's", async () => {
    expect(keyEntries.length).toBeGreaterThan(0);
    await moveTheBranch();
    const runDay = new Date();
    for (const entry of keyEntries) {
      for (const timeline of entry.timelinesAfterMove!) {
        const expected = expectedOrder(timeline.entries, runDay, new Date()).map((item) => item.id);
        expect(await timelineIds(entry.seededUser, timeline.recordId), `${entry.seededUser} ${timeline.recordId}`).toEqual(expected);
      }
    }
  }, 120_000);
});
