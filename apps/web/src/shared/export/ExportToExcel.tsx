// F-033 T076 (FR-030, FR-031; UI-09): the Export to Excel block that a list page places in its action bar. It asks the backend which
// lists this user may export and shows the button only for a list it named; a user the backend gave no list, or an answer that failed,
// is shown nothing (fail closed). One click is one export of the list with the page's current filters and sort. When the user's
// workbook for the list already exists the backend says so first (`refresh_overwrites`) and the block asks before it replaces it.
import { useEffect, useState } from "react";
import { RecordsProblem } from "../records/records-client";
import type { ExportClient, ExportQuery, ExportResult } from "./export-client";
import { ExportResultView, failureWords, ReplaceDialog } from "./ExportOutcome";
import { EXPORT_WORDS } from "./export-messages";
import "../components/primitives.css";

interface ExportToExcelProps {
  client: ExportClient;
  listId: string;
  /** The filters, keyword and sort the page shows now. */
  query?: ExportQuery;
}

export function ExportToExcel({ client, listId, query }: ExportToExcelProps) {
  const [allowed, setAllowed] = useState(false);
  const [working, setWorking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ExportResult>();
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let current = true;
    client.listExportable().then((lists) => { if (current) setAllowed(lists.includes(listId)); }, () => { if (current) setAllowed(false); });
    return () => { current = false; };
  }, [client, listId]);

  async function run(confirmReplace: boolean) {
    if (working) return;
    setWorking(true);
    setProblem(undefined);
    setResult(undefined);
    setConfirming(false);
    try {
      // Each export is a new action, so each has its own key.
      setResult(await client.exportList({ idempotencyKey: crypto.randomUUID() }, { listId, ...(query === undefined ? {} : { query }), confirmReplace }));
    } catch (error) {
      if (error instanceof RecordsProblem && error.kind === "conflict" && error.detail === "refresh_overwrites" && !confirmReplace) setConfirming(true);
      else setProblem(failureWords(error));
    } finally {
      setWorking(false);
    }
  }

  if (!allowed) return null;
  return (
    <div className="export-block">
      <button type="button" className="button-secondary" disabled={working} onClick={() => { void run(false); }}>{EXPORT_WORDS.export}</button>
      {working && <p role="status">{EXPORT_WORDS.working}</p>}
      {problem !== undefined && <p role="alert">{problem}</p>}
      {result !== undefined && <ExportResultView result={result} />}
      {confirming && <ReplaceDialog onReplace={() => { void run(true); }} onCancel={() => setConfirming(false)} />}
    </div>
  );
}
