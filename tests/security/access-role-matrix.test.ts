// T040 (T-ACT-02, SC-001; FR-003, FR-004, FR-006, FS-ACC-02, NFR-SEC-A03, NFR-SEC-D05): for every actionOutcomes row
// of the access answer key, the matching AccessControlledRecords operation, called as that seeded user, gives the
// expected outcome: 100% agree and no refused row succeeds. The store is an in-memory stand-in that holds one record
// shaped for the row (its scope one the user holds, its owner, status and author as the row's qualifier says), so the
// result is the BFF's own decision, which must be made before any store call. A refused export returns no rows and
// writes a refused entry (Story 1 scenario 5).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tableOfEntitySet } from "../../connectors/record-store/mapping";
import type { TableName } from "../../packages/canonical-model/types";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { accessCallerFor, AccessWorld } from "../support/access-world";

interface Row { hubUserId: string; action: string; kind: string; kindClass: string; qualifier?: string; expected: "allowed" | "refused"; receipt?: string }

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { actionOutcomes: Row[] };
};
const userOf = new Map(key.seededHubUsers.map((user) => [user.hubUserId, user]));
const OTHER_USER = "0e5a1000-0000-5000-8000-0000000000aa";

/** A store table for an entity set, or undefined for the kinds no store table holds (job actions, run history). */
function tableOf(kind: string): TableName | undefined {
  try {
    return kind === "srih_accesslogentry" ? undefined : tableOfEntitySet(kind);
  } catch {
    return undefined;
  }
}

/** The record a row is about: visible to the user, owned, in review or drafted as its qualifier says. */
function recordFor(row: Row, user: SeededHubUserEntry) {
  return {
    scope: user.scopes[0] ?? "hub-wide",
    sensitivity: "general",
    responsiblePerson: row.qualifier === "own" || row.qualifier === "owned-stakeholder" ? user.hubUserId : OTHER_USER,
    // F-016 CR-F016-02 A: another user's draft interaction is missing to everyone, so the rows of an interaction, which
    // are about the role's right, are shaped as a confirmed one. The draft rule is tested in access-interaction-drafts.
    status: row.qualifier === "in-review" ? "in-review" : (row.kind === "srih_interactions" ? "confirmed" : "draft"),
    submittedBy: row.qualifier === "own-draft" ? user.hubUserId : OTHER_USER,
    // F-014 CR-F014-06: the data steward's confirm right is about an unverified stakeholder.
    ...(row.qualifier === "unverified-stakeholder" ? { verified: false } : {}),
  };
}

function putVersionUnderParent(world: AccessWorld, row: Row, user: SeededHubUserEntry): string {
  const shaped = recordFor(row, user);
  const parentId = world.store.put("position", { ...shaped, status: "approved", approver: row.action === "approve" ? user.hubUserId : OTHER_USER });
  // `status: "draft"` is an open version, seen by its audience, so the user is in it: the matrix is about the role's right.
  return world.store.put("position-version", { ...shaped, position: parentId, authors: [row.qualifier === "own-draft" ? user.hubUserId : OTHER_USER], audience: [user.hubUserId] });
}

async function outcomeOf(world: AccessWorld, row: Row): Promise<{ succeeded: boolean; rows?: number }> {
  const user = userOf.get(row.hubUserId)!;
  const table = tableOf(row.kind);
  const records = world.recordsFor(accessCallerFor(user));
  if (!table) return { succeeded: (await records.decideWithoutRecord(row.action as never, row.kindClass as never)).allowed };
  // F-022 CR-F022-01 H: a version has no owner of its own. Its parent position holds the owner and the named approver, so the
  // version is stored under a parent shaped for the row: owned by the user for an `own` row, naming the user for an approve row.
  // Every author is barred from approving, so the own-draft row names the user among the version's authors.
  const id = table === "position-version" ? putVersionUnderParent(world, row, user) : world.store.put(table, recordFor(row, user));
  const version = "1";
  switch (row.action) {
    case "view": return { succeeded: (await records.read(table, id)).status === "success" };
    case "create": return { succeeded: (await records.create(table, recordFor(row, user))).status === "success" };
    case "edit": return { succeeded: (await records.update(table, id, version, { title: "Synthetic change" })).status === "success" };
    case "delete": return { succeeded: (await records.archive(table, id, version)).status === "success" };
    case "approve": return { succeeded: (await records.approve(table, id, version)).status === "success" };
    case "export": {
      const result = await records.exportRows(table, { where: { id } });
      return { succeeded: result.status === "success", rows: result.status === "success" ? result.value.count : 0 };
    }
    default: throw new Error(`no operation for ${row.action}`);
  }
}

describe("T-ACT-02 the role matrix (SC-001)", () => {
  it("gives every actionOutcomes row its expected outcome, and no refused row succeeds", async () => {
    const rows = key.accessExpectations.actionOutcomes;
    expect(rows.length).toBeGreaterThan(1000);
    const disagreements: string[] = [];
    for (const row of rows) {
      const world = new AccessWorld();
      const { succeeded } = await outcomeOf(world, row);
      if (succeeded !== (row.expected === "allowed")) disagreements.push(`${row.hubUserId} ${row.action} ${row.kind} ${row.qualifier ?? ""}: ${succeeded ? "allowed" : "refused"}`);
      if (!succeeded) {
        // Every refusal is logged with the receipt the key names, written by the service identity.
        const refused = world.log.entries.filter((entry) => entry.outcome === "refused");
        if (refused.length !== 1 || refused[0].receipt !== row.receipt || refused[0].actingUser !== row.hubUserId) {
          disagreements.push(`${row.hubUserId} ${row.action} ${row.kind}: refusal entry ${JSON.stringify(refused.map((entry) => entry.receipt))}`);
        }
        // The decision came before the store was asked to change anything: a refusal reaches no write. (A change to
        // an existing record reads its scope, level and owner first, as the user, to decide; contract section 3.)
        if (world.store.writeCalls() > 0) disagreements.push(`${row.hubUserId} ${row.action} ${row.kind}: the store was written`);
      }
    }
    expect(disagreements.slice(0, 20)).toEqual([]);
  }, 300_000);

  it("returns no rows for a refused export, and writes one refused entry (Story 1 scenario 5)", async () => {
    const row = key.accessExpectations.actionOutcomes.find((candidate) => candidate.action === "export" && candidate.kindClass === "business" && candidate.expected === "refused")!;
    // F-033 CR-F033-02 E: the engager's export is a blank cell now, so the refused export row has no "colleague" qualifier.
    expect(row).toBeDefined();
    const world = new AccessWorld();
    const result = await outcomeOf(world, row);
    expect(result).toEqual({ succeeded: false, rows: 0 });
    expect(world.log.entries.filter((entry) => entry.outcome === "refused" && entry.action === "export")).toHaveLength(1);
  });
});
