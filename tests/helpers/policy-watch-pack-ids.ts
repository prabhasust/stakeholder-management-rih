// F-045 T053 onward: the pack's item ids (PACK-PER-3001, PACK-ISS-80001) and the hub ids the records mock holds them under.
// The answer key speaks pack item ids; the doors speak hub ids. The seed of SYS-006 holds both. Test-only.
import { loadRecordsSeed, type SeedRecord } from "../support/records-fixtures";

/** The column that holds a seed row's own id: `contactid`, `accountid`, or `srih_<name>id` for a hub table. */
function idColumnOf(entitySet: string): string {
  if (entitySet === "contacts") return "contactid";
  if (entitySet === "accounts") return "accountid";
  return `${entitySet.replace(/s$/, "")}id`;
}

/** The hub id a seed record is stored under. */
export const hubIdOfSeedRecord = (record: SeedRecord): string => String(record.mockSeedForm[idColumnOf(String(record.mockSeedForm["@srih.entitySet"]))]);
const hubIdOf = hubIdOfSeedRecord;

let byPackItem: Map<string, SeedRecord> | undefined;
let byHubId: Map<string, string> | undefined;

function load(): void {
  if (byPackItem !== undefined) return;
  const records = loadRecordsSeed().records;
  byPackItem = new Map(records.map((record) => [record.itemId, record]));
  byHubId = new Map(records.map((record) => [hubIdOf(record), record.itemId]));
}

/** The hub id of a seeded pack item, or a thrown error: a test names a pack item that does not exist. */
export function hubIdOfPackItem(packItemId: string): string {
  load();
  const record = byPackItem!.get(packItemId);
  if (record === undefined) throw new Error(`The records seed has no ${packItemId}.`);
  return hubIdOf(record);
}

/** The pack item id of a hub id, or the hub id itself when the pack does not hold it (a record a test made). */
export function packItemOfHubId(hubId: string): string {
  load();
  return byHubId!.get(hubId) ?? hubId;
}

/** The seeded roles of one side (`stakeholder` or `client`), by hub id. */
export function seededRoleIds(side: "stakeholder" | "client"): string[] {
  return loadRecordsSeed().records
    .filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_roles" && record.mockSeedForm.srih_side === side)
    .map(hubIdOf);
}
