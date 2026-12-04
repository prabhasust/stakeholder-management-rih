// T027 (FR-005, FR-009, FS-ACC-03, FS-DM-08, NFR-DAT-09, NFR-RF-01): a mover sees only the new team scope from the
// next directory read, and nothing about any record changes. Records are reached by list, search and direct link
// through F-006's records path on the groups the backend confirmed (tests/support/f009-change-world.ts). The movers,
// their groups and what they must see come from the change records and the answer key. Simulated time.
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { createRequestContext } from "../../connectors/shared/request-context";
import {
  answerKeyEntry, changesOfKind, recordsVisibleTo, startChangeWorld, type ChangeRecord, type ChangeWorld,
} from "../support/f009-change-world";

const MOVERS = changesOfKind("mover");
const SCOPE_REMOVAL = changesOfKind("scope_removal")[0];
/** A bystander whose access no change here touches: the clearance-gain user before their own change. */
const BYSTANDER = changesOfKind("clearance_gain")[0];

let world: ChangeWorld | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

async function startWith(changes: ChangeRecord[], recordOwners?: string[]): Promise<ChangeWorld> {
  world = await startChangeWorld({ changes, recordOwners });
  world.at(0);
  expect((await world.pickup.runNow()).kind).toBe("succeeded");
  return world;
}

/** The ids of the placed records in these scopes. */
const idsInScopes = (started: ChangeWorld, scopes: readonly string[]) =>
  started.records.filter((record) => scopes.includes(record.scope)).map((record) => record.id);

describe("TS-F009-MOV-01 FR-005 both movers see only the new scope after the next read", () => {
  for (const mover of MOVERS) {
    it(`TS-F009-MOV-01 FR-005 ${mover.changeId}: 0 old-scope records by list, search and direct link; new-scope records as the answer key says`, async () => {
      const started = await startWith([mover]);
      const user = mover.directoryObjectId;
      const expected = answerKeyEntry(mover.changeId);
      const oldScopes = expected.expectedBefore.scopes.filter((scope) => !expected.expectedAfterHour!.scopes.includes(scope));
      expect(oldScopes.length).toBeGreaterThan(0);

      const oldToken = started.tokenFor(user);
      const before = await started.reach(oldToken);
      expect(before.opened).toEqual(recordsVisibleTo(started.records, expected.expectedBefore));

      started.at(5);
      await started.playThenRead(mover);
      started.at(16);
      // The old token lacks the new scope's group, which the directory added after it was issued: refresh once.
      const stale = await started.reach(oldToken);
      expect(stale.refused).toMatchObject({ status: 401, reason: "token_predates_change" });
      expect(stale).toMatchObject({ listed: [], found: [], opened: [] });

      const after = await started.reach(started.tokenFor(user));
      const oldScopeIds = idsInScopes(started, oldScopes);
      for (const route of ["listed", "found", "opened"] as const) {
        expect(after[route].filter((id) => oldScopeIds.includes(id)), route).toEqual([]);
        expect(after[route], route).toEqual(recordsVisibleTo(started.records, expected.expectedAfterHour!));
      }
      expect(after.opened.length).toBeGreaterThan(0);
    });
  }
});

describe("TS-F009-MOV-03 FR-005 a scope removal narrows at once, on the old token", () => {
  it("TS-F009-MOV-03 FR-005 both scopes before; after the next read only the remaining scope, with no new sign-in", async () => {
    const started = await startWith([SCOPE_REMOVAL]);
    const user = SCOPE_REMOVAL.directoryObjectId;
    const expected = answerKeyEntry(SCOPE_REMOVAL.changeId);
    const token = started.tokenFor(user);
    expect(await started.accessSummary(token)).toMatchObject({ scopes: [...expected.expectedBefore.scopes].sort() });
    expect((await started.reach(token)).opened).toEqual(recordsVisibleTo(started.records, expected.expectedBefore));

    started.at(5);
    await started.playThenRead(SCOPE_REMOVAL);
    // A loss needs no refresh: the confirmed groups are the token's groups the directory still holds.
    expect(await started.accessSummary(token)).toMatchObject({ scopes: [...expected.expectedAfterHour!.scopes].sort() });
    const after = await started.reach(token);
    const removed = expected.expectedBefore.scopes.filter((scope) => !expected.expectedAfterHour!.scopes.includes(scope));
    for (const route of ["listed", "found", "opened"] as const) {
      expect(after[route].filter((id) => idsInScopes(started, removed).includes(id)), route).toEqual([]);
      expect(after[route], route).toEqual(recordsVisibleTo(started.records, expected.expectedAfterHour!));
    }
  });
});

describe("TS-F009-MOV-04 FR-009 records of movers and leavers stay as they are", () => {
  it("TS-F009-MOV-04 FR-009 same content hash, history and responsible person; 0 writes; a bystander's results unchanged", async () => {
    const leaver = changesOfKind("leaver_disabled")[0];
    const changes = [...MOVERS, leaver, BYSTANDER];
    const owners = [...MOVERS, leaver].map((change) => change.directoryObjectId);
    const started = await startWith(changes, owners);
    const port = started.accessWorld.store.port();
    // Read straight from the in-memory store, which ignores the caller: the check is on what is stored, not on access.
    const context = { identity: { kind: "signed-in" as const, reference: "f009-mov-04" }, userToken: "test-only-token", requestContext: createRequestContext() };

    /** Every placed record as the store holds it, with its change history, hashed. */
    async function snapshot(): Promise<{ hash: string; owners: string[] }> {
      const stored: unknown[] = [];
      const recordOwners: string[] = [];
      for (const record of started.records) {
        const read = await port.readRecord(context, "interaction", record.id, []);
        if (read.status !== "success") throw new Error(`record ${record.id} could not be read`);
        stored.push(read.value, await port.readChangeHistory(context, "interaction", record.id));
        recordOwners.push(String(read.value.responsiblePerson));
      }
      return { hash: createHash("sha256").update(JSON.stringify(stored)).digest("hex"), owners: recordOwners };
    }

    const bystanderToken = started.tokenFor(BYSTANDER.directoryObjectId);
    const bystanderBefore = await started.reach(bystanderToken);
    const before = await snapshot();

    started.at(5);
    for (const change of [...MOVERS, leaver]) started.directory.apply(change);
    expect((await started.pickup.runNow()).kind).toBe("succeeded");

    const after = await snapshot();
    expect(after.hash).toBe(before.hash);
    expect(after.owners).toEqual(before.owners);
    expect(new Set(after.owners)).toEqual(new Set(owners));
    expect(started.accessWorld.store.writeCalls()).toBe(0);
    expect(await started.reach(bystanderToken)).toEqual(bystanderBefore);
    expect(bystanderBefore.opened.length).toBeGreaterThan(0);
  });
});
