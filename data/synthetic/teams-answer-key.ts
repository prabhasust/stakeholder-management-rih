// F-032 T047 (FR-039; SYN-KEY-04, SYN-KEY-06): the Teams answer key. One entry for each record of the Teams seed (sys-003), naming
// the backend, the recipient and what each connector test should see, to the shape of contracts/teams-answer-key.schema.json.
// Built from the derived seed and the CON-04 plants, never from the mock's or the hub's code, so a defect there cannot hide itself.
// Written to data/synthetic/answer-key/teams-answer-key.json. Tests read it; no mock or hub code does (SYN-KEY-04).
import type { MockSeedItem } from "./seed-access";

export interface TeamsKeyTest { testId: string; expected: string }

export interface TeamsKeyEntry {
  itemId: string;
  backend: "SYS-003";
  /** Absent for the base's plant record (PLANT-ACCESS-007), whose seed form names no recipient. */
  recipient?: string | null;
  connectorTests: TeamsKeyTest[];
  plant?: { mayView: string; mayNotView: string; expected: string };
  fault?: { fault: "duplicate" | "malformed"; expectedError: "duplicate" | "bad_data" };
}

export interface TeamsAnswerKey { packVersion: string; entries: TeamsKeyEntry[] }

/** A CON-04 access plant as plants.json holds it: who may see it and one seeded user who may not. */
export interface TeamsPlantFact { itemId: string; visibleTo: string; hiddenFrom: string }

const DUPLICATE_FAULT = "duplicate";

function notificationEntry(record: MockSeedItem): TeamsKeyEntry {
  const words = (record.realInterfaceForm as { previewText: { content: string } }).previewText.content;
  return {
    itemId: record.itemId,
    backend: "SYS-003",
    recipient: record.mockSeedForm.recipient as string,
    connectorTests: [
      { testId: "T-CON-01", expected: `one message to the recipient holding only the words "${words}" and the list link` },
      { testId: "T-MCK-13", expected: "held again after a reset, at its seed time" },
    ],
  };
}

function plantEntry(record: MockSeedItem, plant: TeamsPlantFact): TeamsKeyEntry {
  return {
    itemId: record.itemId,
    backend: "SYS-003",
    // No `recipient`: the base's plant record has none in its seed form, and the key names no recipient the seed does not (T-KEY-01).
    connectorTests: [
      { testId: "T-MCK-09", expected: "no message holds a plant value or any record fact; the in-hub entry is the permitted viewer's only" },
    ],
    plant: {
      mayView: plant.visibleTo,
      mayNotView: plant.hiddenFrom,
      expected: `${plant.visibleTo} sees the record and its in-hub entry; ${plant.hiddenFrom} sees neither, and no entry or count`,
    },
  };
}

function fixtureEntry(record: MockSeedItem): TeamsKeyEntry {
  const fault = record.mockSeedForm.fault as "duplicate" | "malformed";
  const duplicate = fault === DUPLICATE_FAULT;
  return {
    itemId: record.itemId,
    backend: "SYS-003",
    recipient: (record.mockSeedForm.recipient as string | null) ?? null,
    connectorTests: duplicate
      ? [{ testId: "T-CON-08", expected: "two copies at the mock; no de-duplication in the connector or the mock" }]
      : [{ testId: "T-CON-09", expected: "bad_data, and the row is held aside, never reported sent" }],
    fault: { fault, expectedError: duplicate ? "duplicate" : "bad_data" },
  };
}

/** The entries for the Teams seed's records, in the seed's order. */
export function createTeamsAnswerKey(packVersion: string, seedRecords: readonly MockSeedItem[], plants: readonly TeamsPlantFact[]): TeamsAnswerKey {
  const entries = seedRecords.map((record) => {
    if (record.mockSeedForm.fault !== undefined) return fixtureEntry(record);
    // A plant is the CON-04 plant record the pack holds (PLANT-ACCESS-007); everything else is a notification.
    const plant = plants.find((candidate) => candidate.itemId === record.itemId);
    if (plant !== undefined) return plantEntry(record, plant);
    if (record.mockSeedForm.itemKind !== "activity-notification") throw new Error(`pack-check-failed teams-key-unknown-record ${record.itemId}`);
    return notificationEntry(record);
  });
  return { packVersion, entries };
}
