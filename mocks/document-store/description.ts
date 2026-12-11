// The documents mock describes itself: its version, the Graph version it copies, the version of the contract it serves,
// the rules DS-01 to DS-10 and whether it applies each, what it leaves out, and why it sends no change notifications
// (FR-021, SIM-M365-03, SIM-M365-05, SIM-MCK-17). The approved text is specs/007-document-store-connector/mock-specification.md.
import { readFileSync } from "node:fs";
import { parse } from "yaml";

export const MOCK_VERSION = "1.0.0";
export const GRAPH_CONTRACT_PATH = "specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml";
const COPIES = "Microsoft Graph v1.0 drive, driveItem, permission and document-library list resources [Confirm] (ADR-001)";

export interface DocumentsMockRule {
  ruleId: string;
  summary: string;
  /** False for a connector rule the mock does not apply, as real SharePoint does not. */
  appliedByMock: boolean;
}

export interface DocumentsMockDescription {
  mockVersion: string;
  copies: string;
  contractVersion: string;
  rules: DocumentsMockRule[];
  leftOut: string[];
  changeNotifications: string;
  simulated: true;
}

// data-model.md §5. DS-03, DS-04, DS-05 and DS-07 are the connector's rules; they are listed so a reader does not assume
// the mock catches them.
const RULES: DocumentsMockRule[] = [
  { ruleId: "DS-01", summary: "A user opens a folder only if they hold its scope and their clearance is at or above its level (general < sensitive < restricted).", appliedByMock: true },
  { ruleId: "DS-02", summary: "A file has no permission of its own; it inherits its folder's. An invite on a file is refused with 400 invalidRequest.", appliedByMock: true },
  { ruleId: "DS-03", summary: "A file is stored only in the folder whose scope and level equal its parent's; exactly one parent (connector rule).", appliedByMock: false },
  { ruleId: "DS-04", summary: "Access check first: a target folder the user cannot open gives not allowed before any bad-data check (connector rule).", appliedByMock: false },
  { ruleId: "DS-05", summary: "A move needs the user to open both the old and the target folder (connector rule).", appliedByMock: false },
  { ruleId: "DS-06", summary: "A DELETE is accepted only with a user token of a user who holds write in the item's folder; a service-token DELETE, and a user without write, get 403 accessDenied.", appliedByMock: true },
  { ruleId: "DS-07", summary: "Items inside a _srih-move sub-folder are listed by SharePoint, and by the mock; the hub returns none of them (connector rule).", appliedByMock: false },
  { ruleId: "DS-08", summary: "Content is stored and returned byte for byte; nothing in it is read as an instruction.", appliedByMock: true },
  { ruleId: "DS-09", summary: "A hidden item and a missing item get the same reply: 404 itemNotFound with the same body.", appliedByMock: true },
  { ruleId: "DS-10", summary: "A user holds write in a folder they may open unless the run setting readOnlyPersonas makes them read-only there; the mock refuses that user's DELETE and moveItem out of the folder with 403.", appliedByMock: true },
];

// Copied from mock-specification.md "What it leaves out" (SIM-M365-05).
const LEFT_OUT: string[] = [
  "Versions and version history.",
  "Check-in and check-out.",
  "Co-authoring.",
  "Upload sessions (files over 4 MiB).",
  "Sharing links.",
  "Site and list column definitions: a file's list item field values are kept as sent (updateListItemFields), and no column is checked.",
  // F-024 CR-F024-03 D: retention labels are no longer left out (the labels mock applies and reads them); only holds are.
  "Holds (F-008 D-Q5).",
  "Real sensitivity-label protection: labels are names only.",
  "Search.",
  "Thumbnails.",
  "The recycle bin's restore: a deleted item is gone from the run.",
  "Graph $select and $expand beyond what the contract lists.",
  "Real throttling limits.",
  "Tenant-level policy.",
];

const CHANGE_NOTIFICATIONS =
  "Change notifications are not copied: the mock sends none and serves no subscription, because the connector creates no subscription (DEC-F007-09). getDelta is copied instead.";

/** Returns the mock's description; the contract version is read from the contract file. */
export function describeDocumentsMock(): DocumentsMockDescription {
  const contract = parse(readFileSync(GRAPH_CONTRACT_PATH, "utf8")) as { info: { version: string } };
  return {
    mockVersion: MOCK_VERSION,
    copies: COPIES,
    contractVersion: contract.info.version,
    rules: RULES.map((rule) => ({ ...rule })),
    leftOut: [...LEFT_OUT],
    changeNotifications: CHANGE_NOTIFICATIONS,
    simulated: true,
  };
}
