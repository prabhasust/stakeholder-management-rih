// The simulated-only proving list (F-013 DEC-F013-02, research R-14, R-16): the list building block over the two
// proving tables, so Story 2 can be shown and tested in the started system. It is not a screen for a record type
// (spec A-02): F-014 onward build those. The columns are few on purpose: the fields asked for are exactly these.
import { RecordList, type ListColumn, type ListFilter } from "../../shared/records/RecordList";
import { provingRecordPath, type ProvingListTable } from "./proving-routes";

interface ProvingList {
  title: string;
  heading: string;
  columns: ListColumn[];
  defaultSort: { field: string; order: "asc" | "desc" };
  filters: ListFilter[];
  emptySentence: string;
  searchLabel: string;
}

// Status words as stored in the pack (Observed in data/synthetic/seeds/sys-006.json), shown with a capital.
const ISSUE_STATUSES = [
  { value: "open", label: "Open" },
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
];
const COMMITMENT_STATUSES = [
  { value: "open", label: "Open" },
  { value: "in-progress", label: "In progress" },
  { value: "overdue", label: "Overdue" },
  { value: "done", label: "Done" },
];

/** The proving lists. Default orders match the read doors' (record-door-fields.ts) and the framework answer key. */
export const PROVING_LISTS: Record<ProvingListTable, ProvingList> = {
  issue: {
    title: "Framework proving: issues",
    heading: "Issues",
    columns: [
      { field: "title", label: "Title", sortable: true },
      { field: "status", label: "Status", sortable: true },
    ],
    defaultSort: { field: "title", order: "asc" },
    filters: [
      { field: "status", label: "status", options: ISSUE_STATUSES },
      { field: "issueType", label: "type", options: [{ value: "issue", label: "Issue" }] },
    ],
    emptySentence: "There are no issues to show.",
    searchLabel: "Search issues",
  },
  commitment: {
    title: "Framework proving: commitments",
    heading: "Commitments",
    columns: [
      { field: "title", label: "Title", sortable: true },
      { field: "status", label: "Status" },
      { field: "dueDate", label: "Due", sortable: true, kind: "date" },
    ],
    defaultSort: { field: "dueDate", order: "asc" },
    filters: [{ field: "status", label: "status", options: COMMITMENT_STATUSES }],
    emptySentence: "There are no commitments to show.",
    searchLabel: "Search commitments",
  },
};

export function ProvingListPage({ table }: { table: ProvingListTable }) {
  const list = PROVING_LISTS[table];
  return (
    <RecordList
      // The table in the key: each proving list has its own kept view, and moving between them starts afresh.
      key={table}
      listId={`proving-${table}`}
      table={table}
      heading={list.heading}
      columns={list.columns}
      defaultSort={list.defaultSort}
      filters={list.filters}
      views="both"
      emptyState={{ sentence: list.emptySentence }}
      showArchivedOption
      recordPath={(id) => provingRecordPath(table, id)}
      searchLabel={list.searchLabel}
    />
  );
}
