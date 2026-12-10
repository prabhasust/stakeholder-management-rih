// What F-024 puts in the shell (CR-F024-04): the Documents tab of the person, organisation, interaction, commitment and
// risk pages, through each page's `documentsTab` slot. The tab's code loads when a page first draws it, so the first load
// of the app stays inside F-010's budget. F-024 registers no page under `documents/for/{id}`: that address would collide
// with a document's own page `/documents/{driveId}/{itemId}` (research R-07); the quick link opens the tab instead.
import { lazy, Suspense } from "react";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import type { RecordKind } from "./document-client";

const DocumentsTab = lazy(() => import("./DocumentsTab"));

/** The record pages that draw the tab, by the table name their page reads its slots under, and the kind word of the doors. */
const PAGES_WITH_THE_TAB: ReadonlyArray<{ table: string; kind: RecordKind }> = [
  { table: "person", kind: "person" },
  { table: "organisation", kind: "organisation" },
  { table: "interaction", kind: "interaction" },
  { table: "commitment", kind: "commitment" },
  { table: "risk", kind: "risk" },
];

export function registerDocumentPages(): () => void {
  const removals = PAGES_WITH_THE_TAB.map(({ table, kind }) => registerRecordPageSlots(table, {
    // The key makes another record start a fresh tab, with its filters cleared.
    documentsTab: ({ id }) => <Suspense fallback={null}><DocumentsTab key={id} kind={kind} recordId={id} /></Suspense>,
  }));
  return () => { for (const remove of removals) remove(); };
}
