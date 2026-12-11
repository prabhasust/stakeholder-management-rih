// F-033 T077 (FR-030, CR-F033-04 part B): the one line a list page adds to offer Export to Excel. It builds the export client from the
// sign-in the app gives every feature (the same way to get a token as every other client) and shows the shared block, which asks the
// backend whether this user may export this list and shows nothing when it says no, or when the page is shown outside a signed-in
// session. A page passes the list id and the filters and sort it shows now; it never passes a workbook path.
import { useContext, useMemo } from "react";
import { createExportClient, ExportToExcel, type ExportQuery } from "../../shared/export";
import { MigrationSignInContext } from "./migration-session-provider";

interface ListExportProps {
  /** The id of a list in the backend's export registry: `stakeholders`, `risks`, and so on. */
  listId: string;
  query?: ExportQuery;
}

export function ListExport({ listId, query }: ListExportProps) {
  const signIn = useContext(MigrationSignInContext);
  const client = useMemo(() => (signIn === undefined ? undefined : createExportClient(signIn)), [signIn]);
  return client === undefined ? null : <ExportToExcel client={client} listId={listId} query={query} />;
}
