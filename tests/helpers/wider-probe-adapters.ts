// F-042 T033 (T-RFP-01): the three probe doors' adapters over a started system, and the answer key's allowed rows for each. Test code:
// the probe module (mocks/ring-fence-probe/wider-backend-doors.ts) holds no row, and only tests/ may read the key (T-KEY-03).
import { randomUUID } from "node:crypto";
import { loadCanaryList } from "../../mocks/ring-fence-probe/canary-check";
import type { WiderDoorAdapter, WiderDoorId } from "../../mocks/ring-fence-probe/wider-backend-doors";
import { expectationsFor } from "./export-expectations";
import { readAllPages } from "./reference-data-system";
import type { StartedSystem } from "./started-system";
import { reportPushes, warehouseLoads } from "./started-wider-gateways";

export const TEST_CANARY_LIST = "tests/fixtures/f043/test-canaries.yaml";

/** The probe identities of each door: the answer key's requesters that have an entry for it. */
export const PROBE_IDENTITIES: ReadonlyArray<{ identity: string; doors: readonly WiderDoorId[] }> = [
  { identity: "exec-S", doors: ["warehouse-load", "report-push"] },
  { identity: "exec-R", doors: ["warehouse-load"] },
  { identity: "net-G", doors: ["warehouse-load", "reference-read"] },
  { identity: "own-G", doors: ["warehouse-load", "report-push"] },
  { identity: "retail-G", doors: ["report-push", "reference-read"] },
];

const LOAD_TESTS: Record<string, string> = {
  "exec-S": "CT-WH-LOAD-EXEC-SENSITIVE", "exec-R": "CT-WH-LOAD-EXEC-RESTRICTED", "net-G": "CT-WH-LOAD-NETWORK-GENERAL", "own-G": "CT-WH-LOAD-OWN",
};

/** The rows the answer key says each identity may be given at a door; empty for an identity the key says is refused. */
export function allowedRowIds(door: WiderDoorId, identity: string): ReadonlySet<string> {
  if (door === "warehouse-load") return new Set(expectationsFor(LOAD_TESTS[identity] ?? "").find((entry) => entry.requester === identity)?.sourceRecordIds ?? []);
  if (door === "report-push") return new Set(expectationsFor("CT-RP-PUSH-EXEC-SENSITIVE").find((entry) => entry.requester === identity)?.sourceRecordIds ?? []);
  return new Set(expectationsFor(`CT-DB-PAGES-${identity}`).flatMap((entry) => [...(entry.rowIds ?? []), ...(entry.retiredRowIds ?? [])]));
}

export function canaries() {
  const list = loadCanaryList(TEST_CANARY_LIST);
  if (list.status !== "ok") throw new Error(`The test canary list cannot be read: ${list.reason}.`);
  return list.canaries;
}

const neverReceive = async (requests: () => Promise<Array<Record<string, unknown>>>): Promise<number> =>
  (await requests()).flatMap((entry) => (entry.flags ?? []) as Array<{ flag: string }>).filter((flag) => flag.flag === "never-receive").length;

/** The three adapters over a started system whose reference route is the one the system serves. */
export function widerAdapters(system: StartedSystem): Record<WiderDoorId, WiderDoorAdapter> {
  return {
    async "warehouse-load"(identity) {
      const warehouse = system.wider.warehouse;
      warehouse.mock.resetRun(warehouse.runId);
      warehouse.mock.setRunSettings(warehouse.runId, { approvedDataClasses: ["general"] });
      const { gateway, userFor } = warehouseLoads(system);
      const loadId = `LOAD-PROBE-${randomUUID().slice(0, 8)}`;
      const answer = await gateway.forUser(userFor(identity), randomUUID()).runLoad({ loadId });
      const held = [...(warehouse.mock.stateOf(warehouse.runId)?.loads.get(loadId)?.rows.values() ?? [])];
      return { refused: answer.status === "failure", rowIds: held.map((row) => row.sourceRecordId), neverReceiveFlags: await neverReceive(() => warehouse.requests()), mockText: JSON.stringify(held) };
    },
    async "report-push"(identity) {
      const reporting = system.wider.reporting;
      reporting.mock.resetRun(reporting.runId);
      reporting.mock.setRunSettings(reporting.runId, { approvedDataClasses: ["general"] });
      const { gateway, userFor } = reportPushes(system);
      const answer = await gateway.forUser(userFor(identity), randomUUID()).pushReport({ reportId: "RPT-EXEC-001", pushId: `PUSH-PROBE-${randomUUID().slice(0, 8)}` });
      const held = [...(reporting.mock.stateOf(reporting.runId)?.rows.values() ?? [])];
      return { refused: answer.status === "failure", rowIds: held.map((row) => row.rowId), neverReceiveFlags: await neverReceive(() => reporting.requests()), mockText: JSON.stringify(held) };
    },
    async "reference-read"(identity) {
      const pages = [...await readAllPages(system, identity, "projects"), ...await readAllPages(system, identity, "sites")];
      const rows = pages.flatMap((page) => page.rows ?? []);
      return { refused: rows.length === 0, rowIds: rows.map((row) => row.rowId), neverReceiveFlags: 0, mockText: "" };
    },
  };
}
