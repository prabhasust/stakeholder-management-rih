// The stakeholder list (F-014 FR-001, FR-002, FR-005, FR-017, FR-022, FR-024; UI-01; F-051 design-system.md 9).
// People and organisations the user may open, as a table or cards, with kind pills, search, filters by organisation,
// owner, role seen and status, "Include archived", and a detail panel for the selected row. `/organisations` shows the
// same list with organisations only.
//
// How it works:
// 1. The view (filters, keyword, archived choice, page, cursor stack, cards or table) is kept for the session with
//    F-013's list-view-state.ts, so coming back from a record shows the same view. Nothing goes in the address.
// 2. A keyword uses the search door (a POST); otherwise the list door with the filters. Both include archived records
//    only when "Include archived" is chosen. The kind pills use the `kind` both doors already take.
// 3. The filter choices come from the register itself: organisations the user may open, internal people with a hub
//    user (the owners), and the three person statuses.
// 4. The selected row is screen state only. The panel is beside the list where there is room, and over it below 1280px.
// 5. Owner, 15 Dec 2026: the look of Home and the capture inbox. The kind pills, the view switch, the search and the
//    filters sit in one panel under a header band; "Include archived" is drawn as the hub's switch.
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Icon } from "../../shared/components/Icon";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { RELATIONSHIP_STATUS_TONES } from "../../shared/components/status-tones";
import { EmptyState } from "../../shared/shell/EmptyState";
import { navigate } from "../../shared/shell/routing";
import { ListFilterBar, type ListFilter } from "../../shared/records/ListFilterBar";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { ListSearch } from "../../shared/records/ListSearch";
import { readListViewState, saveListViewState, type ListViewState } from "../../shared/records/list-view-state";
import { PersonalViewChart } from "../../shared/records/personal-views/PersonalViewChart";
import { useRecordsSession } from "../../shared/records/records-context";
import { useMayCreate } from "../../shared/records/useMayCreate";
import { ViewToggle } from "../../shared/records/ViewToggle";
import { FilterPills } from "../../shared/theme-components/FilterPills";
import { Page } from "../../shared/theme-components/Page";
import { useMediaQuery } from "../../shared/theme-components/useMediaQuery";
import type { CardPage, RegisterClient, StakeholderQuery } from "./register-client";
import { NEW_ORGANISATION_PATH, NEW_PERSON_PATH } from "./register-paths";
import { useRegisterClient } from "./register-session";
import { ReadStateView } from "./ReadStateView";
import { ListExport } from "../migration/ListExport";
import { StakeholderCards } from "./StakeholderCards";
import { StakeholderPanel } from "./StakeholderPanel";
import { useRegisterRead } from "./useRegisterRead";
import { useStakeholderViews } from "./useStakeholderViews";
import "./register.css";

// Below this width the detail panel has no room beside the list. register.css uses the same breakpoint.
const PANEL_BESIDE_FROM = 1280;
const PANEL_OVERLAY_QUERY = `(max-width: ${PANEL_BESIDE_FROM - 1}px)`;

/**
 * F-025 (CR-F025-03 part B, FR-018): the list filters by relationship status, in place of the record's own status. The same
 * words as the chip: they come from the one mapping. It is offered to a caller who may see assessments only.
 */
const RELATIONSHIP_FIELD = "relationshipStatus";
const STATUS_OPTIONS = (["strong", "steady", "cooling", "at-risk", "not-assessed"] as const).map((status) => ({
  value: status,
  label: RELATIONSHIP_STATUS_TONES[status].word,
}));

const KIND_OPTIONS = [
  { value: "all", label: "All" },
  { value: "person", label: "People" },
  { value: "organisation", label: "Organisations" },
];

type Kind = "person" | "organisation";

/** The filters that only mean something for a person. */
const PERSON_ONLY_FILTERS: readonly string[] = ["roleSeen"];

/** The filters before their choices arrive: they hold their place, so the rows do not jump down under the pointer. */
const WAITING_FILTERS: ListFilter[] = [
  { field: "organisation", label: "organisation", options: [] },
  { field: "owner", label: "owner", options: [] },
  { field: "roleSeen", label: "role seen", options: [] },
  { field: RELATIONSHIP_FIELD, label: "relationship status", options: STATUS_OPTIONS },
];

/**
 * The filter choices: organisations the user may open, the owners (internal people paired with a hub user), the
 * active roles (FR-017: people seen in a role) and the statuses. A retired role is added from the shown page
 * (`withRetiredRoles`), since it still shows on records but the role list no longer gives it to this user (F-034 CR-13).
 */
async function filterChoices(client: RegisterClient): Promise<ListFilter[]> {
  const [organisations, owners, roles] = await Promise.all([
    client.listStakeholders({ kind: "organisation", pageSize: 100 }),
    client.listStakeholders({ personType: "internal", pageSize: 100 }),
    // F-034 CR-13: only the active roles. The retired ones are the administrator's to ask for; the page brings the ones it saw.
    client.listReferenceValues("role", { pageSize: 100 }),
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
    { field: RELATIONSHIP_FIELD, label: "relationship status", options: STATUS_OPTIONS },
  ];
}

/** The role filter with the retired roles the shown page reports added, marked in words (F-034 CR-13, D-13 item 3). */
function withRetiredRoles(filters: ListFilter[], retiredRolesSeen: CardPage["retiredRolesSeen"]): ListFilter[] {
  if (retiredRolesSeen === undefined || retiredRolesSeen.length === 0) return filters;
  return filters.map((filter) => {
    if (filter.field !== "roleSeen") return filter;
    const known = new Set(filter.options.map((option) => option.value));
    const retired = retiredRolesSeen.filter((role) => !known.has(role.id)).map((role) => ({ value: role.id, label: `${role.name} (no longer in use)` }));
    return { ...filter, options: [...filter.options, ...retired] };
  });
}

/** One page of the view: search when there is a keyword, otherwise the list with its filters. */
function pageOf(client: RegisterClient, view: ListViewState, kind: Kind | undefined): Promise<CardPage> {
  const cursor = view.page === 1 ? undefined : view.cursorStack[view.page - 2];
  if (view.keyword !== undefined) {
    // The store's search never returns an archived record (F-005 searchRecords), so a search shows active ones only
    // and "Include archived" is offered on the list (ASSUMPTION in implementation-notes, T017).
    return client.searchStakeholders({ keyword: view.keyword, kind, cursor });
  }
  const query: StakeholderQuery = { ...view.filter, kind, includeArchived: view.includeArchived || undefined, cursor };
  return client.listStakeholders(query);
}

/**
 * "64 stakeholders". The list door gives no total, so while there are further pages the line says only what is known:
 * "More than 25 stakeholders". Every record counted is one the door returned to this user.
 */
export function countWords(page: number, pageSize: number, shown: number, more: boolean, noun = "stakeholder"): string {
  const seen = (page - 1) * pageSize + shown;
  if (more) return `More than ${seen} ${noun}s`;
  return `${seen} ${noun}${seen === 1 ? "" : "s"}`;
}

const fromPageOne = (view: ListViewState): ListViewState => ({ ...view, page: 1, cursorStack: [] });

interface ResultsProps {
  page: CardPage;
  view: ListViewState;
  changeView: (next: ListViewState) => void;
  noun: string;
}

/** The count, the rows or cards, the pager, and the panel for the selected record. */
function Results({ page, view, changeView, noun }: ResultsProps) {
  const [selected, setSelected] = useState<{ id: string; byKeyboard: boolean }>();
  const list = useRef<HTMLDivElement>(null);
  const overlay = useMediaQuery(PANEL_OVERLAY_QUERY);
  // A record that is no longer on the page (another filter, another page) has no panel.
  const card = page.cards.find((candidate) => candidate.id === selected?.id);

  function close() {
    const row = list.current?.querySelector<HTMLElement>(`[data-stakeholder-id="${selected?.id}"]`);
    // The panel must be gone first: while it is a modal dialog the list behind it cannot take focus.
    flushSync(() => setSelected(undefined));
    row?.focus();
  }

  return (
    <div className={card === undefined || overlay ? "register-results" : "register-results register-results-split"}>
      <div className="register-results-list" ref={list}>
        <p data-testid="result-count" className="register-count" role="status">
          {countWords(view.page, page.pageSize, page.cards.length, page.nextCursor !== undefined, noun)}
        </p>
        <StakeholderCards
          cards={page.cards}
          view={view.view}
          selection={{ selectedId: card?.id, onSelect: (id, byKeyboard) => setSelected({ id, byKeyboard }), onClose: close }}
        />
        <ListPager
          words={showingWords(view.page, page.pageSize, page.cards.length)}
          hasPrevious={view.page > 1}
          hasNext={page.nextCursor !== undefined}
          onPrevious={() => changeView({ ...view, page: view.page - 1, cursorStack: view.cursorStack.slice(0, Math.max(view.page - 2, 0)) })}
          onNext={() => changeView({ ...view, page: view.page + 1, cursorStack: [...view.cursorStack.slice(0, view.page - 1), page.nextCursor!] })}
        />
      </div>
      {card !== undefined && <StakeholderPanel key={card.id} card={card} overlay={overlay} takeFocus={selected?.byKeyboard === true} onClose={close} />}
    </div>
  );
}

export function StakeholderListPage({ kind }: { kind?: "organisation" }) {
  const client = useRegisterClient();
  const { userId } = useRecordsSession();
  const listId = kind === "organisation" ? "register-organisations" : "register-stakeholders";
  const [view, setView] = useState<ListViewState>(() => readListViewState(userId, listId));
  // Changing it empties the search box when "Clear filters" also clears the keyword.
  const [searchReset, setSearchReset] = useState(0);
  const archivedId = useId();
  const mayCreate = useMayCreate();

  function changeView(next: ListViewState) {
    saveListViewState(userId, listId, next);
    setView(next);
  }

  function setFilter(field: string, value: string | undefined) {
    const filter = { ...view.filter };
    if (value === undefined) delete filter[field];
    else filter[field] = value;
    // The list door refuses a role filter with organisations, so switching to them clears the person-only filters.
    if (filter.kind === "organisation") for (const personOnly of PERSON_ONLY_FILTERS) delete filter[personOnly];
    changeView(fromPageOne({ ...view, filter }));
  }

  function clearAll() {
    setSearchReset((count) => count + 1);
    changeView(fromPageOne({ ...view, filter: {}, keyword: undefined, includeArchived: false }));
  }

  const chosenKind: Kind | undefined = kind ?? (view.filter.kind as Kind | undefined);
  const choices = useRegisterRead("choices", () => filterChoices(client));
  const viewKey = JSON.stringify([view.keyword, view.filter, view.includeArchived, view.page, view.cursorStack, kind]);
  const { state, tryAgain } = useRegisterRead(viewKey, () => pageOf(client, view, chosenKind));
  // The organisation list has no organisation or owner of a person to filter by, so it offers no filter at all. The
  // Organisations pill keeps those two and drops the person-only ones (an organisation's status is a reference value,
  // not a person status).
  const knownChoices = choices.state.status === "ready" ? choices.state.value : choices.state.status === "loading" ? WAITING_FILTERS : [];
  // F-025: the relationship status filter is for a caller who may see assessments. The door sends the status of each card,
  // or null when it is hidden from this caller, so a page showing one status tells us the caller is a holder. ASSUMPTION:
  // once seen it stays, so a filter that gives an empty page does not take itself away.
  const [holder, setHolder] = useState(false);
  if (!holder && (view.filter[RELATIONSHIP_FIELD] !== undefined || (state.status === "ready" && state.value.cards.some((card) => card.relationshipStatus != null)))) {
    setHolder(true);
  }
  const retiredSeen = state.status === "ready" ? state.value.retiredRolesSeen : undefined;
  const forCaller = withRetiredRoles(knownChoices, retiredSeen).filter((filter) => filter.field !== RELATIONSHIP_FIELD || holder);
  const offered = chosenKind === "organisation" ? forCaller.filter((filter) => !PERSON_ONLY_FILTERS.includes(filter.field)) : forCaller;
  const filters = kind === "organisation" ? [] : offered;
  // F-027: saved views and their chart, on the full stakeholder list.
  const personalViews = useStakeholderViews({
    listId,
    isOffered: kind === undefined,
    client,
    view,
    kind: chosenKind,
    applyFilters: (filter) => changeView(fromPageOne({ ...view, filter, keyword: undefined })),
  });
  const noun = kind === "organisation" ? "organisation" : "stakeholder";
  const isNarrowed = view.keyword !== undefined || Object.keys(view.filter).length > 0 || view.includeArchived;

  const newLabel = kind === "organisation" ? "New organisation" : "New person";
  const openNewForm = () => navigate(kind === "organisation" ? NEW_ORGANISATION_PATH : NEW_PERSON_PATH);

  return (
    <section data-testid="stakeholder-list" className="register-list-page" aria-label={kind === "organisation" ? "Organisations" : "Stakeholders"}>
      <Page
        description={kind === "organisation" ? "Organisations you can open" : "People and organisations you can open"}
        actions={(
          <>
            {mayCreate && <PrimaryButton label={newLabel} onClick={openNewForm} />}
            {/* F-033 CR-F033-04 B: the export is of people; it shows only when the backend lists `stakeholders` for this user. */}
            {kind !== "organisation" && <ListExport listId="stakeholders" />}
          </>
        )}
      >
        <div className="theme-card band-card register-controls">
        <div className="panel-band">
          <span className="panel-band-tile" aria-hidden="true"><Icon name={kind === "organisation" ? "organisations" : "people"} /></span>
          <div className="panel-band-heading">
            <p className="panel-band-area">{kind === "organisation" ? "Organisations" : "Stakeholders"}</p>
            <h2 className="panel-band-title">{kind === "organisation" ? "Find organisations" : "Find people and organisations"}</h2>
          </div>
          {kind === undefined && (
            <FilterPills
              label="Show"
              value={view.filter.kind ?? "all"}
              options={KIND_OPTIONS}
              onChange={(value) => setFilter("kind", value === "all" ? undefined : value)}
            />
          )}
          <ViewToggle view={view.view} onChange={(choice) => changeView({ ...view, view: choice })} />
        </div>
        <div className="register-toolbar">
          <ListSearch
            key={searchReset}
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
              onChange={setFilter}
              onClear={() => changeView(fromPageOne({ ...view, filter: {} }))}
              personalViews={personalViews.views}
            />
          )}
          <div className="register-list-controls">
            {view.keyword === undefined && (
              <span className="switch register-archived">
                <input
                  id={archivedId}
                  type="checkbox"
                  checked={view.includeArchived}
                  onChange={(event) => changeView(fromPageOne({ ...view, includeArchived: event.target.checked }))}
                />
                <label htmlFor={archivedId}>Include archived</label>
              </span>
            )}
          </div>
        </div>
        </div>
        {view.keyword !== undefined && <p data-testid="search-words">Showing records that match “{view.keyword}”.</p>}
        {view.keyword === undefined && personalViews.views !== undefined && (
          <PersonalViewChart views={personalViews.views} rowsKey={personalViews.rowsKey} readRows={personalViews.readRows} />
        )}
        <ReadStateView state={state} tryAgain={tryAgain}>
          {(page) => {
            if (page.cards.length > 0) return <Results page={page} view={view} changeView={changeView} noun={noun} />;
            // An empty result and a match on hidden records only look the same: no count (FR-002).
            return isNarrowed
              ? <EmptyState text={`No ${noun}s match these filters`} action={<SecondaryButton label="Clear filters" onClick={clearAll} />} />
              // The page keeps one amber action, so the repeat of it here is the quiet button.
              : <EmptyState text={`No ${noun}s yet`} action={mayCreate ? <SecondaryButton label={newLabel} onClick={openNewForm} /> : null} />;
          }}
        </ReadStateView>
      </Page>
    </section>
  );
}
