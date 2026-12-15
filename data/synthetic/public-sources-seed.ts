// Turns the F-037 pack items routed to SYS-013 and SYS-023 into seed records, and adds each seed's two fault fixtures
// (FR-025, SYN-SEED-04; data-model sections 2 and 3). A record holds exactly the fields of
// `contracts/public-sources-seed.schema.json`: no `dataClass`, and the viewer is the reading connector's service identity.
import { FEEDS_VIEWER, PORTAL_VIEWER } from "./public-sources-items";
import type { MockSeedItem } from "./seed-access";
import type { PackItem } from "./types";

export const FEEDS_TARGET = "SYS-013";
export const PORTAL_TARGET = "SYS-023";

const VIEWER_OF_TARGET: Record<string, string> = { [FEEDS_TARGET]: FEEDS_VIEWER, [PORTAL_TARGET]: PORTAL_VIEWER };

/** True for the two public-source seeds. */
export const isPublicSourcesTarget = (sysId: string): boolean => sysId in VIEWER_OF_TARGET;

/** An unfinished JSON text, carried as a string so the reply that holds it still parses (feeds mock specification). */
const UNFINISHED_JSON = "{\"unfinished\": [1, 2";

function seedRecordOf(item: PackItem): MockSeedItem {
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: item.responsiblePersonId as string,
    permittedViewers: item.permittedViewers,
    dateOffset: item.dateOffsetDays,
    realInterfaceForm: item.realInterfaceForm,
    mockSeedForm: item.mockSeedForm,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true,
    sentiment: null,
  };
}

/**
 * The two fault fixtures of one seed. Both take the access values of data-model section 3 (A-06): Network, General,
 * the data steward and the reading connector's identity. The feeds duplicate also names the consultation that the
 * policy reads repeat (`duplicateOfPolicy`).
 */
function faultFixtures(sysId: string, records: readonly MockSeedItem[], dataStewardId: string): MockSeedItem[] {
  const original = records[0];
  const duplicateId = `FAULT-${sysId}-DUPLICATE`;
  const malformedId = `FAULT-${sysId}-MALFORMED`;
  const access = { scope: "network", sensitivity: "general" as const, responsiblePersonId: dataStewardId, permittedViewers: [VIEWER_OF_TARGET[sysId]] };
  const repeatedConsultation = records.find((record) => record.itemId.startsWith("PACK-ITEM-73"));
  const duplicateFields = {
    faultFixtureId: duplicateId, fault: "duplicate", duplicateOf: original.itemId,
    ...(sysId === FEEDS_TARGET && repeatedConsultation ? { duplicateOfPolicy: repeatedConsultation.itemId } : {}),
  };
  const duplicate: MockSeedItem = {
    ...structuredClone(original), ...access, itemId: duplicateId,
    mockSeedForm: { ...structuredClone(original.mockSeedForm), ...duplicateFields },
  };
  const malformed: MockSeedItem = {
    ...access, itemId: malformedId, dateOffset: 0, rebasingRuleId: "rebasing-t", simulatedMarking: true, sentiment: null,
    realInterfaceForm: {}, mockSeedForm: { faultFixtureId: malformedId, fault: "malformed", payload: UNFINISHED_JSON },
  };
  return [duplicate, malformed];
}

/** The records of a public-source seed: its routed items in order, then the two fault fixtures. */
export function derivePublicSourcesRecords(sysId: string, targetItems: readonly PackItem[], allItems: readonly PackItem[]): MockSeedItem[] {
  const records = targetItems.map(seedRecordOf);
  // Every public item is the data steward's (DEC-F037-17); the first directory change names the steward for both seeds.
  const dataStewardId = allItems.find((item) => item.kind === "directory-change")?.responsiblePersonId;
  if (dataStewardId === undefined) throw new Error(`pack-check-failed public-sources-seed ${sysId}`);
  return [...records, ...faultFixtures(sysId, records, dataStewardId)];
}
