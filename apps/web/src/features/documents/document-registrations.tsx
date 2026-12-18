// What F-024 puts in the shell (CR-F024-04): the Documents tab of the person, organisation, interaction, commitment and
// risk pages, through each page's `documentsTab` slot, and a document's page at `/documents/{driveId}/{itemId}`. Their
// code loads when first drawn, so the first load of the app stays inside F-010's budget. F-024 registers no page under
// `documents/for/{id}`: that address would collide with a document's own page (research R-07); the quick link opens the
// tab instead.
import { lazy, Suspense, type ReactNode } from "react";
import { LoadingState } from "../../shared/components/LoadingState";
import { registerRecordPageSlots } from "../../shared/records/record-page-slots";
import type { RecordKind } from "./document-client";
import { documentPageOf } from "./document-paths";

const DocumentsTab = lazy(() => import("./DocumentsTab"));
const DocumentPage = lazy(() => import("./DocumentPage"));

/**
 * A document's page, when the address is one. It is not a menu item, so the shell asks here before it says "not found";
 * the page itself asks the backend, and a document the user may not open gets the same not-found words as one that
 * does not exist (FS-ACC-04).
 */
export function documentPage(path: string): { title: string; content: ReactNode } | undefined {
  const address = documentPageOf(path);
  if (address === undefined) return undefined;
  const content = <Suspense fallback={<LoadingState />}><DocumentPage key={path} {...address} /></Suspense>;
  return { title: "Document", content };
}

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
