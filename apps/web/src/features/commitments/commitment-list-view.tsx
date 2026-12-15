// What the commitments screen is showing (F-021 FR-017, FR-019; UI-02 S-1, S-2): table or board, the filters, the keyword and
// the page. It is kept for the session with F-013's list view state, so coming back from a commitment shows the same view;
// nothing typed goes in the address. A link such as `/my-commitments?column=open` says which column's table to open.
import { useState } from "react";
import { readListViewState, saveListViewState, type ListViewState } from "../../shared/records/list-view-state";
import { useRecordsSession } from "../../shared/records/records-context";
import type { BoardColumnName, CommitmentFilters } from "./commitment-client";

export type ListMode = "table" | "board";

const LIST_ID = "commitments";
/** The filters a link may carry: the column "Show all <n> in the table" opens. */
const FROM_ADDRESS = ["column", "view"];

/** The kept filter map holds the filters as text, and under `view` which of the two views is shown. */
export function filtersOf(view: ListViewState): CommitmentFilters {
  const { owner, status, dueState, madeBy, dueFrom, dueTo, role, column, sort } = view.filter;
  // A range that ends before it starts is not asked: the door would refuse it, and the filter bar says so beside the field.
  const reversed = dueFrom !== undefined && dueTo !== undefined && dueTo < dueFrom;
  return {
    owner, dueFrom, dueTo: reversed ? undefined : dueTo, role, q: view.keyword,
    status: status as CommitmentFilters["status"],
    dueState: dueState as CommitmentFilters["dueState"],
    madeBy: madeBy as CommitmentFilters["madeBy"],
    column: column as BoardColumnName | undefined,
    sort: sort as CommitmentFilters["sort"],
  };
}

export const modeOf = (view: ListViewState): ListMode => (view.filter.view === "board" ? "board" : "table");

export interface ListViewControls {
  view: ListViewState;
  /** Sets or removes filters, and goes back to the first page. */
  setFilters: (changes: Record<string, string | undefined>) => void;
  setKeyword: (keyword: string | undefined) => void;
  /** Removes every filter and the keyword, keeping the view shown. */
  clearAll: () => void;
  toPage: (page: number, cursorStack: string[]) => void;
}

export function useCommitmentListView(): ListViewControls {
  const { userId } = useRecordsSession();
  const [view, setView] = useState<ListViewState>(() => {
    const kept = readListViewState(userId, LIST_ID);
    const asked = new URLSearchParams(window.location.search);
    const fromAddress = FROM_ADDRESS.flatMap((name) => (asked.get(name) === null ? [] : [[name, asked.get(name)!] as const]));
    if (fromAddress.length === 0) return kept;
    // A link with a column opens the table for it, whatever view was kept, and the column's own commitments whatever the status.
    const filter: Record<string, string> = { ...kept.filter, ...Object.fromEntries(fromAddress) };
    if (asked.get("column") !== null && asked.get("view") === null) delete filter.view;
    return { ...kept, filter, page: 1, cursorStack: [] };
  });

  function change(next: ListViewState) {
    saveListViewState(userId, LIST_ID, next);
    setView(next);
  }

  function setFilters(changes: Record<string, string | undefined>) {
    const filter = { ...view.filter };
    for (const [name, value] of Object.entries(changes)) {
      if (value === undefined) delete filter[name];
      else filter[name] = value;
    }
    change({ ...view, filter, page: 1, cursorStack: [] });
  }

  return {
    view,
    setFilters,
    setKeyword: (keyword) => change({ ...view, keyword, page: 1, cursorStack: [] }),
    clearAll: () => change({ ...view, filter: view.filter.view === undefined ? {} : { view: view.filter.view }, keyword: undefined, page: 1, cursorStack: [] }),
    toPage: (page, cursorStack) => change({ ...view, page, cursorStack }),
  };
}

/** The choices of the filter bar's selects. "Any" is the first entry the select adds itself. */
export const STATUS_CHOICES = [
  { value: "closed", label: "Done or cancelled" }, { value: "all", label: "Every status" },
  { value: "in-progress", label: "In progress" }, { value: "done", label: "Done" }, { value: "cancelled", label: "Cancelled" },
];
export const DUE_CHOICES = [{ value: "overdue", label: "Overdue" }, { value: "due-soon", label: "Due soon" }];
export const MADE_BY_CHOICES = [{ value: "client", label: "Client" }, { value: "stakeholder", label: "Stakeholder" }];
export const SORT_CHOICES = [{ value: "title", label: "Title" }];
