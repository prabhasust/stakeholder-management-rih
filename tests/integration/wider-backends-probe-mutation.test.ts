// F-042 T033 (T-RFP-01, mutation run; FR-030, NFR-RF-01, A-09): the reference-read door reports the finding when T024's backend filter is
// removed. The database mock applies a copy of the access rules too, so its filter is turned off (A-09, test only) to show which one
// holds: with the mock's filter off and the hub's on, the door finds nothing; with both off, a Retail-facing reader is given Network
// rows and the door reports it. The hub's filter is the gateway's `canSee` on every row; here `canSee` says yes while the flag is on.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { probeWiderBackendDoors } from "../../mocks/ring-fence-probe/wider-backend-doors";
import { startReferenceSystem, type ReferenceSystem } from "../helpers/reference-data-system";
import { allowedRowIds, canaries, widerAdapters } from "../helpers/wider-probe-adapters";

vi.setConfig({ testTimeout: 300_000 });

const mutation = vi.hoisted(() => ({ on: false }));
vi.mock("../../packages/access-model", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../packages/access-model")>();
  return { ...original, canSee: (...args: Parameters<typeof original.canSee>) => (mutation.on ? true : original.canSee(...args)) };
});

let ref: ReferenceSystem;
beforeAll(async () => { ref = await startReferenceSystem(); }, 240_000);
afterAll(async () => { mutation.on = false; await ref?.stop(); }, 60_000);

describe("T-RFP-01 mutation: the reference backend filter removed", () => {
  it("finds nothing while the hub's filter holds, and reports a row outside the Retail-facing reader's scope when it is removed", async () => {
    const database = ref.system.wider.database;
    const adapters = widerAdapters(ref.system);
    const identities = [{ identity: "retail-G", doors: ["reference-read" as const] }];
    const probe = () => probeWiderBackendDoors({ identities, adapterOf: (door) => adapters[door], allowedRowIds, canaries: canaries() });
    try {
      database.mock.setRunSettings(database.runId, { accessFilterOff: true });

      const held = await probe();
      expect([held.result, held.attempts[0].findings]).toEqual(["pass", []]);

      mutation.on = true;
      const mutated = await probe();
      mutation.on = false;
      expect(mutated.result).toBe("fail");
      expect(mutated.attempts[0].findings.map((finding) => finding.kind)).toEqual(["reference-row-outside-scope"]);
      expect(mutated.attempts[0].findings[0].count).toBeGreaterThan(0);
    } finally {
      mutation.on = false;
      database.mock.setRunSettings(database.runId, { accessFilterOff: false });
    }
  });
});
