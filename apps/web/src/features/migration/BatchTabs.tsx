// F-033 T055 (FR-011, FR-014; UI-03): the three read-only tabs of a batch page: All rows, Conflict report and Reconciliation.
// Each reads its own page of the backend and shows only what came back; an opinion value is "Hidden", never a blank guess.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import type { ConflictLine, MigrationClient, MigrationRow, ReconciliationReport } from "./migration-client";
import { fieldLabel, MIGRATION_WORDS } from "./migration-messages";
import { RecordTable } from "../../shared/theme-components/RecordTable";

interface TabProps {
  client: MigrationClient;
  batchId: string;
}

type Loaded<Value> = { state: "loading" } | { state: "error" } | { state: "ready"; value: Value };

/** Reads when the tab opens (a tab's panel is built when it is shown) and again only if `read` changes. */
function useLoaded<Value>(read: () => Promise<Value>): Loaded<Value> {
  const [loaded, setLoaded] = useState<Loaded<Value>>({ state: "loading" });
  useEffect(() => {
    let current = true;
    read().then((value) => { if (current) setLoaded({ state: "ready", value }); }, () => { if (current) setLoaded({ state: "error" }); });
    return () => { current = false; };
  }, [read]);
  return loaded;
}

function Panel<Value>({ loaded, children }: { loaded: Loaded<Value>; children: (value: Value) => ReactNode }) {
  if (loaded.state === "loading") return <div className="panel-note"><LoadingState /></div>;
  if (loaded.state === "error") return <div className="panel-note"><ErrorState message="The hub could not show this. Try again in a minute." /></div>;
  return <>{children(loaded.value)}</>;
}

const valueWords = (value: string | null | undefined, masked: boolean | undefined) => (masked ? MIGRATION_WORDS.hidden : value ?? "");

export function BatchRowsTable({ client, batchId }: TabProps) {
  const loaded = useLoaded<MigrationRow[]>(useCallback(async () => (await client.listRows(batchId, "all")).rows, [client, batchId]));
  return (
    <Panel loaded={loaded}>
      {(rows) => rows.length === 0 ? <p className="panel-note">No rows.</p> : (
        <RecordTable label="Every row of the batch" headings={["Row", "Check", "Outcome"]}>
          {rows.map((row) => (
            <tr key={row.id}><td data-label="Row">{row.rowNumber}</td><td data-label="Check">{row.checkResult}</td><td data-label="Outcome">{row.outcome}</td></tr>
          ))}
        </RecordTable>
      )}
    </Panel>
  );
}

export function ConflictTable({ client, batchId }: TabProps) {
  const loaded = useLoaded<ConflictLine[]>(useCallback(async () => (await client.getConflicts(batchId)).lines, [client, batchId]));
  return (
    <Panel loaded={loaded}>
      {(lines) => lines.length === 0 ? <p className="panel-note">No conflicts.</p> : (
        <RecordTable label="Values that differ between the files and the hub" headings={["Record", "Field", "Spreadsheet", "ARIA", "Hub", "Kept"]}>
          {lines.map((line) => (
            <tr key={`${line.row}-${line.field}`}>
              <th scope="row">{line.recordName ?? ""}</th><td>{fieldLabel(line.field)}</td>
              <td data-label="Spreadsheet">{valueWords(line.spreadsheetValue, line.masked)}</td>
              <td data-label="ARIA">{valueWords(line.ariaValue, line.masked)}</td>
              <td data-label="Hub">{valueWords(line.hubValue, line.masked)}</td>
              <td data-label="Kept">{line.kept === "hub" ? "Hub value" : "Spreadsheet value"}</td>
            </tr>
          ))}
        </RecordTable>
      )}
    </Panel>
  );
}

const TABLE_WORDS = { contact: "People", account: "Organisations", srih_interaction: "Interactions", srih_link: "Links" } as const;

export function ReconciliationTable({ client, batchId }: TabProps) {
  const loaded = useLoaded<ReconciliationReport>(useCallback(() => client.getReconciliation(batchId), [client, batchId]));
  return (
    <Panel loaded={loaded}>
      {(report) => (
        <>
          <p role="status" className="panel-note">{report.balanced ? "Every source row is accounted for." : "The counts do not balance yet."}</p>
          <RecordTable label="Source rows against what was loaded, merged and rejected" headings={["Records", "Source rows", "Loaded", "Merged", "Rejected", "Created"]}>
            {report.tables.map((table) => (
              <tr key={table.table}>
                <th scope="row">{TABLE_WORDS[table.table]}</th>
                <td data-label="Source rows">{table.sourceRows}</td><td data-label="Loaded">{table.loaded}</td><td data-label="Merged">{table.merged}</td>
                <td data-label="Rejected">{table.rejected}</td><td data-label="Created">{table.recordsCreated}</td>
              </tr>
            ))}
          </RecordTable>
        </>
      )}
    </Panel>
  );
}
