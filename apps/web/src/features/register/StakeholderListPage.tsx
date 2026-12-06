// The stakeholder list (F-014 FR-001, FR-002, FR-005, FR-017, FR-022, FR-024; contract register-screens-ui.md UI-01).
// People and organisations the user may open, as cards or a table, with search, filters by organisation, owner, role
// seen and status, and "Include archived". `/organisations` shows the same list with organisations only.
//
// How it works:
// 1. The view (filters, keyword, archived choice, page, cursor stack, cards or table) is kept for the session with
//    F-013's list-view-state.ts, so coming back from a record shows the same view. Nothing goes in the address.
// 2. A keyword uses the search door (a POST); otherwise the list door with the filters. Both include archived records
//    only when "Include archived" is chosen.
// 3. The filter choices come from the register itself: organisations the user may open, internal people with a hub
//    user (the owners), and the three person statuses.
import { useId, useState } from "react";
import { EmptyState } from "../../shared/shell/EmptyState";
import { ListFilterBar, type ListFilter } from "../../shared/records/ListFilterBar";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { ListSearch } from "../../shared/records/ListSearch";
import { readListViewState, saveListViewState, type ListViewState } from "../../shared/records/list-view-state";
import { useRecordsSession } from "../../shared/records/records-context";
import { ViewToggle } from "../../shared/records/ViewToggle";
import type { CardPage, RegisterClient, StakeholderQuery } from "./register-client";
import { useRegisterClient } from "./register-session";
import { ReadStateView } from "./ReadStateView";
import { StakeholderCards } from "./StakeholderCards";
import { useRegisterRead } from "./useRegisterRead";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "moved", label: "Moved" },
  { value: "left", label: "Left" },
];

/**
 * The filter choices: organisations the user may open, the owners (internal people paired with a hub user), the
 * roles (FR-017: people seen in a role; a retired role is offered too, as it still shows on records) and the statuses.
 */
async function filterChoices(client: RegisterClient): Promise<ListFilter[]> {
  const [organisations, owners, roles] = await Promise.all([
    client.listStakeholders({ kind: "organisation", pageSize: 100 }),
    client.listStakeholders({ personType: "internal", pageSize: 100 }),
    client.listReferenceValues("role", { includeRetired: true, pageSize: 100 }),
  ]);
  return [
    { field: "organisation", label: "organisation", options: organisations.cards.map((card) => ({ value: card.id, label: card.displayName })) },
    {
      field: "owner",
      label: "owner",
      options: owners.cards.filter((card) => card.hubUser !== undefined).map((card) => ({ value: card.hubUser!, label: card.displayName })),
    },
    {
      field: "roleSeen",
      label: "role seen",
      options: roles.values.map((role) => ({ value: role.id, label: role.active ? role.name : `${role.name} (no longer in use)` })),
    },
    { field: "status", label: "status", options: STATUS_OPTIONS },
  ];
}

/** One page of the view: search when there is a keyword, otherwise the list with its filters. */
function pageOf(client: RegisterClient, view: ListViewState, kind: "organisation" | undefined): Promise<CardPage> {
  const cursor = view.page === 1 ? undefined : view.cursorStack[view.page - 2];
  if (view.keyword !== undefined) {
    // The store's search never returns an archived record (F-005 searchRecords), so a search shows active ones only
    // and "Include archived" is offered on the list (ASSUMPTION in implementation-notes, T017).
    return client.searchStakeholders({ keyword: view.keyword, kind, cursor });
  }
  const query: StakeholderQuery = { ...view.filter, kind, includeArchived: view.includeArchived || undefined, cursor };
  return client.listStakeholders(query);
}

const fromPageOne = (view: ListViewState): ListViewState => ({ ...view, page: 1, cursorStack: [] });

export function StakeholderListPage({ kind }: { kind?: "organisation" }) {
  const client = useRegisterClient();
  const { userId } = useRecordsSession();
  const listId = kind === "organisation" ? "register-organisations" : "register-stakeholders";
  const [view, setView] = useState<ListViewState>(() => readListViewState(userId, listId));
  const archivedId = useId();

  function changeView(next: ListViewState) {
    saveListViewState(userId, listId, next);
    setView(next);
  }

  const choices = useRegisterRead("choices", () => filterChoices(client));
  const viewKey = JSON.stringify([view.keyword, view.filter, view.includeArchived, view.page, view.cursorStack, kind]);
  const { state, tryAgain } = useRegisterRead(viewKey, () => pageOf(client, view, kind));
  // The organisation list has no organisation or owner of a person to filter by; it keeps the status filter off too,
  // because an organisation's status is a reference value, not a person status.
  const filters = kind === "organisation" || choices.state.status !== "ready" ? [] : choices.state.value;

  return (
    <section data-testid="stakeholder-list" aria-label={kind === "organisation" ? "Organisations" : "Stakeholders"}>
      <ListSearch
        label={kind === "organisation" ? "Search organisations" : "Search stakeholders"}
        keyword={view.keyword}
        onSearch={(keyword) => changeView(fromPageOne({ ...view, keyword }))}
        onClear={() => changeView(fromPageOne({ ...view, keyword: undefined }))}
      />
      {/* The search door takes no filter, so the filters are offered on the full list only. */}
      {view.keyword === undefined && filters.length > 0 && (
        <ListFilterBar
          filters={filters}
          active={view.filter}
          onChange={(field, value) => {
            const filter = { ...view.filter };
            if (value === undefined) delete filter[field];
            else filter[field] = value;
            changeView(fromPageOne({ ...view, filter }));
          }}
          onClear={() => changeView(fromPageOne({ ...view, filter: {} }))}
        />
      )}
      {view.keyword !== undefined && <p data-testid="search-words">Showing records that match “{view.keyword}”.</p>}
      <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", alignItems: "center" }}>
        {view.keyword === undefined && (
          <span>
            <input
              id={archivedId}
              type="checkbox"
              checked={view.includeArchived}
              onChange={(event) => changeView(fromPageOne({ ...view, includeArchived: event.target.checked }))}
            />
            <label htmlFor={archivedId}> Include archived</label>
          </span>
        )}
        <ViewToggle view={view.view} onChange={(choice) => changeView({ ...view, view: choice })} />
      </div>
      <ReadStateView state={state} tryAgain={tryAgain}>
        {(page) => page.cards.length === 0
          // An empty result and a match on hidden records only look the same: no count (FR-002).
          ? <EmptyState text="No stakeholders match this view." action={null} />
          : (
            <>
              <StakeholderCards cards={page.cards} view={view.view} />
              <ListPager
                words={showingWords(view.page, page.pageSize, page.cards.length)}
                hasPrevious={view.page > 1}
                hasNext={page.nextCursor !== undefined}
                onPrevious={() => changeView({ ...view, page: view.page - 1, cursorStack: view.cursorStack.slice(0, Math.max(view.page - 2, 0)) })}
                onNext={() => changeView({ ...view, page: view.page + 1, cursorStack: [...view.cursorStack.slice(0, view.page - 1), page.nextCursor!] })}
              />
            </>
          )}
      </ReadStateView>
    </section>
  );
}
