// F-026 T036 (FR-001, FR-006, FR-014, FR-015, FR-016; contracts/accountability-screens-ui.md UI-03, UI-07): the view's page.
// It reads the view and the filters from the address, asks the backend-for-frontend for one page, and shows it grouped by
// owner, with the total in words and the filters stated in words. Every number shown is the backend's, over the items
// this user may open. The states are F-013's: loading, F-013's error words with "Try again", and one empty sentence that
// is the same whether nothing exists or nothing is visible (FR-015).
// Owner, 15 Dec 2026: the look of Home and the capture inbox. The view switch and every filter sit in one panel under a
// header band, and each owner's items are a panel of their own; accountability.css holds the page's own look.
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { Icon } from "../../shared/components/Icon";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { problemMessage } from "../../shared/records/problem-messages";
import type { ProblemKind } from "../../shared/records/records-client";
import { ViewToggle } from "../../shared/records/ViewToggle";
import { EmptyState } from "../../shared/shell/EmptyState";
import { navigate, subscribeToPath } from "../../shared/shell/routing";
import { Callout } from "../../shared/theme-components/Callout";
import { Page } from "../../shared/theme-components/Page";
import { useRegisterRead } from "../register/useRegisterRead";
import type { AccountabilityClient, AccountabilityListPage, OwnerChoices } from "./accountability-client";
import { ACCOUNTABILITY_WORDS, totalWords } from "./accountability-messages";
import { AccountabilityFilterBar, type FoundStakeholder } from "./AccountabilityFilterBar";
import { addressOf, pathOf, type AccountabilityAddress } from "./accountability-paths";
import { AccountabilityBoardTable } from "./AccountabilityBoardTable";
import { AccountabilityBoardView } from "./AccountabilityBoardView";
import { AccountabilityOwnerList } from "./AccountabilityOwnerList";
import "../register/register.css";
import "./accountability.css";

/** Where the filter bar gets its choices: the owner choices come from the client, the others from F-014. */
export interface FilterSources {
  roles: ReadonlyArray<{ value: string; label: string }>;
  searchStakeholders: (keyword: string) => Promise<FoundStakeholder[]>;
}

const NO_SOURCES: FilterSources = { roles: [], searchStakeholders: async () => [] };

/** The hub view switch: its table choice is the list, its cards choice the board. A view change keeps the filters. */
function ViewSwitch({ address }: { address: AccountabilityAddress }) {
  return (
    <ViewToggle view={address.view === "board" ? "cards" : "table"}
      onChange={(view) => navigate(pathOf({ ...address, view: view === "cards" ? "board" : "list", column: undefined }))} />
  );
}

/** The panel over the list or board: a header band with the view switch, then the filters. */
function ControlsPanel({ address, extra, children }: { address: AccountabilityAddress; extra?: ReactNode; children: ReactNode }) {
  return (
    <div className="theme-card band-card accountability-controls">
      <div className="panel-band">
        <span className="panel-band-tile" aria-hidden="true"><Icon name="accountability" /></span>
        <div className="panel-band-heading">
          <p className="panel-band-area">Accountability</p>
          <h2 className="panel-band-title">Find items by owner</h2>
        </div>
        {extra}
        <ViewSwitch address={address} />
      </div>
      {children}
    </div>
  );
}

/** One page of the list, with the notes the reply calls for and the pager. */
function ListPageView({ page, address, pageNumber, continuedOwnerKey, onPage, owners, sources }: {
  page: AccountabilityListPage; address: AccountabilityAddress; pageNumber: number; continuedOwnerKey?: string;
  onPage: (move: "previous" | "next") => void; owners: OwnerChoices["owners"]; sources: FilterSources;
}) {
  return (
    <>
      <ControlsPanel address={address}>
        <AccountabilityFilterBar address={address} applied={page.appliedFilters} droppedFilters={page.droppedFilters} owners={owners}
          roles={sources.roles} searchStakeholders={sources.searchStakeholders} onChange={(next) => navigate(pathOf(next))} />
      </ControlsPanel>
      <p className="accountability-count" data-testid="accountability-total">{totalWords(page.total)}</p>
      {!page.complete && <Callout tone="amber">{ACCOUNTABILITY_WORDS.cutShort}</Callout>}
      {page.rows.length === 0 ? (
        <div data-testid="accountability-empty">
          <EmptyState text={ACCOUNTABILITY_WORDS.noMatch}
            action={<SecondaryButton label={ACCOUNTABILITY_WORDS.clearFilters} onClick={() => navigate(pathOf({ view: address.view }))} />} />
        </div>
      ) : (
        <>
          {address.view === "table"
            ? <AccountabilityBoardTable page={page} column={address.column} />
            : <AccountabilityOwnerList rows={page.rows} continuedOwnerKey={continuedOwnerKey} />}
          <ListPager
            words={showingWords(pageNumber, page.pageSize, page.rows.length)}
            hasPrevious={pageNumber > 1}
            hasNext={page.nextCursor !== undefined}
            onPrevious={() => onPage("previous")}
            onNext={() => onPage("next")}
          />
        </>
      )}
    </>
  );
}

/** F-013 words for a read that failed. UI-07: a busy hub is offered "Try again" too, not only an error. */
function ReadFailed({ kind, tryAgain }: { kind: ProblemKind; tryAgain: () => void }) {
  const message = problemMessage(kind, "read");
  const mayTryAgain = message.action === "try_again" || kind === "throttled";
  return <ErrorState message={message.lines.join(" ")} onTryAgain={mayTryAgain ? tryAgain : undefined} />;
}

/** The board: the filter bar, the four columns, and the way to the board table. */
function BoardArea({ client, address, owners, sources }: {
  client: AccountabilityClient; address: AccountabilityAddress; owners: OwnerChoices["owners"]; sources: FilterSources;
}) {
  const read = useRegisterRead(`accountability-board:${pathOf(address)}`, () => client.getBoard(address));
  if (read.state.status === "loading") return <LoadingState />;
  if (read.state.status === "failed") return <ReadFailed kind={read.state.kind} tryAgain={read.tryAgain} />;
  const board = read.state.value;
  return (
    <>
      <ControlsPanel address={address}
        extra={<SecondaryButton label={ACCOUNTABILITY_WORDS.showAsTable} onClick={() => navigate(pathOf({ ...address, view: "table" }))} />}>
        <AccountabilityFilterBar address={address} applied={board.appliedFilters} droppedFilters={board.droppedFilters} owners={owners}
          roles={sources.roles} searchStakeholders={sources.searchStakeholders} onChange={(next) => navigate(pathOf(next))} />
      </ControlsPanel>
      {!board.complete && <Callout tone="amber">{ACCOUNTABILITY_WORDS.cutShort}</Callout>}
      <AccountabilityBoardView board={board} status={address.status ?? "all-open"}
        onShowAll={(column) => navigate(pathOf({ ...address, view: "table", column }))}
        onIncludeClosed={() => navigate(pathOf({ ...address, status: "all" }))} />
    </>
  );
}

/** Where the reader is in the pages of one address: the cursors that led here, and the owner each page ended with. */
interface Paging { forPath: string; cursors: string[]; lastOwners: string[] }

function ListArea({ client, address, owners, sources }: {
  client: AccountabilityClient; address: AccountabilityAddress; owners: OwnerChoices["owners"]; sources: FilterSources;
}) {
  const path = pathOf(address);
  const [paging, setPaging] = useState<Paging>({ forPath: path, cursors: [], lastOwners: [] });
  // A new address starts again at page 1.
  const current = paging.forPath === path ? paging : { forPath: path, cursors: [], lastOwners: [] };
  const cursor = current.cursors.at(-1);
  // The board table is the list arranged by column (UI-02).
  const arrange = address.view === "table" ? "column" : "owner";
  const read = useRegisterRead(`accountability:${path}:${cursor ?? ""}`, () => client.listItems({ ...address, arrange, cursor }));
  if (read.state.status === "loading") return <LoadingState />;
  if (read.state.status === "failed") return <ReadFailed kind={read.state.kind} tryAgain={read.tryAgain} />;
  const page = read.state.value;
  const onPage = (move: "previous" | "next") => setPaging(move === "next"
    ? { forPath: path, cursors: [...current.cursors, page.nextCursor!], lastOwners: [...current.lastOwners, page.rows.at(-1)?.owner?.id ?? "no-owner"] }
    : { forPath: path, cursors: current.cursors.slice(0, -1), lastOwners: current.lastOwners.slice(0, -1) });
  return <ListPageView page={page} address={address} pageNumber={current.cursors.length + 1} continuedOwnerKey={current.lastOwners.at(-1)} onPage={onPage}
    owners={owners} sources={sources} />;
}

/** The page's name is the navigation item's title (F-010), shown by the shell as the one h1. */
export function AccountabilityPage({ client, title = "Accountability", sources = NO_SOURCES }: {
  client: AccountabilityClient; title?: string; sources?: FilterSources;
}) {
  const search = useSyncExternalStore(subscribeToPath, () => window.location.search);
  const address = addressOf(search);
  // The owner choices are read once. If they cannot be read the owner picker is empty; the list still works.
  const ownerRead = useRegisterRead("accountability-owners", () => client.listOwners());
  const owners = ownerRead.state.status === "ready" ? ownerRead.state.value.owners : [];
  return (
    <section data-testid="accountability-page" className="accountability-page" aria-label={title}>
      <Page description={ACCOUNTABILITY_WORDS.description}>
        {address.view === "board"
          ? <BoardArea client={client} address={address} owners={owners} sources={sources} />
          : <ListArea client={client} address={address} owners={owners} sources={sources} />}
      </Page>
    </section>
  );
}
