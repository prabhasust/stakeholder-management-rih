// Test support for F-024's change to the record store (CR-F024-01): the fields of a new Document row and of the two new
// tables that hang from it. Parents, linked records and people come from the pack's records seed, so no test writes a
// hand-made business record that the pack holds.
import { existsSync, readFileSync } from "node:fs";
import type { RecordFields } from "../../connectors/record-store/port";
import { newId, seedRowsOf, twoHubUsers } from "./register-store-harness";

export const DOCUMENT_OWNER = twoHubUsers()[0];
export const HISTORY_TIME = "2026-12-02T01:00:00.000Z";
export const ANSWER_KEY_PATH = "data/synthetic/answer-key/document-answer-key.json";

/** A seeded interaction in the given scope and level: the parent of a test document. */
export function seededInteraction(scope = "network", sensitivity = "general"): { id: string; scope: string; sensitivity: string } {
  const found = seedRowsOf("srih_interactions").find((row) => row.scope === scope && row.sensitivity === sensitivity);
  if (!found) throw new Error(`The records seed holds no ${scope}, ${sensitivity} interaction.`);
  return { id: found.mockSeedForm.srih_interactionid as string, scope: found.scope, sensitivity: found.sensitivity };
}

/** A seeded organisation whose scope or level differs from the given one: a link target that must be refused. */
export function seededOrganisationOtherThan(scope: string, sensitivity: string): string {
  const found = seedRowsOf("accounts").find((row) => row.scope !== scope || row.sensitivity !== sensitivity);
  if (!found) throw new Error("The records seed holds no organisation of another scope or level.");
  return found.mockSeedForm.accountid as string;
}

/** A seeded organisation with this scope and level: a link target that is allowed. */
export function seededOrganisationLike(scope: string, sensitivity: string): string {
  const found = seedRowsOf("accounts").find((row) => row.scope === scope && row.sensitivity === sensitivity);
  if (!found) throw new Error(`The records seed holds no ${scope}, ${sensitivity} organisation.`);
  return found.mockSeedForm.accountid as string;
}

export function seededTopicId(): string {
  const found = seedRowsOf("srih_topics")[0];
  if (!found) throw new Error("The records seed holds no topic.");
  return found.mockSeedForm.srih_topicid as string;
}

/** The fields of a new Document row with the seven F-024 columns, parent set from the given interaction. */
export function newDocumentFields(parent = seededInteraction(), overrides: RecordFields = {}): RecordFields {
  return {
    title: "Contract test letter", url: "https://simulated.example.org/sites/network/letter.docx", driveId: "drive-contract",
    driveItemId: `item-${newId()}`, documentType: "letter", documentDate: "2026-11-20", sensitivityLabel: "General",
    scope: parent.scope, sensitivity: parent.sensitivity, responsiblePerson: DOCUMENT_OWNER,
    parentTable: "srih_interaction", parentRecord: parent.id, retentionLabel: "Retain 7 years", labelState: "applied",
    fileName: "letter.docx", fileSize: 2048, removal: null, ...overrides,
  };
}

export function documentLinkFields(documentId: string, linkedRecord: string, overrides: RecordFields = {}): RecordFields {
  return { document: documentId, linkedTable: "account", linkedRecord, ...overrides };
}

export function documentHistoryFields(documentId: string, overrides: RecordFields = {}): RecordFields {
  return {
    document: documentId, action: "uploaded", field: null, fromValue: null, toValue: null, linkedTable: null, linkedRecord: null,
    actedBy: DOCUMENT_OWNER, actedOn: HISTORY_TIME, ...overrides,
  };
}

interface SeededBackendEntry {
  caseId: string;
  backends: string[];
  expectedConnectorResults: Array<{ connector: string; operation: string; result: string }>;
}

/** The answer key's `seededBackends` entries, or a thrown error naming the missing file (the key is built at T018 and T020). */
export function documentAnswerKeySeededBackends(): SeededBackendEntry[] {
  if (!existsSync(ANSWER_KEY_PATH)) throw new Error(`${ANSWER_KEY_PATH} does not exist yet (T018 and T020 write it).`);
  const key = JSON.parse(readFileSync(ANSWER_KEY_PATH, "utf8")) as { seededBackends: SeededBackendEntry[] };
  return key.seededBackends;
}
