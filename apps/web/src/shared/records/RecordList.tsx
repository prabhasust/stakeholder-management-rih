// The list building block (F-013 FR-008 to FR-015, FR-038; contracts/building-blocks-ui.md "RecordList"). A screen
// gives its columns, filters and words; this block owns the paging, sort, filter, search, archived option, the table
// and cards views, the four states, masking and the announcements.
//
// How it works, in order:
// 1. The view (filter, sort, keyword, page, cursor stack, view, archived) is kept for the session per list
//    (list-view-state.ts), so coming back from a record shows the same view. Nothing goes in the address.
// 2. Each change of the view asks the backend once, through the records client, for exactly the columns shown
//    (FR-008, NFR-PERF-10). A keyword uses the search door; otherwise the list door with filter, sort and archived.
// 3. The page's cursor is the one kept for it in the cursor stack. A cursor the backend no longer accepts makes the
//    client start again from page 1, and the view says so by going back to page 1.
// 4. A record is shown once even if the store sent it twice (the mock's duplicate fault). A failed reply shows the
//    error state and nothing of the page (no partial page).
// 5. After **Next** or **Previous** focus moves to the list heading and a live region says "Showing 26 to 50".
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { EmptyState } from "../shell/EmptyState";
import { ErrorState } from "../components/ErrorState";
import { InAppLink } from "../components/InAppLink";
import { LoadingState } from "../components/LoadingState";
import { MASKED_FIELD_WORD, MaskedValue } from "../components/MaskedValue";
import { SecondaryButton } from "../components/SecondaryButton";
import { navigate } from "../shell/routing";
import { Card } from "../theme-components/Card";
import { FieldValue, type FieldKind } from "./FieldValue";
import { RoleLens } from "../role-lens/RoleLens";
import { RoleLensBusy } from "../role-lens/RoleLensBusy";
import { RoleLensEmpty } from "../role-lens/RoleLensEmpty";
import { RoleLensSummary } from "../role-lens/RoleLensSummary";
import { lensQueryOf, isBusyProblem } from "../role-lens/role-lens-client";
import { useOptionalRoleLens } from "../role-lens/role-lens-session";
import { W15_MAY_BE_SHORT } from "../role-lens/role-lens-words";
import { ListFilterBar, type ListFilter } from "./ListFilterBar";
import { ListPager, showingWords } from "./ListPager";
import { ListSearch } from "./ListSearch";
import { readListViewState, saveListViewState, type ListViewState } from "./list-view-state";
import { useRegisterPaletteEntries } from "./palette-hook";
import { PersonalViewChart, type ReadChartRows } from "./personal-views/PersonalViewChart";
import { PersonalViewsMenu } from "./personal-views/PersonalViewsMenu";
import type { PersonalViewsClient } from "./personal-views/personal-views-client";
import { usePersonalViews } from "./personal-views/usePersonalViews";
import { problemMessage } from "./problem-messages";
import { RecordsProblem, type ProblemKind, type RecordView } from "./records-client";
import { useRecordsSession } from "./records-context";
import { ViewToggle } from "./ViewToggle";
import "./records.css";

export type { ListFilter };

/** The six record types a role lens applies to (F-015 FR-004); any other list shows no lens. */
const LENS_TABLES: readonly string[] = ["interaction", "issue", "commitment", "risk", "document", "position"];

export interface ListColumn {
  field: string;
  /** The column's heading: "Title". */
  label: string;
  sortable?: boolean;
  kind?: FieldKind;
}

type SortOrder = "asc" | "desc";

export interface RecordListProps {
  /** Key of the session view state. */
  listId: string;
  table: string;
  /** The list's heading, for example "Issues". */
  heading: string;
  /** 1 to 30 columns; the first is the record's name and opens it. The fields asked for are exactly these. */
  columns: readonly ListColumn[];
  defaultSort: { field: string; order: SortOrder };
  filters?: readonly ListFilter[];
  views: "table" | "cards" | "both";
  /** What the list says when it has nothing to show, and the action offered then (only if the user may create). */
  emptyState: { sentence: string; action?: { label: string; run: () => void } };
  showArchivedOption?: boolean;
  /** Places at the top for later features; an unfilled place is not shown (FR-011). */
  slots?: { roleFilter?: ReactNode; personalFilters?: ReactNode; charts?: ReactNode; export?: ReactNode };
  /** The address that opens one record. */
  recordPath: (id: string) => string;
  /** What the search box searches, for its label: "Search issues". */
  searchLabel: string;
  /**
   * Given, the list offers saved views under its `listId`: they fill the `personalFilters` and `charts` places
   * (F-027 FR-021, FR-022). Make it once with `useMemo`.
   */
  personalViewsClient?: PersonalViewsClient;
}

// Each reply carries the key of the view it was asked for: a reply for another view is never shown as this one's.
type Loaded =
  | { status: "loading" }
  | { status: "failed"; forView: string; kind: ProblemKind }
  | { status: "ready"; forView: string; records: RecordView[]; pageSize: number; nextCursor?: string; lensComplete?: boolean };

const SORT_WORDS: Record<SortOrder, string> = { asc: "ascending", desc: "descending" };

/** Each record once, in the order first seen (the mock's duplicate fault sends some twice). */
function onceEach(records: readonly RecordView[]): RecordView[] {
  const seen = new Set<string>();
  return records.filter((record) => (seen.has(record.id) ? false : (seen.add(record.id), true)));
}

/** A copy of the view that starts again at page 1: any change other than paging does this (FR-010). */
function fromPageOne(view: ListViewState): ListViewState {
  return { ...view, page: 1, cursorStack: [] };
}

export function RecordList(props: RecordListProps) {
  const { listId, table, heading, columns, defaultSort, filters = [], views, emptyState, showArchivedOption = false, slots = {}, recordPath, searchLabel } = props;
  const { client, userId } = useRecordsSession();
  const [view, setView] = useState<ListViewState>(() => {
    const kept = readListViewState(userId, listId);
    // A list that offers one view only shows that one, whatever was kept.
    return views === "both" ? kept : { ...kept, view: views };
  });
  const [lastReply, setLastReply] = useState<Loaded>({ status: "loading" });
  const [announcement, setAnnouncement] = useState("");
  const [attempt, setAttempt] = useState(0);
  const listHeading = useRef<HTMLHeadingElement>(null);
  const movedPage = useRef(false);
  const headingId = useId();

  // Every change of the view is kept for the session, so coming back shows it again (FR-015).
  const changeView = useCallback((next: ListViewState) => {
    saveListViewState(userId, listId, next);
    setView(next);
  }, [listId, userId]);

  const fields = columns.map((column) => column.field);
  const fieldsKey = fields.join(",");
  const cursor = view.page === 1 ? undefined : view.cursorStack[view.page - 2];
  const filterKey = JSON.stringify(view.filter);

  // What makes one view different from another for the backend, plus the page and Try again count.
  // The lens is part of the view: a new choice asks again from page 1 (the cursor is bound to the lens).
  const roleLens = useOptionalRoleLens();
  const lensOn = roleLens !== undefined && LENS_TABLES.includes(table);
  const lens = lensOn ? lensQueryOf(roleLens.choice) : undefined;
  const lensKey = JSON.stringify(lens ?? {});
  const lensSet = lensOn && Object.keys(lens ?? {}).length > 0;
  const viewKey = JSON.stringify([table, fieldsKey, view.keyword, filterKey, view.sort, view.includeArchived, view.page, cursor, attempt, lensKey]);

  // A new lens choice goes back to page 1, as any change other than paging does (FR-010).
  const lastLens = useRef(lensKey);
  useEffect(() => {
    if (lastLens.current === lensKey) return;
    lastLens.current = lensKey;
    if (view.page !== 1) changeView(fromPageOne(view));
  }, [lensKey, view, changeView]);

  // One request per view; a reply to an older view is dropped.
  useEffect(() => {
    let current = true;
    const asked = fieldsKey.split(",");
    const lensParts = JSON.parse(lensKey) as { internalRole?: string; externalRole?: string };
    const request = view.keyword !== undefined
      ? client.searchRecords(table, { keyword: view.keyword, fields: asked, cursor, lens: lensParts })
      : client.listRecords(table, {
        lens: lensParts,
        fields: asked,
        filter: JSON.parse(filterKey) as Record<string, string>,
        sort: view.sort?.field,
        order: view.sort?.order,
        includeArchived: view.includeArchived,
        cursor,
      });
    request.then(
      ({ page, startedAgain }) => {
        if (!current) return;
        // The cursor no longer fitted and the client fetched page 1: the view goes back to page 1, which asks again.
        if (startedAgain) changeView(fromPageOne(view));
        setLastReply({ status: "ready", forView: viewKey, records: onceEach(page.records), pageSize: page.pageSize, nextCursor: page.nextCursor, lensComplete: page.lensComplete });
      },
      (problem: unknown) => {
        if (!current) return;
        setLastReply({ status: "failed", forView: viewKey, kind: problem instanceof RecordsProblem ? problem.kind : "unavailable" });
      },
    );
    return () => { current = false; };
    // `viewKey` stands for every value of the view the request reads; listing `view` itself would ask on every render.
  }, [client, viewKey]);

  // Until the reply for this view arrives the list is loading: an older page is never shown under the new page's words.
  const loaded: Loaded = lastReply.status !== "loading" && lastReply.forView === viewKey ? lastReply : { status: "loading" };

  // After a page change: focus to the list heading, and say where the page sits (FR-038).
  const shown = loaded.status === "ready" && loaded.records.length > 0 ? showingWords(view.page, loaded.pageSize, loaded.records.length) : undefined;
  useEffect(() => {
    if (!movedPage.current || loaded.status === "loading") return;
    movedPage.current = false;
    listHeading.current?.focus();
    if (shown !== undefined) setAnnouncement(shown);
  }, [loaded, shown]);

  function goToPage(next: ListViewState) {
    movedPage.current = true;
    changeView(next);
  }

  function next() {
    if (loaded.status !== "ready" || loaded.nextCursor === undefined) return;
    goToPage({ ...view, page: view.page + 1, cursorStack: [...view.cursorStack.slice(0, view.page - 1), loaded.nextCursor] });
  }

  function previous() {
    goToPage({ ...view, page: view.page - 1, cursorStack: view.cursorStack.slice(0, Math.max(view.page - 2, 0)) });
  }

  const sort = view.sort ?? defaultSort;
  function sortBy(field: string) {
    const order: SortOrder = sort.field === field && sort.order === "asc" ? "desc" : "asc";
    changeView(fromPageOne({ ...view, sort: { field, order } }));
  }

  function setFilter(field: string, value: string | undefined) {
    const filter = { ...view.filter };
    if (value === undefined) delete filter[field];
    else filter[field] = value;
    changeView(fromPageOne({ ...view, filter }));
  }

  // The palette lists "Go to record" for each record on the shown page while the list is shown (FR-044, Story 3
  // scenario 10, T039); the key changes with the page, so it never offers a record that is no longer on screen.
  const pageRecords = loaded.status === "ready" ? loaded.records : [];
  useRegisterPaletteEntries(`list:${listId}:${pageRecords.map((record) => record.id).join(",")}`, pageRecords.map((record) => ({
    id: `go-to-record:${record.id}`,
    label: `Go to record: ${nameWords(record, columns[0])}`,
    run: () => openRecord(recordPath, record.id),
  })));

  const searching = view.keyword !== undefined;
  const sortLabel = columns.find((column) => column.field === sort.field)?.label ?? sort.field;
  const { personalViews, readChartRows } = useRecordViews(props, view, changeView);
  const filled = {
    ...slots,
    roleFilter: slots.roleFilter ?? (lensOn ? <><RoleLens /><RoleLensSummary /></> : undefined),
    personalFilters: slots.personalFilters ?? (personalViews && <PersonalViewsMenu views={personalViews} />),
    charts: slots.charts ?? (personalViews && !searching && (
      <PersonalViewChart views={personalViews} rowsKey={JSON.stringify([table, view.filter, view.includeArchived])} readRows={readChartRows} />
    )),
  };
  const filledSlots = [filled.roleFilter, filled.personalFilters, filled.charts, filled.export].filter((slot) => slot !== undefined && slot !== null && slot !== false);

  return (
    <section aria-labelledby={headingId} data-testid="record-list" data-list-id={listId}>
      <h2 id={headingId} ref={listHeading} tabIndex={-1} data-testid="list-heading" className="record-list-heading">{heading}</h2>
      {filledSlots.length > 0 && (
        <div data-testid="list-slots">
          {filled.roleFilter !== undefined && <div data-testid="slot-role-filter">{filled.roleFilter}</div>}
          {filled.personalFilters !== undefined && <div data-testid="slot-personal-filters">{filled.personalFilters}</div>}
          {filled.charts !== undefined && <div data-testid="slot-charts">{filled.charts}</div>}
          {filled.export !== undefined && <div data-testid="slot-export">{filled.export}</div>}
        </div>
      )}
      <Card testId="list-controls">
        <ListSearch
          label={searchLabel}
          keyword={view.keyword}
          onSearch={(keyword) => changeView(fromPageOne({ ...view, keyword }))}
          onClear={() => changeView(fromPageOne({ ...view, keyword: undefined }))}
        />
        {/* The search door takes no filter or sort, so they are offered on the full list only. */}
        {!searching && filters.length > 0 && (
          <ListFilterBar filters={filters} active={view.filter} onChange={setFilter} onClear={() => changeView(fromPageOne({ ...view, filter: {} }))} />
        )}
        {searching && <p data-testid="search-words" className="list-words">Showing records that match “{view.keyword}”.</p>}
        <div className="list-tools">
          {showArchivedOption && !searching && (
            <label>
              <input
                type="checkbox"
                checked={view.includeArchived}
                onChange={(event) => changeView(fromPageOne({ ...view, includeArchived: event.target.checked }))}
              />
              {" "}Show archived
            </label>
          )}
          {views === "both" && <ViewToggle view={view.view} onChange={(choice) => changeView({ ...view, view: choice })} />}
        </div>
      </Card>
      <p aria-live="polite" className="visually-hidden" data-testid="list-announcement">{announcement}</p>
      <ListBody
        loaded={loaded}
        view={view.view}
        columns={columns}
        sort={searching ? undefined : sort}
        sortWords={`sorted by ${sortLabel}, ${SORT_WORDS[sort.order]}`}
        onSort={sortBy}
        recordPath={recordPath}
        emptyState={emptyState}
        lensSet={lensSet}
        onTryAgain={() => setAttempt((count) => count + 1)}
      />
      {lensSet && loaded.status === "ready" && loaded.records.length > 0 && loaded.lensComplete === false && (
        <p data-testid="role-lens-may-be-short" className="list-words">{W15_MAY_BE_SHORT}</p>
      )}
      {loaded.status === "ready" && loaded.records.length > 0 && (
        <ListPager
          words={shown ?? ""}
          hasPrevious={view.page > 1}
          hasNext={loaded.nextCursor !== undefined}
          onPrevious={previous}
          onNext={next}
        />
      )}
    </section>
  );
}

/**
 * The list's saved views (F-027): a view keeps the filters; its chart counts the rows of those filters, read through
 * the same records door as the list, with the one column it counts.
 */
function useRecordViews(props: RecordListProps, view: ListViewState, changeView: (next: ListViewState) => void) {
  const { listId, table, columns, filters = [], personalViewsClient } = props;
  const { client } = useRecordsSession();
  const personalViews = usePersonalViews(personalViewsClient === undefined ? undefined : {
    client: personalViewsClient,
    listId,
    currentFilters: Object.entries(view.filter).map(([name, value]) => ({
      name, value, recordTable: filters.find((filter) => filter.field === name)?.recordTable,
    })),
    applyFilters: (filters) => changeView(fromPageOne({ ...view, filter: Object.fromEntries(filters.map((filter) => [filter.name, filter.value])), keyword: undefined })),
    chartColumns: columns,
  });

  const readChartRows: ReadChartRows = async (column, cursor) => {
    const { page } = await client.listRecords(table, { fields: [column], filter: view.filter, includeArchived: view.includeArchived, pageSize: 100, cursor });
    const rows = page.records.map((record) => ({
      id: record.id,
      value: record.maskedFields.includes(column) ? MASKED_FIELD_WORD : String(record.fields[column] ?? ""),
    }));
    return { rows, nextCursor: page.nextCursor };
  };

  return { personalViews, readChartRows };
}

interface ListBodyProps {
  loaded: Loaded;
  view: "table" | "cards";
  columns: readonly ListColumn[];
  /** Undefined while searching: search results come in the store's order and cannot be sorted. */
  sort?: { field: string; order: SortOrder };
  sortWords: string;
  onSort: (field: string) => void;
  recordPath: (id: string) => string;
  emptyState: RecordListProps["emptyState"];
  /** True when a role is chosen on a list the lens applies to: the busy and empty words are the lens's. */
  lensSet: boolean;
  onTryAgain: () => void;
}

/** The four states, then the records as a table or as cards. */
function ListBody({ loaded, view, columns, sort, sortWords, onSort, recordPath, emptyState, lensSet, onTryAgain }: ListBodyProps) {
  if (loaded.status === "loading") return <LoadingState />;
  // The hub could not filter (503, 429 or no answer): W-10 and Try again, and nothing is shown as filtered (NFR-UX-09).
  if (loaded.status === "failed" && lensSet && isBusyProblem(new RecordsProblem(loaded.kind))) return <RoleLensBusy onTryAgain={onTryAgain} />;
  if (loaded.status === "failed") {
    const message = problemMessage(loaded.kind, "read");
    return <ErrorState message={message.lines.join(" ")} onTryAgain={message.action === "try_again" ? onTryAgain : undefined} />;
  }
  if (loaded.records.length === 0 && lensSet) return <RoleLensEmpty />;
  if (loaded.records.length === 0) {
    // An empty result and a match on hidden records only look the same: no count (FR-012).
    const action = emptyState.action;
    return <EmptyState text={emptyState.sentence} action={action ? <SecondaryButton label={action.label} onClick={action.run} /> : null} />;
  }
  if (view === "cards") return <RecordCards records={loaded.records} columns={columns} recordPath={recordPath} />;
  return <RecordTable records={loaded.records} columns={columns} sort={sort} sortWords={sortWords} onSort={onSort} recordPath={recordPath} />;
}

/** The words of a record's name: "Hidden" when masked (FR-019), "Open record" when empty, else the name. */
function nameWords(record: RecordView, column: ListColumn): string {
  if (record.maskedFields.includes(column.field)) return MASKED_FIELD_WORD;
  const name = record.fields[column.field];
  return name === undefined || name === null || name === "" ? "Open record" : String(name);
}

/**
 * Opens one record. The row's link opens the same address the same way (InAppLink calls `navigate`), and the
 * palette's "Go to record" entries call this (FR-044, T039).
 */
function openRecord(recordPath: (id: string) => string, id: string): void {
  navigate(recordPath(id));
}

/**
 * The record's name, as the link that opens it, with "Archived" in words when it is archived (FR-013). A masked name
 * shows "Hidden" with the lock, as any masked field does (FR-019, W3).
 */
function NameCell({ record, column, recordPath }: { record: RecordView; column: ListColumn; recordPath: (id: string) => string }) {
  const masked = record.maskedFields.includes(column.field);
  return (
    <>
      <InAppLink path={recordPath(record.id)}>
        {masked ? <MaskedValue /> : nameWords(record, column)}
      </InAppLink>
      {record.state === "archived" && <span data-testid="archived-marker"> (Archived)</span>}
    </>
  );
}

interface RecordTableProps {
  records: readonly RecordView[];
  columns: readonly ListColumn[];
  sort?: { field: string; order: SortOrder };
  sortWords: string;
  onSort: (field: string) => void;
  recordPath: (id: string) => string;
}

function RecordTable({ records, columns, sort, sortWords, onSort, recordPath }: RecordTableProps) {
  const [nameColumn, ...otherColumns] = columns;
  return (
    <div className="list-table-wrap">
      <table data-testid="list-table" className="list-table">
        {sort !== undefined && <caption className="visually-hidden" data-testid="sort-words">{sortWords}</caption>}
        <thead>
          <tr>
            {columns.map((column) => {
              const sorted = sort?.field === column.field ? sort.order : undefined;
              return (
                <th key={column.field} scope="col" aria-sort={sorted === undefined ? undefined : sorted === "asc" ? "ascending" : "descending"}>
                  {column.sortable && sort !== undefined ? (
                    <button type="button" className="sort-button" onClick={() => onSort(column.field)} data-testid={`sort-${column.field}`}>
                      {column.label}
                      {sorted !== undefined && <span aria-hidden="true">{sorted === "asc" ? " ▲" : " ▼"}</span>}
                    </button>
                  ) : column.label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id} data-record-id={record.id}>
              <th scope="row">
                <NameCell record={record} column={nameColumn} recordPath={recordPath} />
              </th>
              {otherColumns.map((column) => (
                <td key={column.field}><FieldValue record={record} field={column.field} kind={column.kind} /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RecordCards({ records, columns, recordPath }: { records: readonly RecordView[]; columns: readonly ListColumn[]; recordPath: (id: string) => string }) {
  const [nameColumn, ...otherColumns] = columns;
  return (
    <ul data-testid="list-cards" className="list-cards">
      {records.map((record) => (
        <li key={record.id} data-record-id={record.id} className="list-card">
          <p className="list-card-name"><NameCell record={record} column={nameColumn} recordPath={recordPath} /></p>
          <dl className="list-card-facts">
            {otherColumns.map((column) => (
              <div key={column.field} className="list-card-fact">
                <dt>{column.label}:</dt>
                <dd><FieldValue record={record} field={column.field} kind={column.kind} /></dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}
