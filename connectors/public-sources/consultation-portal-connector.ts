// CON-16, the consultation portal connector: it reads the receipt of a submission from SYS-023 and does nothing else
// (FR-005, FR-006, FR-009, FR-011; connector specification CON-16). It never lodges, changes or withdraws a submission:
// a person lodges at the portal and the hub only learns the status. It has no write function at all.
// The receipt identifier is handled as not published (DEC-F037-16, OI-04): it goes only in the one read back to the
// portal that issued it, and it is never written to a diagnostic or an error. The refusals, the credential and the
// request are in source-call.ts.
import type { ConnectorResult } from "../shared/result";
import { submissionReceiptFromWire, type SubmissionReceiptWire } from "./mapping";
import type { ConsultationPortalPort, PublicSourceCallContext, SubmissionReceipt } from "./port";
import { callSource, healthOf, type SourceCaller } from "./source-call";

const CAPABILITIES = ["readSubmissionReceipt"] as const;

/** The form of a receipt identifier (contract `SubmissionReceipt`). A malformed one is refused before any request. */
const RECEIPT_ID_FORM = /^RCPT-[A-Z0-9]{8}$/;
const CONSULTATION_ITEM_ID_FORM = /^PACK-ITEM-73[0-9]{4}$/;
const RECEIPT_FIELD_NAMES = ["consultationItemId", "consultationTitle", "lodgedAt", "receiptId", "status"];
const SUBMISSION_STATUSES = ["received", "under_review", "closed"];
const LONGEST_TITLE = 300;

const isText = (value: unknown): value is string => typeof value === "string";

/**
 * True when the body is a receipt exactly as the contract describes it: an object with the five fields and no other,
 * each of the right form. A reply that is anything else (a string, a list, a receipt with a field added or missing) is
 * not a receipt, so no receipt is returned from it (FR-016).
 */
function isReceipt(body: unknown): body is SubmissionReceiptWire {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return false;
  const receipt = body as Record<string, unknown>;
  if (Object.keys(receipt).sort().join() !== RECEIPT_FIELD_NAMES.join()) return false;
  return isText(receipt.receiptId) && RECEIPT_ID_FORM.test(receipt.receiptId)
    && isText(receipt.lodgedAt) && !Number.isNaN(Date.parse(receipt.lodgedAt))
    && isText(receipt.status) && SUBMISSION_STATUSES.includes(receipt.status)
    && isText(receipt.consultationItemId) && CONSULTATION_ITEM_ID_FORM.test(receipt.consultationItemId)
    && isText(receipt.consultationTitle) && receipt.consultationTitle.length > 0 && receipt.consultationTitle.length <= LONGEST_TITLE;
}

/** Builds CON-16 from what `index.ts` decided. */
export function createConsultationPortalConnector(caller: SourceCaller): ConsultationPortalPort {
  /** Reads one receipt. `not_found` when the portal does not hold it; `bad_data` for a malformed identifier or a reply that is not a receipt. */
  function readSubmissionReceipt(context: PublicSourceCallContext, receiptId: string): Promise<ConnectorResult<SubmissionReceipt>> {
    return callSource<SubmissionReceipt>(caller, {
      operation: "readSubmissionReceipt",
      context,
      path: `/gov/submissions/${receiptId}`,
      declaredParameters: {},
      inputProblem: () => (RECEIPT_ID_FORM.test(receiptId) ? undefined : { fieldName: "receiptId" }),
      interpret(body) {
        if (!isReceipt(body)) return { ruleId: "reply_not_contract" };
        return { value: submissionReceiptFromWire(body) };
      },
    });
  }

  return {
    readSubmissionReceipt,
    health: () => healthOf(caller),
    capabilities: () => [...CAPABILITIES],
  };
}
