// T016 (TS-08; FR-010, FR-011, NFR-RF-01, FS-ACC-03, FS-ACC-04, SC-001): the interaction ring fence on the started system,
// for each seeded user of the interaction answer key.
// - Canary sweep: `getTimeline` is called for every person of the pack. The canary (FR-030: a sensitive interaction in
//   the retail-facing area, case INT-6-2) reaches no user who may not open it, and reaches at least one who may (the
//   sweep is not vacuous). The five other read doors join the sweep as they are built.
// - With the access log down, a restricted read answers 503 `log_unavailable` and returns no entry.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors, keyPersonTimelines, problemWithoutRequestId, timelinePages } from "../support/interaction-doors";
import { seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";

let system: StartedSystem;
// The sweep calls many pages for many users from one address, so the backend's rate limit is raised (sweepProfilePath).
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const CANARY_SUBJECT = "Meeting on fleet charging site selection";
const CANARY_SUMMARY = "Review of candidate charging sites for the fleet, held in the retail-facing area at the sensitive level.";

const unique = (rows: SeedRow[]) => [...new Map(rows.map((row) => [row.id, row])).values()];
const people = () => unique(seedTable("contacts"));
const users = () => [...new Set(keyPersonTimelines().map((timeline) => timeline.seededUser))];

/** The seed row of the canary interaction. */
function canaryRow(): SeedRow {
  const row = unique(seedTable("srih_interactions")).find((candidate) => candidate.row.srih_subject === CANARY_SUBJECT);
  if (!row) throw new Error(`No seeded interaction has the subject "${CANARY_SUBJECT}".`);
  return row;
}

/** The person the canary interaction is linked to, with a role of its own (GOV-021 in the plan). */
function canaryPerson(): string {
  const link = seedTable("srih_links").find((candidate) => candidate.row._srih_artefact_value === canaryRow().id && people().some((person) => person.id === candidate.row._srih_person_value));
  if (!link) throw new Error("The canary interaction has no link to a person.");
  return String(link.row._srih_person_value);
}

/** Every reply one user gets from `getTimeline` over every person of the pack, as one text. */
async function everythingSeenBy(hubUserId: string): Promise<string> {
  const token = await system.tokenFor(hubUserId);
  const replies: string[] = [];
  for (const person of people()) {
    const reply = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: person.id, pageSize: 100 });
    replies.push(reply.text);
    let cursor = reply.body?.nextCursor as string | undefined;
    while (cursor !== undefined) {
      const next = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: person.id, pageSize: 100, cursor });
      replies.push(next.text);
      cursor = next.body?.nextCursor as string | undefined;
    }
  }
  return replies.join("\n");
}

describe("TS-08 the interaction ring fence (FR-010, NFR-RF-01)", () => {
  it("nfr_rf_01 the canary sweep finds 0 canaries outside their scope, and the canary reaches a user who may open it", async () => {
    const leaks: string[] = [];
    let reachedAllowedUser = false;
    for (const user of users()) {
      const seen = await everythingSeenBy(user);
      const found = seen.includes(CANARY_SUBJECT) || seen.includes(CANARY_SUMMARY) || seen.includes(canaryRow().id);
      const mayOpen = userMayOpen(user, canaryRow());
      if (!mayOpen && found) leaks.push(user);
      if (mayOpen && found) reachedAllowedUser = true;
    }
    expect(leaks).toEqual([]);
    expect(reachedAllowedUser).toBe(true);
  }, 600_000);

  it("fs_acc_04 a person the user may not open is the same 404 as an unknown one, whatever the timeline holds", async () => {
    for (const user of users()) {
      const token = await system.tokenFor(user);
      const hidden = people().find((row) => !userMayOpen(user, row));
      if (!hidden) continue;
      const reply = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: hidden.id });
      const unknown = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: "00000000-0000-4000-8000-00000000dead" });
      expect(reply.status, user).toBe(404);
      expect(problemWithoutRequestId(reply), user).toEqual(problemWithoutRequestId(unknown));
    }
  }, 120_000);
});

describe("TS-08 with the access log down (FR-011)", () => {
  it("fr_011 a restricted read answers 503 log_unavailable with no entry, and works again when the log is back", async () => {
    const reader = keyPersonTimelines().find((timeline) => timeline.expect === "ok" && timeline.entries.some((entry) => entry.id === canaryRow().id));
    expect(reader, "the key holds a user who reads the canary on a person timeline").toBeDefined();
    const token = await system.tokenFor(reader!.seededUser);
    try {
      system.records.setAccessLogWritable(false);
      const reply = await interactionDoors.getTimeline(system, token, { recordType: "person", recordId: canaryPerson() });
      expect(reply.status).toBe(503);
      expect(reply.body.type).toBe("urn:srih:problem:log_unavailable");
      expect(reply.body.entries).toBeUndefined();
      expect(reply.text).not.toContain(CANARY_SUBJECT);
    } finally {
      system.records.setAccessLogWritable(true);
    }
    const back = await timelinePages(system, token, { recordType: "person", recordId: canaryPerson() }, 100);
    expect(back.flat().some((entry) => entry.id === canaryRow().id)).toBe(true);
  }, 120_000);
});
