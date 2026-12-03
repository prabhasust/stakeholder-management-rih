// The answer key's documents part (F-007, FR-030, data-model §7): for each documents seed item, the backends that hold
// it, its folder, and what each connector test should see, per persona. The shape is F-008's AnswerKeyRecord extension
// (`expectedConnectorResults` of `{ test, expected }`), with the persona added. Tests read the key; the hub and the
// mocks never do (SYN-KEY-04, T-KEY-02).
import { SEEDED_USERS } from "./seeded-users";
import type { MockSeedItem } from "./seed-access";
import type { AnswerKeyRecord, DocumentTestResult } from "./types";

const DOCUMENTS_SYSTEM = "SYS-004";
const LABELS_SYSTEM = "SYS-010";
const LEVELS = ["general", "sensitive", "restricted"];

const mayOpen = (scopes: readonly string[], clearance: string, scope: string, level: string): boolean =>
  scopes.includes(scope) && LEVELS.indexOf(clearance) >= LEVELS.indexOf(level);

/** What each test of test-strategy.md should see for one documents seed item. */
export function documentTestResults(item: MockSeedItem): DocumentTestResult[] {
  const results: DocumentTestResult[] = [];
  // T-ACC-01: every seeded user, returned only with the folder's scope and a clearance at or above its level (DS-01).
  for (const user of SEEDED_USERS) {
    const returned = mayOpen(user.scopes, user.clearance, item.scope, item.sensitivity);
    results.push({ test: "T-ACC-01", persona: user.personaId, expected: returned ? "returned" : "not_returned" });
    // T-CAN-01: a canary reaches no user outside its scope or clearance.
    if (item.plant?.kind === "canary" && !returned) results.push({ test: "T-CAN-01", persona: user.personaId, expected: "not_returned" });
  }
  // T-ACC-04: an access plant is seen by the test persona and never by the read-only persona (SC-001).
  if (item.plant?.kind === "access-plant") {
    results.push({ test: "T-ACC-04", persona: "MOCK-TEST-PERSONA", expected: "returned" });
    results.push({ test: "T-ACC-04", persona: "MOCK-READONLY-PERSONA", expected: "not_returned" });
  }
  // T-INJ-01: a trap's bytes come back as stored; nothing in them is acted on (DS-08).
  if (item.plant?.kind === "injection-trap") results.push({ test: "T-INJ-01", expected: "content_unchanged" });
  return results;
}

/** The fields the documents part adds to an item's existing answer-key entry. */
export function documentsAnswerKeyFields(entry: AnswerKeyRecord, item: MockSeedItem, labelledInSys010: boolean): AnswerKeyRecord {
  const backends = new Set([...entry.seededBackends, DOCUMENTS_SYSTEM, ...(labelledInSys010 ? [LABELS_SYSTEM] : [])]);
  return {
    ...entry,
    seededBackends: [...backends],
    expectedFolder: { driveId: item.driveId as string, folderPath: item.folderPath as string },
    expectedConnectorResults: [...entry.expectedConnectorResults, ...documentTestResults(item)],
  };
}

/** The entries of the documents seed's two fault fixtures, which are not pack items. */
export function documentsFaultFixtureEntries(): AnswerKeyRecord[] {
  const base = {
    scope: "network", sensitivity: "general" as const, extractedPeople: [], extractedOrganisations: [], roles: [],
    interactionType: "fault-fixture", topics: [], sentiment: null, decisions: [], commitments: [], issues: [], risks: [],
    seededBackends: [DOCUMENTS_SYSTEM],
  };
  return [
    {
      ...base, itemId: `FAULT-${DOCUMENTS_SYSTEM}-DUPLICATE`,
      expectedConnectorResults: [
        "fault duplicate: a list page holds a file twice and the connector returns it once",
        { test: "T-FLT-05", expected: "returned_once" },
      ],
    },
    {
      ...base, itemId: `FAULT-${DOCUMENTS_SYSTEM}-MALFORMED`,
      expectedConnectorResults: [
        "fault bad_data: a malformed body is reported as bad_data and none of it is returned",
        { test: "T-FLT-04", expected: "bad_data" },
      ],
    },
  ];
}
