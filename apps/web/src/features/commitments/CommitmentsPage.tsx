// The commitments screen (F-021 FR-017, FR-019, FR-021, FR-022; UI-02 S-1, S-2): the commitments the user may open as a table, the
// "Overdue" group first and then "Due soon", or as a board of four columns, under the same filters. "Show as table" keeps the
// order. There is no saved-views menu, quick-view drawer or inline editing; the place for the saved-views menu is kept, empty,
// so a later feature can fill it without moving the toolbar (FR-022). Nothing is offered that the user's rights do not allow.
// Owner, 15 Dec 2026: the look of Home and the capture inbox. The view switch and every filter sit in one panel under a header
// band, and each group of rows is a panel of its own with its name in the band, so the columns of every group line up.
import { useEffect, useState } from "react";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { PinnedGroups } from "../../shared/records/PinnedGroups";
import { useMayCreate } from "../../shared/records/useMayCreate";
import { EmptyState } from "../../shared/shell/EmptyState";
import { navigate } from "../../shared/shell/routing";
import { FilterPills } from "../../shared/theme-components/FilterPills";
import { Page } from "../../shared/theme-components/Page";
import { ListExport } from "../migration/ListExport";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { BoardColumnName, CommitmentPage } from "./commitment-client";
import { filtersOf, modeOf, useCommitmentListView, type ListViewControls } from "./commitment-list-view";
import { COMMITMENT_WORDS } from "./commitment-messages";
import { NEW_COMMITMENT_PATH, REMOVED_COMMITMENTS_PATH } from "./commitment-paths";
import { useCommitmentClient } from "./commitment-session";
import { CommitmentBoardView } from "./CommitmentBoardView";
import { CommitmentFilterBar } from "./CommitmentFilterBar";
import { CommitmentTable } from "./CommitmentTable";
import "../register/register.css";
import "./commitments.css";

const MODES = [{ value: "table", label: "Table" }, { value: "board", label: "Board" }];

/** The rows of one page, each pinned group's together and the rest after them; the page's order already puts them so. */
function Rows({ page }: { page: CommitmentPage }) {
  const overdue = page.rows.filter((row) => row.pinnedGroup === "overdue");
  const dueSoon = page.rows.filter((row) => row.pinnedGroup === "due-soon");
  const rest = page.rows.filter((row) => row.pinnedGroup === null);
  // The same test PinnedGroups makes: a group is drawn when it holds any commitment.
  const hasGroups = page.groupTotals.overdue > 0 || page.groupTotals.dueSoon > 0;
  return (
    <>
      <PinnedGroups groups={[
        { id: "overdue", title: "Overdue", count: page.groupTotals.overdue, children: <CommitmentTable rows={overdue} label="Overdue commitments" /> },
        { id: "due-soon", title: "Due soon", count: page.groupTotals.dueSoon, children: <CommitmentTable rows={dueSoon} label="Commitments due soon" /> },
      ]} />
      {rest.length > 0 && (
        <section className="pinned-group commitment-other">
          {hasGroups && <h3 className="pinned-group-heading"><Icon name="commitments" />Other commitments</h3>}
          <CommitmentTable rows={rest} label="Commitments" />
        </section>
      )}
    </>
  );
}

function ListTable({ state, mayCreate }: { state: ListViewControls; mayCreate: boolean }) {
  const client = useCommitmentClient();
  const { view, toPage, clearAll } = state;
  const filters = filtersOf(view);
  const cursor = view.page === 1 ? undefined : view.cursorStack[view.page - 2];
  const read = useRegisterRead(`commitments:${JSON.stringify([filters, cursor])}`, () => client.listCommitments({ ...filters, cursor }));
  const narrowed = view.keyword !== undefined || Object.keys(view.filter).some((name) => name !== "view");
  return (
    <ReadStateView state={read.state} tryAgain={read.tryAgain}>
      {(page) => (
        <>
          <h2 className="commitment-heading">Commitments ({page.total})</h2>
          {!page.complete && <p role="status">{COMMITMENT_WORDS.mayNotBeComplete}</p>}
          {page.rows.length === 0
            // An empty result and a match on hidden commitments only look the same.
            ? (narrowed
              ? <EmptyState text="No commitments match these filters." action={<SecondaryButton label="Clear all filters" onClick={clearAll} />} />
              : <EmptyState text="No commitments yet." action={mayCreate ? <PrimaryButton label="New commitment" onClick={() => navigate(NEW_COMMITMENT_PATH)} /> : null} />)
            : (
              <>
                <Rows page={page} />
                <ListPager
                  words={showingWords(view.page, page.pageSize, page.rows.length)}
                  hasPrevious={view.page > 1}
                  hasNext={page.nextCursor !== undefined}
                  onPrevious={() => toPage(view.page - 1, view.cursorStack.slice(0, Math.max(view.page - 2, 0)))}
                  onNext={() => toPage(view.page + 1, [...view.cursorStack.slice(0, view.page - 1), page.nextCursor!])}
                />
              </>
            )}
        </>
      )}
    </ReadStateView>
  );
}

/** Whether the removed list holds anything for this user: the link is shown only then, so a user it is empty for is not told of it. */
function useHasRemoved(): boolean {
  const client = useCommitmentClient();
  const [has, setHas] = useState(false);
  useEffect(() => {
    let current = true;
    client.listRemovedCommitments({}).then((page) => { if (current) setHas(page.items.length > 0); }, () => {});
    return () => { current = false; };
  }, [client]);
  return has;
}

export function CommitmentsPage() {
  const state = useCommitmentListView();
  const mode = modeOf(state.view);
  const mayCreate = useMayCreate();
  const hasRemoved = useHasRemoved();
  const showColumn = (column: BoardColumnName) => state.setFilters({ view: undefined, column });
  return (
    <section data-testid="commitments-page" className="commitments-page" aria-label="Commitments">
      <Page
        description="Commitments you can open. Overdue ones come first."
        actions={(
          <>
            {mayCreate && <PrimaryButton label="New commitment" onClick={() => navigate(NEW_COMMITMENT_PATH)} />}
            <ListExport listId="commitments" />
          </>
        )}
      >
        <div className="theme-card commitment-controls">
          <div className="commitment-band">
            <span className="commitment-band-tile" aria-hidden="true"><Icon name="commitments" /></span>
            <div className="commitment-band-heading">
              <p className="commitment-band-area">Commitments</p>
              <h2 className="commitment-band-title">Find commitments</h2>
            </div>
            {/* The place for a saved-views menu (FR-022): kept, and empty. */}
            <div data-testid="saved-views-slot" className="commitment-saved-views" />
            {hasRemoved && <InAppLink path={REMOVED_COMMITMENTS_PATH} className="commitment-removed-link">See removed commitments</InAppLink>}
            <FilterPills label="View" value={mode} options={MODES} onChange={(value) => state.setFilters({ view: value === "table" ? undefined : value })} />
          </div>
          <CommitmentFilterBar state={state} />
        </div>
        {mode === "table"
          ? <ListTable state={state} mayCreate={mayCreate} />
          : <CommitmentBoardView filters={filtersOf(state.view)} onShowAll={showColumn} />}
      </Page>
    </section>
  );
}
