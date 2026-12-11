// F-033 T055 (FR-011, FR-014; UI-03): the three read-only tabs of a batch page: All rows, Conflict report and Reconciliation.
// Each reads its own page of the backend and shows only what came back; an opinion value is "Hidden", never a blank guess.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import type { ConflictLine, MigrationClient, MigrationRow, ReconciliationReport } from "./migration-client";
import { fieldLabel, MIGRATION_WORDS } from "./migration-messages";
import { TableScroll } from "./TableScroll";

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
  if (loaded.state === "loading") return <LoadingState />;
  if (loaded.state === "error") return <ErrorState message="The hub could not show this. Try again in a minute." />;
  return <>{children(loaded.value)}</>;
}

const valueWords = (value: string | null | undefined, masked: boolean | undefined) => (masked ? MIGRATION_WORDS.hidden : value ?? "");

export function BatchRowsTable({ client, batchId }: TabProps) {
  const loaded = useLoaded<MigrationRow[]>(useCallback(async () => (await client.listRows(batchId, "all")).rows, [client, batchId]));
  return (
    <Panel loaded={loaded}>
      {(rows) => rows.length === 0 ? <p>No rows.</p> : (
        <TableScroll label="Every row of the batch">
          <table>
            <caption className="visually-hidden">Every row of the batch</caption>
            <thead><tr><th scope="col">Row</th><th scope="col">Check</th><th scope="col">Outcome</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}><td>{row.rowNumber}</td><td>{row.checkResult}</td><td>{row.outcome ?? ""}</td></tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}
    </Panel>
  );
}

export function ConflictTable({ client, batchId }: TabProps) {
  const loaded = useLoaded<ConflictLine[]>(useCallback(async () => (await client.getConflicts(batchId)).lines, [client, batchId]));
  return (
    <Panel loaded={loaded}>
      {(lines) => lines.length === 0 ? <p>No conflicts.</p> : (
        <TableScroll label="Values that differ between the files and the hub">
        <table>
          <caption className="visually-hidden">Values that differ between the files and the hub</caption>
          <thead>
            <tr><th scope="col">Record</th><th scope="col">Field</th><th scope="col">Spreadsheet</th><th scope="col">ARIA</th><th scope="col">Hub</th><th scope="col">Kept</th></tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={`${line.row}-${line.field}`}>
                <td>{line.recordName ?? ""}</td><td>{fieldLabel(line.field)}</td>
                <td>{valueWords(line.spreadsheetValue, line.masked)}</td><td>{valueWords(line.ariaValue, line.masked)}</td><td>{valueWords(line.hubValue, line.masked)}</td>
                <td>{line.kept === "hub" ? "Hub value" : "Spreadsheet value"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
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
          <p role="status">{report.balanced ? "Every source row is accounted for." : "The counts do not balance yet."}</p>
          <TableScroll label="Source rows against what was loaded, merged and rejected">
          <table>
            <caption className="visually-hidden">Source rows against what was loaded, merged and rejected</caption>
            <thead>
              <tr><th scope="col">Records</th><th scope="col">Source rows</th><th scope="col">Loaded</th><th scope="col">Merged</th><th scope="col">Rejected</th><th scope="col">Created</th></tr>
            </thead>
            <tbody>
              {report.tables.map((table) => (
                <tr key={table.table}>
                  <th scope="row">{TABLE_WORDS[table.table]}</th>
                  <td>{table.sourceRows}</td><td>{table.loaded}</td><td>{table.merged}</td><td>{table.rejected}</td><td>{table.recordsCreated}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </TableScroll>
        </>
      )}
    </Panel>
  );
}
