// The records mock describes itself: its own version, the version of the real interface it copies,
// the rules it applies and what the real service does that it leaves out (FR-031, SIM-M365-05,
// SIM-MCK-17). The approved text is `specs/005-record-store-connector-and/mock-specification.md`.
import { recordStoreContract } from "./columns";

export const MOCK_VERSION = "1.0.0";
const COPIES = "Dataverse Web API v9.2 and Dataverse search v2.0 [Confirm, DEC-F005-15]";

export interface MockRule {
  /** The identifier of data-model.md section 5. */
  ruleId: string;
  summary: string;
}

export interface RecordStoreMockDescription {
  mockVersion: string;
  /** The real interfaces the mock copies. */
  copies: string;
  /** The version of `record-store-webapi.openapi.yaml`, read from the file. */
  contractVersion: string;
  rules: MockRule[];
  leftOut: string[];
  simulated: true;
}

// The rules the mock applies today. The record rules RS-01 to RS-08 and RS-13 are added with
// `record-rules.ts` (T055, T065, T066) and join this list when they are built.
const RULES: MockRule[] = [
  { ruleId: "RS-09", summary: "A user sees a record only with its scope and clearance; otherwise 404 by id and omitted from lists, search, the search count, the change feed and the change history." },
  { ruleId: "RS-10", summary: "Opinion columns read as null, and are never searched, for a user without the column profile." },
  { ruleId: "RS-11", summary: "A change carrying an out-of-date version is refused with 412; the earlier change stays." },
  { ruleId: "RS-12", summary: "Archive sets the record to archived; default lists leave it out and search never returns it." },
];

// Copied from mock-specification.md section 6, so a reader of the running mock sees the same list.
const LEFT_OUT: string[] = [
  "Full OData: $expand, $apply, $orderby, batch and functions other than contains and any().",
  "Real security-role privileges per table and action (the role and action model is F-006).",
  "Business-unit hierarchy and record sharing.",
  "Real search ranking and fuzzy matching; results come in the order records were saved.",
  "The plug-in pipeline and the real placement of the record rules; the rules run in mock code only.",
  "Real service-protection limits and timings.",
  "Calculated columns (rating, priorityScore); values stay as seeded.",
  "Audit retention and immutability.",
  "Change notifications.",
  "Prohibited-data columns of the standard Contact table.",
];

/** Returns the mock's description. The contract version is read from the contract file. */
export function describeRecordStoreMock(): RecordStoreMockDescription {
  return {
    mockVersion: MOCK_VERSION,
    copies: COPIES,
    contractVersion: recordStoreContract().version,
    rules: RULES.map((rule) => ({ ...rule })),
    leftOut: [...LEFT_OUT],
    simulated: true,
  };
}
