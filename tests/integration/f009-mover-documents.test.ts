// T039 (FR-005, FS-ACC-07; TS-F009-MOV-02): a mover's documents follow the new scope as records do. The document store
// answers as the documents mock does on a delegated token that still holds the old scope, so only the backend's check
// on the confirmed groups stands between the mover and the old scope's documents (research R-10). A refused direct
// link gets `not_found`, the same as a document that does not exist. The world: tests/support/f009-documents-world.ts.
import { afterEach, describe, expect, it } from "vitest";
import { answerKeyEntry, changesOfKind, startChangeWorld, type ChangeWorld } from "../support/f009-change-world";
import { documentReach, documentsFor, StaleTokenDocumentStore } from "../support/f009-documents-world";

const MOVERS = changesOfKind("mover");

let world: ChangeWorld | undefined;
afterEach(async () => { await world?.close(); world = undefined; });

describe("TS-F009-MOV-02 FR-005 documents follow the mover", () => {
  for (const mover of MOVERS) {
    it(`TS-F009-MOV-02 FS-ACC-07 ${mover.changeId}: after the next read, 0 old-scope documents listed, 404 by direct link, new scope as the answer key says`, async () => {
      world = await startChangeWorld({ changes: [mover] });
      world.at(0);
      expect((await world.pickup.runNow()).kind).toBe("succeeded");
      const store = new StaleTokenDocumentStore();
      const user = mover.directoryObjectId;
      const expected = answerKeyEntry(mover.changeId);
      const before = expected.expectedBefore;
      const after = expected.expectedAfterHour!;
      const oldScopes = before.scopes.filter((scope) => !after.scopes.includes(scope));

      const beforeReach = await documentReach(world, store, world.tokenFor(user));
      expect(beforeReach.opened).toEqual(store.idsIn(before.scopes, before.clearance));

      world.at(5);
      await world.playThenRead(mover);
      world.at(16);
      const newToken = world.tokenFor(user);
      const callsBefore = store.calls.length;
      const reach = await documentReach(world, store, newToken);
      const oldIds = store.idsIn(oldScopes);
      for (const route of ["listed", "opened", "downloaded"] as const) {
        expect(reach[route].filter((id) => oldIds.includes(id)), route).toEqual([]);
        expect(reach[route], route).toEqual(store.idsIn(after.scopes, after.clearance));
      }
      // Each refused direct link answers as a missing document does.
      expect(new Set(reach.refusals)).toEqual(new Set(["not_found"]));
      // Nothing about an old-scope folder was asked of the store: a list there is refused before CON-05.
      const listCalls = store.calls.slice(callsBefore).filter((call) => call.operation === "listDocuments");
      expect(listCalls).toHaveLength(store.idsIn(after.scopes, after.clearance).length);
    });
  }

  it("TS-F009-MOV-02 FR-005 the old token after the next read is refused before the gateway: 0 CON-05 calls", async () => {
    const mover = MOVERS[0];
    world = await startChangeWorld({ changes: [mover] });
    world.at(0);
    expect((await world.pickup.runNow()).kind).toBe("succeeded");
    const store = new StaleTokenDocumentStore();
    const oldToken = world.tokenFor(mover.directoryObjectId);
    world.at(5);
    await world.playThenRead(mover);
    expect(await documentsFor(world, store, oldToken)).toMatchObject({ refused: { status: 401, reason: "token_predates_change" } });
    expect(store.calls).toEqual([]);
  });
});
