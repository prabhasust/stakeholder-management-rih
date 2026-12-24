// F-045 T080 (FR-010, FR-012, FR-015, NFR-UX-04, NFR-UX-10; screen W2 and the rows of W1): the submission of a consultation, shown as an icon and words
// ("Submission: Received", "Submission: Under review", "Submission: Closed") beside the consultation's own Open or Closed, never in place of it.
// A receipt that could not be checked now keeps its last status and says so (UI-F045-11); a fresh status that was not saved says so with the hub's words
// (UI-F045-12). The button to record a receipt appears only when the reply's `actions` allows it; the hub decides again when it is pressed.
// Nothing here sends anything to the portal: a person lodges at the portal itself, and the hub only reads (FR-011).
import { useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { StatusPill } from "../../shared/components/StatusPill";
import type { StatusTone } from "../../shared/components/status-tones";
import { formatDateTime } from "../../shared/format/date-time";
import { Card } from "../../shared/theme-components/Card";
import "../../shared/theme-components/home-look.css";
import type { PolicyWatchClient, WatchItemView } from "./policy-watch-client";
import { RECEIPT_NOT_CHECKED_WORDS, SUBMISSION_WORDS, WATCH_WORDS, receiptCheckFailedWords } from "./policy-watch-messages";
import { WatchReceiptDialog } from "./WatchReceiptDialog";

type Receipt = WatchItemView["receipts"][number];

const TONES: Record<Receipt["status"], StatusTone> = { received: "steady", under_review: "good", closed: "cooling" };

/** One submission's state: an icon and a word together. */
export function SubmissionPill({ status }: { status: Receipt["status"] }) {
  return <StatusPill tone={TONES[status]} word={SUBMISSION_WORDS[status]} />;
}

/** What to tell the user about how current this receipt's status is; nothing when it was read now and needs no remark. */
function noteOf(receipt: Receipt): string | undefined {
  if (receipt.receiptCheck === "failed") return receiptCheckFailedWords(receipt.failureKind);
  if (receipt.receiptCheck === "not_checked") return RECEIPT_NOT_CHECKED_WORDS;
  return receipt.statusNote;
}

export function SubmissionSection({ client, item, onChanged }: { client: PolicyWatchClient; item: WatchItemView; onChanged: (item: WatchItemView) => void }) {
  const [recording, setRecording] = useState(false);
  return (
    <Card title={WATCH_WORDS.submissionHeading}>
      <div data-testid="watch-submission" className="card-stack">
        {item.receipts.length === 0 ? <p>{WATCH_WORDS.noReceipts}</p> : (
          <ul className="line-list">
            {item.receipts.map((receipt, at) => {
              const note = noteOf(receipt);
              return (
                <li key={receipt.receiptId ?? `${receipt.lodgedAt}-${at}`} data-testid="watch-receipt">
                  <SubmissionPill status={receipt.status} />
                  <p className="line-list-note">
                    <span>Lodged {formatDateTime(receipt.lodgedAt)}. Checked {formatDateTime(receipt.lastCheckedAt)}.</span>
                    {receipt.receiptId !== undefined && <span> Receipt {receipt.receiptId}.</span>}
                  </p>
                  {note !== undefined && <p className="line-list-note" data-testid="watch-receipt-note" role="status">{note}</p>}
                </li>
              );
            })}
          </ul>
        )}
        {item.kind === "consultation" && item.actions.recordReceipt && <SecondaryButton label={WATCH_WORDS.recordReceipt} onClick={() => setRecording(true)} />}
      </div>
      {recording && (
        <WatchReceiptDialog client={client} itemId={item.id} onSaved={(saved) => { setRecording(false); onChanged(saved); }} onClose={() => setRecording(false)} />
      )}
    </Card>
  );
}
