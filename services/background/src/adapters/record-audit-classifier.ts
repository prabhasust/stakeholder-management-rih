// Labels a forwarded audit event from the record it refers to (FR-016, FR-021; feedback pr-1, item 2).
// The audit event names a Microsoft 365 item; the hub's `document` record for that item holds the scope and
// sensitivity. They are read here, on the server, through CON-08.
// When the record cannot be read or found the event is labelled restricted and the detail code says why.
// It never falls back to general: a label we could not check must not make an event look open.
import type { AuditEventClassifier, AuditEventLabel } from "../../../../packages/security-domain/src/events/audit-forwarding";
import type { SensitivityLevel } from "../../../../packages/security-domain/src/ports";
import { type DataverseAdapterDependencies, StoreCallFailed, findOne } from "./dataverse-store-call";

/** The scope of an event whose record could not be read: the one the hub's own events carry. Only the level hides it. */
const UNKNOWN_RECORD_SCOPE = "hub";

const LOOKUP_FIELDS = ["driveItemId", "scope", "sensitivity"];
const LEVELS: readonly SensitivityLevel[] = ["general", "sensitive", "restricted"];

function restrictedBecause(detailCode: string): AuditEventLabel {
  return { scope: UNKNOWN_RECORD_SCOPE, sensitivity: "restricted", detailCode };
}

export function createRecordAuditClassifier(deps: DataverseAdapterDependencies): AuditEventClassifier {
  return {
    async classify(record) {
      try {
        const document = await findOne(deps, "document", { driveItemId: record.objectId }, LOOKUP_FIELDS);
        if (document === undefined) return restrictedBecause("restricted_record_not_found");
        const { scope, sensitivity } = document;
        // A row with a missing or unknown level is treated as unreadable, never as general.
        if (typeof scope !== "string" || !LEVELS.includes(sensitivity as SensitivityLevel)) return restrictedBecause("restricted_record_unreadable");
        return { scope, sensitivity: sensitivity as SensitivityLevel };
      } catch (error) {
        if (error instanceof StoreCallFailed) return restrictedBecause("restricted_record_unreadable");
        throw error;
      }
    },
  };
}
