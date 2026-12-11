// F-033 T076 (FR-033; UI-10): the Refresh workbook block. A refresh rewrites the user's own workbook for the list with what they may
// see now, only when they ask, and it replaces what is in the list table, so the block shows the P-07 warning first and runs only
// after the user confirms. The backend finds the workbook and reads the filters back from it; nothing about it is sent from here.
import { useState } from "react";
import type { ExportClient, ExportResult } from "./export-client";
import { ExportResultView, failureWords, ReplaceDialog } from "./ExportOutcome";
import { EXPORT_WORDS } from "./export-messages";
import "../components/primitives.css";

interface RefreshWorkbookProps {
  client: ExportClient;
  listId: string;
}

export function RefreshWorkbook({ client, listId }: RefreshWorkbookProps) {
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<ExportResult>();
  const [problem, setProblem] = useState<string>();

  async function refresh() {
    if (working) return;
    setConfirming(false);
    setWorking(true);
    setProblem(undefined);
    setResult(undefined);
    try {
      setResult(await client.refreshList({ idempotencyKey: crypto.randomUUID() }, { listId, confirmReplace: true }));
    } catch (error) {
      setProblem(failureWords(error));
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="export-block">
      <button type="button" className="button-secondary" disabled={working} onClick={() => setConfirming(true)}>{EXPORT_WORDS.refresh}</button>
      {working && <p role="status">{EXPORT_WORDS.working}</p>}
      {problem !== undefined && <p role="alert">{problem}</p>}
      {result !== undefined && <ExportResultView result={result} />}
      {confirming && <ReplaceDialog onReplace={() => { void refresh(); }} onCancel={() => setConfirming(false)} />}
    </div>
  );
}
