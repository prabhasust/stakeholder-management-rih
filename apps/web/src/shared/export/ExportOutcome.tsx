// The parts the Export to Excel and Refresh workbook blocks share (F-033 UI-09, UI-10): the confirmation that asks before a workbook is
// replaced, the result of an export, and the words of a failure. Nothing here keeps anything: an address, a workbook name or a row
// count lives only as long as the block is on screen.
import { useId } from "react";
import { SecondaryButton } from "../components/SecondaryButton";
import { problemMessage } from "../records/problem-messages";
import { RecordsProblem } from "../records/records-client";
import { ModalCard } from "../theme-components/ModalCard";
import "../components/primitives.css";
import type { ExportResult } from "./export-client";
import { EXPORT_WORDS, isExportRefusal } from "./export-messages";

/** The words of a failed call: the 409 refusals have their own, a missing workbook is told as that, the rest are the usual ones. */
export function failureWords(error: unknown): string {
  if (error instanceof RecordsProblem) {
    if (error.kind === "conflict" && isExportRefusal(error.detail)) return EXPORT_WORDS[error.detail];
    if (error.kind === "not_found") return EXPORT_WORDS.workbook_missing;
    return problemMessage(error.kind, "save").lines.join(" ");
  }
  return problemMessage("unavailable", "save").lines.join(" ");
}

/** Only an `https://` address is made a link, so a script or plain-http address from anywhere is never one (threat T-04). */
const isOpenable = (address: string | null | undefined): address is string => typeof address === "string" && address.startsWith("https://");

export function ExportResultView({ result }: { result: ExportResult }) {
  const leftOut = result.leftOutColumns.length > 0 || result.leftOutRowCount > 0;
  return (
    <div role="status" data-testid="export-result">
      <p>{`${result.workbookName}: ${result.rowCount} ${result.rowCount === 1 ? "row" : "rows"} written`}</p>
      {isOpenable(result.openUrl) && <a href={result.openUrl} target="_blank" rel="noopener noreferrer">{EXPORT_WORDS.openInExcel}</a>}
      {leftOut && <p>{EXPORT_WORDS.export_left_out}</p>}
    </div>
  );
}

interface ReplaceDialogProps {
  onReplace: () => void;
  onCancel: () => void;
}

/** Asks before a workbook is replaced: the `refresh_overwrites` words, and nothing runs until the user says so (P-07). */
export function ReplaceDialog({ onReplace, onCancel }: ReplaceDialogProps) {
  const headingId = useId();
  return (
    <ModalCard labelledBy={headingId} testId="replace-workbook-dialog" onClose={onCancel}>
      <p id={headingId} className="register-panel-title">Replace your workbook?</p>
      <p>{EXPORT_WORDS.refresh_overwrites}</p>
      <div className="register-buttons">
        <button type="button" className="button-primary" onClick={onReplace}>{EXPORT_WORDS.replace}</button>
        <SecondaryButton label="Cancel" onClick={onCancel} />
      </div>
    </ModalCard>
  );
}
