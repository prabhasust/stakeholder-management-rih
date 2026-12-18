// F-045 T051 (FR-003, FR-004, FR-015, NFR-UX-04; screen W1, `policy-watch-list`): the policy items and consultations the user may open,
// as a table or as cards, with filters for kind, organisation and Open or Closed, and a sort. The list is the backend's: an item the user
// may not open is not in it. Only the cursors of pages already seen are kept, in memory. Item text is shown as text, never as markup.
import { useCallback, useEffect, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { formatDate } from "../../shared/format/date-time";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { ViewToggle, type ListView } from "../../shared/records/ViewToggle";
import { EmptyState } from "../../shared/shell/EmptyState";
import { Card } from "../../shared/theme-components/Card";
import { FilterPills } from "../../shared/theme-components/FilterPills";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { ListRow } from "../../shared/theme-components/ListRow";
import { Page } from "../../shared/theme-components/Page";
import { Toolbar } from "../../shared/theme-components/Toolbar";
import { WATCH_PAGE_SIZE, type PolicyWatchClient, type WatchListPage as ListReply, type WatchListQuery, type WatchListRow, type WatchSort } from "./policy-watch-client";
import { READ_FAILED_WORDS, WATCH_WORDS } from "./policy-watch-messages";
import { watchItemPath } from "./policy-watch-paths";
import { usePolicyWatchClient } from "./policy-watch-session";
import { kindIcon, WatchKind, WatchStatus } from "./WatchItemSignals";
import { SubmissionPill } from "./WatchSubmission";

type Filters = Pick<WatchListQuery, "kind" | "organisation" | "consultationStatus">;

type View =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; items: readonly WatchListRow[]; nextCursor?: string; health: ListReply["sourceHealth"] };

const KIND_PILLS = [
  { value: "", label: "All" },
  { value: "policy_item", label: "Policy items" },
  { value: "consultation", label: "Consultations" },
];
const STATUS_OPTIONS = [{ value: "open", label: WATCH_WORDS.statusOpen }, { value: "closed", label: WATCH_WORDS.statusClosed }];
const SORT_OPTIONS = [{ value: "closing-soonest", label: "Closing soonest" }, { value: "closing-latest", label: "Closing latest" }];

const closingWords = (item: WatchListRow) => (item.closesAt === undefined ? "" : formatDate(item.closesAt));

/** The submission states of a row, each once, as an icon and words beside the row's Open or Closed (never the receipt id). */
function RowSubmissions({ item }: { item: WatchListRow }) {
  const states = [...new Set((item.receipts ?? []).map((receipt) => receipt.status))];
  return <>{states.map((status) => <SubmissionPill key={status} status={status} />)}</>;
}

/** UI-F045-10: an icon and words, shown only while the latest read of the public sources has not finished. */
function ReadBanner({ health }: { health: ListReply["sourceHealth"] }) {
  if (!health.latestReadFailed) return null;
  return (
    <p data-testid="watch-read-banner" role="status">
      <Icon name="error" />{" "}
      {health.lastSuccessAt !== undefined && `${READ_FAILED_WORDS.lastRead(formatDate(health.lastSuccessAt))} `}
      {READ_FAILED_WORDS.didNotFinish}
    </p>
  );
}

function WatchTable({ items }: { items: readonly WatchListRow[] }) {
  return (
    <table>
      <caption className="visually-hidden">Policy items and consultations</caption>
      <thead>
        <tr><th scope="col">Title</th><th scope="col">Kind</th><th scope="col">Organisation</th><th scope="col">Published</th><th scope="col">Closes</th><th scope="col">Status</th><th scope="col">Submission</th></tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.id} data-testid="watch-row">
            <th scope="row"><InAppLink path={watchItemPath(item.id)}>{item.title}</InAppLink></th>
            <td><WatchKind kind={item.kind} /></td>
            <td>{item.organisationName}</td>
            <td>{formatDate(item.publishedAt)}</td>
            <td>{closingWords(item)}</td>
            <td><WatchStatus status={item.consultationStatus} /></td>
            <td><RowSubmissions item={item} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function WatchCards({ items }: { items: readonly WatchListRow[] }) {
  return (
    <div className="watch-cards">
      {items.map((item) => (
        <Card key={item.id} testId="watch-card">
          <ListRow
            icon={kindIcon(item.kind)}
            title={<InAppLink path={watchItemPath(item.id)}>{item.title}</InAppLink>}
            secondary={`${item.organisationName} · Published ${formatDate(item.publishedAt)}${item.closesAt === undefined ? "" : ` · Closes ${closingWords(item)}`}`}
          >
            <WatchKind kind={item.kind} />
            <WatchStatus status={item.consultationStatus} />
            <RowSubmissions item={item} />
          </ListRow>
        </Card>
      ))}
    </div>
  );
}

export function WatchList({ client }: { client: PolicyWatchClient }) {
  const [filters, setFilters] = useState<Filters>({});
  const [sort, setSort] = useState<WatchSort>("published-newest");
  // cursors[n] is the cursor that opens page n + 1; page 1 has none.
  const [cursors, setCursors] = useState<Array<string | undefined>>([undefined]);
  const [listView, setListView] = useState<ListView>("table");
  const [organisations, setOrganisations] = useState<readonly string[]>([]);
  const [view, setView] = useState<View>({ state: "loading" });
  const page = cursors.length;
  const cursor = cursors[cursors.length - 1];

  const read = useCallback(async () => {
    setView({ state: "loading" });
    try {
      const reply: ListReply = await client.listItems({ ...filters, sort, cursor });
      setOrganisations(reply.organisations ?? []);
      setView({ state: "ready", items: reply.items, nextCursor: reply.nextCursor, health: reply.sourceHealth });
    } catch (error) {
      setView({ state: "error", message: problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "read").lines.join(" ") });
    }
  }, [client, filters, sort, cursor]);
  useEffect(() => { void read(); }, [read]);

  // A new filter or sort starts again at page 1.
  const change = (next: Filters, nextSort: WatchSort = sort) => {
    setFilters(next);
    setSort(nextSort);
    setCursors([undefined]);
  };
  const filtersSet = filters.kind !== undefined || filters.organisation !== undefined || filters.consultationStatus !== undefined;

  return (
    <div data-testid="policy-watch-list">
      <Page
        description="Policy items and consultations from the public sources the hub reads."
        filters={
          <FilterPills label="Show" value={filters.kind ?? ""} options={KIND_PILLS} onChange={(value) => change({ ...filters, kind: (value || undefined) as Filters["kind"] })} />
        }
      >
        <Toolbar>
          <FilterSelect label="Organisation" value={filters.organisation} options={organisations.map((name) => ({ value: name, label: name }))} onChange={(organisation) => change({ ...filters, organisation })} />
          <FilterSelect label="Status" value={filters.consultationStatus} options={STATUS_OPTIONS} onChange={(status) => change({ ...filters, consultationStatus: status as Filters["consultationStatus"] })} />
          <FilterSelect label="Sort by" value={sort === "published-newest" ? undefined : sort} anyLabel="Newest published" options={SORT_OPTIONS} onChange={(value) => change(filters, (value ?? "published-newest") as WatchSort)} />
          <ViewToggle view={listView} onChange={setListView} />
        </Toolbar>
        {view.state === "ready" && <ReadBanner health={view.health} />}
        {view.state === "loading" && <LoadingState />}
        {view.state === "error" && <ErrorState message={view.message} onTryAgain={() => { void read(); }} />}
        {view.state === "ready" && view.items.length === 0 && (filtersSet
          ? <EmptyState text={WATCH_WORDS.noMatch} action={<SecondaryButton label={WATCH_WORDS.clearFilters} onClick={() => change({})} />} />
          : <EmptyState text={WATCH_WORDS.empty} action={<span>{WATCH_WORDS.emptyHint}</span>} />)}
        {view.state === "ready" && view.items.length > 0 && (
          <>
            {listView === "table" ? <WatchTable items={view.items} /> : <WatchCards items={view.items} />}
            <ListPager
              words={showingWords(page, WATCH_PAGE_SIZE, view.items.length)} hasPrevious={page > 1} hasNext={view.nextCursor !== undefined}
              onPrevious={() => setCursors(cursors.slice(0, -1))} onNext={() => { if (view.nextCursor !== undefined) setCursors([...cursors, view.nextCursor]); }}
            />
          </>
        )}
      </Page>
    </div>
  );
}

export function WatchListPage() {
  return <WatchList client={usePolicyWatchClient()} />;
}
