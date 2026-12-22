// F-045 T080 (FR-010, UI-F045-05 to UI-F045-07, UI-F045-08; screen W4 `watch-receipt-dialog`): recording the receipt number of a submission a person lodged
// by hand at the portal. The hub never lodges (FR-011), so this asks for a number and nothing else. The hub checks the form, reads the portal and says
// no in plain words; every word shown is fixed or the public title of another consultation, so the number typed is never repeated.
import { useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import type { PolicyWatchClient, WatchItemView } from "./policy-watch-client";
import { RECEIPT_WORDS, WATCH_WORDS } from "./policy-watch-messages";
import { useWatchWrite } from "./useWatchWrite";
import "../register/register.css";

interface ReceiptDialogProps {
  client: PolicyWatchClient;
  itemId: string;
  onSaved: (item: WatchItemView) => void;
  onClose: () => void;
}

export function WatchReceiptDialog({ client, itemId, onSaved, onClose }: ReceiptDialogProps) {
  const write = useWatchWrite();
  const fieldId = useId();
  const headingId = useId();
  const [receiptId, setReceiptId] = useState("");
  const [unsent, setUnsent] = useState<string>();

  async function save() {
    // Nothing is sent for an empty field; any other wrong form is the hub's to refuse, so the one check lives in one place.
    if (receiptId.trim() === "") { setUnsent(RECEIPT_WORDS.wrongForm); return; }
    setUnsent(undefined);
    // The key belongs to this action: the same number sent again after an unclear failure is never recorded twice.
    const saved = await write.send(`receipt:${itemId}:${receiptId}`, (key) => client.recordReceipt(key, itemId, receiptId.trim()));
    if (saved !== undefined) onSaved(saved);
  }

  const words = unsent ?? write.problem;
  return (
    <ModalCard labelledBy={headingId} testId="watch-receipt-dialog" onClose={onClose}>
      <p id={headingId} className="register-panel-title">{WATCH_WORDS.receiptHeading}</p>
      <p>{WATCH_WORDS.receiptHelp}</p>
      <div className="risk-field">
        <label htmlFor={fieldId}>{WATCH_WORDS.receiptLabel}</label>
        <input id={fieldId} type="text" value={receiptId} autoComplete="off" maxLength={100} aria-invalid={words !== undefined}
          onChange={(event) => { setReceiptId(event.target.value); setUnsent(undefined); write.clear(); }} />
      </div>
      {words !== undefined && <div role="alert" data-testid="save-problem"><p className="register-line">{words}</p></div>}
      <div className="register-buttons">
        <button type="button" className="button-primary" disabled={write.saving} onClick={() => { void save(); }}>
          {write.saving ? WATCH_WORDS.saving : WATCH_WORDS.saveReceipt}
        </button>
        <SecondaryButton label={WATCH_WORDS.cancel} onClick={onClose} disabled={write.saving} />
      </div>
    </ModalCard>
  );
}
