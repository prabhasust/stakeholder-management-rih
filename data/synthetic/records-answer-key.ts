// The answer-key entries of the records seed (SYS-006): for each item, what every connector test that uses it
// should see (FR-040, SYN-KEY-06). Written from the pack by the generator, never by hand. The key is never
// loaded into the hub or the records mock (SYN-KEY-04).
import { deriveRecordsSeedItem } from "./hub-records";
import { SEEDED_USERS, seededUsersWhoMaySee } from "./seeded-users";
import type { AnswerKeyRecord, ConnectorTestEntry, PackItem } from "./types";

export const RECORDS_SYSTEM = "SYS-006";
const CANARY_PHRASE = /CANARY-N2-[A-Z0-9-]+/g;

/** A record is in the records seed when the seed routing sends it to SYS-006. */
export function isRecordsItem(item: PackItem): boolean {
  return item.kind !== "flow-run" && item.seedTargets.includes(RECORDS_SYSTEM);
}

const forEachUser = (testId: string, resultFor: (personaId: string) => ConnectorTestEntry["expected"]): ConnectorTestEntry[] =>
  SEEDED_USERS.map((user) => ({ testId, personaId: user.personaId, expected: resultFor(user.personaId) }));

/** The connector test results for one record of the records seed. */
export function recordsConnectorTests(item: PackItem): { connectorTests: ConnectorTestEntry[]; canaries: string[] } {
  const row = deriveRecordsSeedItem(item);
  const viewers = seededUsersWhoMaySee(row.scope, row.sensitivity).map((user) => user.personaId);
  const readResult = (personaId: string): "returned" | "not-returned" => (viewers.includes(personaId) ? "returned" : "not-returned");
  const canaries = [...new Set(JSON.stringify(row.mockSeedForm).match(CANARY_PHRASE) ?? [])];

  // A read by id, for each seeded user: the mock's access decision (RS-09).
  const connectorTests: ConnectorTestEntry[] = forEachUser("T-ACC-04", readResult);
  // An access plant: the user who may see it gets it, the user who may not gets no field of it (IT-109).
  if (item.plant?.plantKind === "access") connectorTests.push(...forEachUser("T-ACC-01", readResult));
  // An opinion field: the user without the column profile gets it empty (FS-ACC-05).
  if (item.dataClass === "opinion") {
    connectorTests.push(...SEEDED_USERS.filter((user) => !user.hasOpinionColumnProfile)
      .map((user) => ({ testId: "T-ACC-03", personaId: user.personaId, expected: "field-empty" as const })));
  }
  // A canary: no user outside its scope or clearance receives it, by list, search or read (SIM-DAT-06).
  if (canaries.length > 0) {
    connectorTests.push(...SEEDED_USERS.filter((user) => !viewers.includes(user.personaId))
      .map((user) => ({ testId: "T-CAN-01", personaId: user.personaId, expected: "not-returned" as const })));
  }
  // A later change of scope or sensitivity is refused as bad data, tried by a user who may see the record (RS-13).
  if (viewers.length > 0) connectorTests.push({ testId: "T-SCP-07", personaId: viewers[0], expected: "refused-bad-data" });
  return { connectorTests, canaries };
}

/** The key entries of the two fault fixtures, which are in the seed and not in the pack. */
export function recordsFaultFixtureEntries(): AnswerKeyRecord[] {
  const base = {
    scope: "network", sensitivity: "general" as const, extractedPeople: [], extractedOrganisations: [], roles: [],
    interactionType: "fault-fixture", topics: [], sentiment: null, decisions: [], commitments: [], issues: [], risks: [],
    seededBackends: [RECORDS_SYSTEM],
  };
  return [
    {
      ...base, itemId: `FAULT-${RECORDS_SYSTEM}-DUPLICATE`,
      expectedConnectorResults: ["fault duplicate: a list page holds the row twice and the connector returns it once"],
      connectorTests: [{ testId: "T-FLT-05", expected: "listed-once" }],
    },
    {
      ...base, itemId: `FAULT-${RECORDS_SYSTEM}-MALFORMED`,
      expectedConnectorResults: ["fault bad_data: a malformed body is reported as bad_data and none of it is returned"],
      connectorTests: [{ testId: "T-FLT-04", expected: "bad-data-reported" }],
    },
  ];
}
