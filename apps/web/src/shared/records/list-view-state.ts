// Each list's view for the session: filter, sort, keyword, page, cursor stack, table or cards, and the archived
// option (F-013 FR-015, TS-14). Coming back to a list from a record shows the same view.
// It lives in this module's memory only. Nothing goes in the address, sessionStorage or localStorage, because a
// keyword or filter value may hold a person's name. Sign-out, or a different user signing in, clears it all.

export interface ListViewState {
  filter: Record<string, string>;
  sort?: { field: string; order: "asc" | "desc" };
  keyword?: string;
  /** 1 for the first page. */
  page: number;
  /** The cursor that opened each page after page 1, so Previous can go back (FR-009). */
  cursorStack: string[];
  view: "table" | "cards";
  includeArchived: boolean;
}

export function defaultListViewState(): ListViewState {
  return { filter: {}, page: 1, cursorStack: [], view: "table", includeArchived: false };
}

// The views kept for the user who signed in last, keyed by list id.
let ownerId: string | undefined;
const viewsByList = new Map<string, ListViewState>();

// A deep copy, so a screen that changes the object it was given does not change the kept view.
function copyOf(state: ListViewState): ListViewState {
  return {
    ...state,
    filter: { ...state.filter },
    sort: state.sort === undefined ? undefined : { ...state.sort },
    cursorStack: [...state.cursorStack],
  };
}

// Views belong to one signed-in user. A different user means the previous user's views are dropped first.
function keepViewsFor(userId: string): void {
  if (ownerId !== userId) {
    viewsByList.clear();
    ownerId = userId;
  }
}

/** The kept view of one list for this user, or the default view when there is none. */
export function readListViewState(userId: string, listId: string): ListViewState {
  keepViewsFor(userId);
  const kept = viewsByList.get(listId);
  return kept === undefined ? defaultListViewState() : copyOf(kept);
}

export function saveListViewState(userId: string, listId: string, state: ListViewState): void {
  keepViewsFor(userId);
  viewsByList.set(listId, copyOf(state));
}

/** Drops every kept view. Called at sign-out. */
export function clearListViewStates(): void {
  viewsByList.clear();
  ownerId = undefined;
}
