// F-045 T023 (FR-010, NFR-DAT-01; UI-F045-05): the form of a receipt id, checked before anything else is done with it.
// `RCPT-` plus exactly 8 capital letters or digits, as the portal issues them. The refusal is the fixed sentence of UI-F045-05:
// it never holds what the caller typed, because the input may be a name, a title or another record's reference.
import { WATCH_MESSAGES } from "./messages";

const RECEIPT_ID = /^RCPT-[A-Z0-9]{8}$/;

export type CheckedReceiptId = { ok: true; receiptId: string } | { ok: false; message: string };

export function checkedReceiptId(input: unknown): CheckedReceiptId {
  // `$` in a JavaScript pattern does not match before a trailing line break, so "RCPT-1A2B3C4D\n" is refused here.
  return typeof input === "string" && RECEIPT_ID.test(input) ? { ok: true, receiptId: input } : { ok: false, message: WATCH_MESSAGES.receiptWrongForm };
}
