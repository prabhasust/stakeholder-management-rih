// @vitest-environment jsdom
// T022 (F-013 FR-015; TS-14 state part): a list's view (filter, sort, keyword, page, cursor stack, view and the
// archived option) is kept in memory for the session so coming back to a list shows the same view. It is never
// put in the address, sessionStorage or localStorage, because a keyword or filter value may hold a name, and it is
// cleared at sign-out.
import { afterEach, describe, expect, it } from "vitest";
import {
  clearListViewStates,
  defaultListViewState,
  readListViewState,
  saveListViewState,
  type ListViewState,
} from "../../../apps/web/src/shared/records/list-view-state";

const ownerA = "user-a";
const ownerB = "user-b";

const filteredView: ListViewState = {
  filter: { status: "Active" },
  sort: { field: "name", order: "desc" },
  keyword: "harbour",
  page: 3,
  cursorStack: ["cursor-page-2", "cursor-page-3"],
  view: "cards",
  includeArchived: true,
};

afterEach(() => clearListViewStates());

describe("list view state (FR-015)", () => {
  it("fr_015 gives the default view for a list never seen this session", () => {
    expect(readListViewState(ownerA, "proving-organisations")).toEqual(defaultListViewState());
  });

  it("fr_015 gives back the same view after the user leaves the list and comes back", () => {
    saveListViewState(ownerA, "proving-organisations", filteredView);
    expect(readListViewState(ownerA, "proving-organisations")).toEqual(filteredView);
  });

  it("fr_015 keeps each list's view separate", () => {
    saveListViewState(ownerA, "proving-organisations", filteredView);
    expect(readListViewState(ownerA, "proving-issues")).toEqual(defaultListViewState());
  });

  it("fr_015 a change the caller makes to its copy does not change the kept view", () => {
    saveListViewState(ownerA, "proving-organisations", filteredView);
    const copy = readListViewState(ownerA, "proving-organisations");
    copy.cursorStack.push("another");
    copy.filter.owner = "someone";
    expect(readListViewState(ownerA, "proving-organisations")).toEqual(filteredView);
  });

  it("fr_015 puts nothing in the address, sessionStorage or localStorage", () => {
    const addressBefore = window.location.href;
    saveListViewState(ownerA, "proving-organisations", filteredView);
    expect(window.location.href).toBe(addressBefore);
    expect(window.sessionStorage.length).toBe(0);
    expect(window.localStorage.length).toBe(0);
  });

  it("fr_015 is cleared at sign-out", () => {
    saveListViewState(ownerA, "proving-organisations", filteredView);
    clearListViewStates();
    expect(readListViewState(ownerA, "proving-organisations")).toEqual(defaultListViewState());
  });

  it("fr_015 never gives one user's view to another user signed in later in the same page", () => {
    saveListViewState(ownerA, "proving-organisations", filteredView);
    expect(readListViewState(ownerB, "proving-organisations")).toEqual(defaultListViewState());
    // The first user's view is gone too: the views belong to whoever signed in last.
    expect(readListViewState(ownerA, "proving-organisations")).toEqual(defaultListViewState());
  });
});
