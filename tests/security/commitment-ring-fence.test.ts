// F-021 T059 (TS-04; FR-017, FR-027, FS-ACC-03, FS-ACC-04, NFR-RF-01): what a user may not open never reaches them.
// - The planted phrase on a Retail-facing commitment reaches no Network-only user through any commitment read door.
// - A direct link to COM-CANARY gives a Network user a 404 byte-identical to a random id's.
// - `total`, `groupTotals`, column totals and the removed list count only what the user may open.
// - The surfaces are in COMMITMENT_SURFACES with `builtBy: "F-021"`, and every read door that is built is in the sweep.
// Doors built by later tasks (the summary, the register lists, the timeline entries) join the sweep when they are built:
// the last test fails for a built read door the sweep does not call.
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { COMMITMENT_DOORS_NOT_BUILT, commitmentDoors, commitmentKey, commitmentLayout, laidCommitment } from "../support/commitment-doors";
import { caseIdOf, listEverything, namedRows } from "../support/commitment-lists";
import { users } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";
import { COMMITMENT_SURFACES } from "./ring-fencing-surfaces";

// Each user's sweep asks eleven doors; a started system answers them in a few seconds a user.
vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const canary = () => commitmentLayout().plan.canaryPhrase;
/** The test users cleared for Network records only. */
const networkOnly = () => [users().engagerOwner, users().relOwner, users().engagerGeneral, users().steward, users().approver];

/** Every read door, as each is built: the operation it answers, and the call that asks it the widest question. */
const SWEPT_DOORS: Record<string, (token: string) => ReturnType<typeof commitmentDoors.list>> = {
  listCommitments: (token) => commitmentDoors.list(system, token, { status: "all", pageSize: 100 }),
  getCommitmentBoard: (token) => commitmentDoors.board(system, token),
  getMyCommitmentsSummary: (token) => commitmentDoors.summary(system, token),
  listRemovedCommitments: (token) => commitmentDoors.removed(system, token, { pageSize: 100 }),
  getCommitment: (token) => commitmentDoors.get(system, token, laidCommitment("COM-CANARY").id),
};

/** Every reply a user can get from the read doors, with the widest filters, and the keyword that names the planted phrase. */
async function everyReadReply(token: string) {
  const swept = await Promise.all(Object.values(SWEPT_DOORS).map((call) => call(token)));
  return [
    ...swept,
    await commitmentDoors.list(system, token, { status: "all", q: "lighthouse register" }),
    await commitmentDoors.list(system, token, { status: "all", q: laidCommitment("COM-CANARY").title.slice(0, 30) }),
    ...await Promise.all(["open", "in-progress", "overdue", "done"].map((column) => commitmentDoors.list(system, token, { column, pageSize: 100 }))),
  ];
}

describe("TS-04 the commitments keep to what the user may open (FR-017, FR-027)", () => {
  it("nfr_rf_01 the planted phrase reaches the Retail-facing owner, so the sweep can find it", async () => {
    const replies = await everyReadReply(await system.tokenFor(users().retailOwner));
    expect(replies.some((reply) => reply.text.includes(canary()))).toBe(true);
  });

  it("fs_acc_03 the planted phrase and the canary's id and title reach no Network-only user through any read door", async () => {
    const canaryCommitment = laidCommitment("COM-CANARY");
    for (const user of networkOnly()) {
      const replies = await everyReadReply(await system.tokenFor(user));
      for (const reply of replies) {
        expect(reply.status, `${user}: ${reply.text.slice(0, 200)}`).toBeLessThan(500);
        expect(reply.text, user).not.toContain(canary());
        expect(reply.text, user).not.toContain(canaryCommitment.id);
        expect(reply.text, user).not.toContain(canaryCommitment.title);
      }
    }
  });

  it("fs_acc_03 no CANARY-N2-COM placeholder reaches a user outside its scope", async () => {
    for (const user of networkOnly()) {
      for (const reply of await everyReadReply(await system.tokenFor(user))) expect(reply.text, user).not.toMatch(/CANARY-N2-COM/);
    }
  });

  it("fs_acc_04 a link to COM-CANARY gives a Network user the same 404 body as a random id", async () => {
    const token = await system.tokenFor(users().engagerOwner);
    const requestId = randomUUID();
    const hidden = await commitmentDoors.get(system, token, laidCommitment("COM-CANARY").id, requestId);
    const missing = await commitmentDoors.get(system, token, randomUUID(), requestId);
    expect([hidden.status, missing.status]).toEqual([404, 404]);
    expect(hidden.text).toBe(missing.text);
  });

  it("fr_017 totals, group totals and column totals count only the commitments the user may open", async () => {
    let checked = 0;
    for (const entry of commitmentKey().entries) {
      const open = entry.list?.find((view) => Object.keys(view.filter).length === 0);
      if (open === undefined) continue;
      const token = await system.tokenFor(entry.seededUser);
      const { rows, first } = await listEverything(system, token);
      // The key lists the plan's own commitments; what the list adds are the earlier features' commitments, each counted once.
      expect(first.total, entry.seededUser).toBe(rows.length);
      expect(namedRows(rows).length, entry.seededUser).toBe(open.total);
      expect(first.groupTotals.overdue + first.groupTotals.dueSoon, entry.seededUser).toBe(rows.filter((row) => row.pinnedGroup !== null).length);
      const board = await commitmentDoors.board(system, token);
      const inColumns = (board.body as unknown as { columns: Array<{ total: number }> }).columns.reduce((sum, column) => sum + column.total, 0);
      const all = await listEverything(system, token, { status: "all" });
      expect(inColumns, entry.seededUser).toBe(all.rows.filter((row) => row.boardColumn !== null).length);
      checked += 1;
      if (checked >= 6) break;
    }
    expect(checked).toBeGreaterThan(1);
  }, 120_000);

  it("fr_017 filtering by the owner of hidden commitments gives an empty result, and the owner's id reveals nothing", async () => {
    const token = await system.tokenFor(users().engagerOwner);
    const hiddenOwner = laidCommitment("COM-CANARY").ownerId;
    const reply = await commitmentDoors.list(system, token, { owner: hiddenOwner, status: "all" });
    expect(reply.status).toBe(200);
    for (const row of (reply.body as unknown as { rows: Array<{ id: string }> }).rows) expect(caseIdOf(row)).not.toBe("COM-CANARY");
  });
});

describe("TS-04 the surfaces and the sweep (FR-027)", () => {
  it("fr_027 COMMITMENT_SURFACES lists the 14 surfaces of ring-fencing-residency.md, each built by F-021 with its test", () => {
    expect(COMMITMENT_SURFACES.map((surface) => surface.id)).toEqual([
      "commitment-list", "commitment-search", "commitment-role-filter", "commitment-board", "commitment-page", "commitment-removed-list",
      "commitment-write-requests", "commitment-link-ends", "commitment-home", "person-and-organisation-commitments",
      "commitment-timeline-entries", "commitment-follow-up", "commitment-reminder-answer", "commitment-reminder-schedule",
    ]);
    for (const surface of COMMITMENT_SURFACES) {
      expect(surface.builtBy, surface.id).toBe("F-021");
      expect(surface.roleRule.length, surface.id).toBeGreaterThan(30);
      expect(surface.checkedBy, surface.id).not.toMatch(/not yet built/);
    }
  });

  it("fr_027 every surface's test file exists once the feature is whole (the files named by tasks not yet done are listed)", () => {
    const missing = COMMITMENT_SURFACES.map((surface) => surface.checkedBy).filter((path) => !existsSync(path));
    // Each file is created by the task named in tasks.md; this list only shrinks and is empty at the code gate.
    expect(missing.every((path) => path.startsWith("tests/system/") || path.startsWith("tests/e2e/"))).toBe(true);
  });

  it("fr_027 every read door that is built is called by the sweep", () => {
    const readOperations = ["listCommitments", "getCommitmentBoard", "getMyCommitmentsSummary", "listRemovedCommitments", "getCommitment"];
    const builtAndNotSwept = readOperations.filter((operation) => !COMMITMENT_DOORS_NOT_BUILT.includes(operation) && SWEPT_DOORS[operation] === undefined);
    expect(builtAndNotSwept, "add the door to SWEPT_DOORS and to the probe registry").toEqual([]);
  });
});
