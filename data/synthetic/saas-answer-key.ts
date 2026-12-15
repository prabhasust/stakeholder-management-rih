// What each F-041 test should see for each SaaS seed item (data-model §9). The answer key is never loaded by the hub
// or a mock (SYN-KEY-04). The results are under `saasTests` because commitments already carry a `connectorTests` list
// for the records seed.
import { isFaultFixture } from "./derive-seeds";
import { SAAS_TARGET, isSaasEventItem } from "./saas-items";
import type { MockSeed, MockSeedItem } from "./seed-access";
import type { AnswerKeyRecord } from "./types";

export interface SaasAnswerKeyFields {
  seededInto: string[];
  saasTests: Record<string, unknown>;
}

function recordTests(): Record<string, unknown> {
  return {
    "T-SEND-01": "refused no_class_approved",
    "T-DCF-01": { arrives: ["title", "date"], dropped: ["linkedStakeholderRef"] },
    "T-READ-01": "returned_once",
  };
}

/** In an out-of-order pair the newer change wins, whichever arrives first. */
function eventTests(event: MockSeedItem, events: readonly MockSeedItem[]): Record<string, unknown> {
  const olderThan = event.mockSeedForm.outOfOrderPairOf as string | undefined;
  const isPaired = olderThan !== undefined || events.some((other) => other.mockSeedForm.outOfOrderPairOf === event.itemId);
  return {
    "T-WH-01": "processed",
    "T-WH-02": "401, no outcome",
    "T-WH-03": "401, no outcome",
    "T-WH-05": "one outcome",
    ...(isPaired ? { "T-WH-06": { winner: olderThan ?? event.itemId, result: olderThan ? "superseded" : "processed" } } : {}),
  };
}

function testsFor(item: MockSeedItem, events: readonly MockSeedItem[]): Record<string, unknown> {
  if (isFaultFixture(item)) return item.mockSeedForm.fault === "duplicate" ? { "T-FLT-05": "returned_once" } : { "T-FLT-04": "bad_data" };
  if (isSaasEventItem(item)) return eventTests(item, events);
  return item.itemId.startsWith("PLANT-FILTER-") ? { "T-DCF-02": "never_arrives" } : recordTests();
}

/** Adds the SaaS results to the entries of the seed's items, and an entry for each of the two fault fixtures. */
export function addSaasAnswerKey<Entry extends { itemId?: string }>(
  answerKey: readonly Entry[], seeds: readonly MockSeed[],
): Array<Entry | (Entry & SaasAnswerKeyFields) | (AnswerKeyRecord & SaasAnswerKeyFields)> {
  const seed = seeds.find((candidate) => candidate.targetSysId === SAAS_TARGET);
  if (!seed) return [...answerKey];
  const events = seed.records.filter((record) => isSaasEventItem(record) && !isFaultFixture(record));
  const fieldsOf = (item: MockSeedItem): SaasAnswerKeyFields => ({ seededInto: [SAAS_TARGET], saasTests: testsFor(item, events) });
  const items = new Map(seed.records.map((record) => [record.itemId, record]));
  const entries = answerKey.map((entry) => {
    const item = entry.itemId === undefined ? undefined : items.get(entry.itemId);
    return item ? { ...entry, ...fieldsOf(item) } : entry;
  });
  return [...entries, ...seed.records.filter(isFaultFixture).map((item) => ({ ...faultEntry(item), ...fieldsOf(item) }))];
}

/** A fault fixture is not a pack item, so its entry holds no extracted facts. */
function faultEntry(item: MockSeedItem): AnswerKeyRecord {
  return {
    itemId: item.itemId, scope: item.scope, sensitivity: item.sensitivity, extractedPeople: [], extractedOrganisations: [],
    roles: [], interactionType: "fault-fixture", topics: [], sentiment: null, decisions: [], commitments: [], issues: [],
    risks: [], seededBackends: [SAAS_TARGET], expectedConnectorResults: [],
  };
}
