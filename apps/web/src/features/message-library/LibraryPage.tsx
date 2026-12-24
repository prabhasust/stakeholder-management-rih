// The message library (F-022 FR-011, FR-014, FR-023, UI-03): the positions the user may open, one a row, with title, type, issue, status, the
// marker for the audience of an open version, the review date, "Review overdue" and the sensitivity badge. Filters: type, status, and
// "My positions with a review overdue". Keyword search. What the user may open is decided by the backend; this screen draws what it sent.
import { useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { Icon } from "../../shared/components/Icon";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { formatDate } from "../../shared/format/date-time";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { EmptyState } from "../../shared/shell/EmptyState";
import { BandPanel } from "../../shared/theme-components/BandPanel";
import { chipOf, FilterChips } from "../../shared/theme-components/FilterChips";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { Page } from "../../shared/theme-components/Page";
import { NameCell, RecordTable } from "../../shared/theme-components/RecordTable";
import { SearchField } from "../../shared/theme-components/SearchField";
import { issuePathOf } from "../issues/issue-paths";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import { takeLibraryNotice } from "./library-notice";
import { positionPathOf } from "./library-paths";
import { useLibraryClient } from "./library-session";
import type { PositionCard, PositionListQuery } from "./library-types";
import { PositionStatusMark } from "./PositionStatusMark";
import "../register/register.css";

const TYPE_WORDS: Record<string, string> = {
  "position-statement": "Position statement", "key-message": "Key message", template: "Template", "question-handling-note": "Question-handling note",
};
const TYPE_OPTIONS = Object.entries(TYPE_WORDS).map(([value, label]) => ({ value, label }));
const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" }, { value: "in-review", label: "In review" }, { value: "approved", label: "Approved" },
  { value: "retired", label: "Retired" }, { value: "discarded", label: "Discarded" },
];
const EMPTY_WORDS = "No positions match. Clear the filters to see all positions you can open.";
/** The search doors refuse a shorter keyword. */
const SHORTEST_KEYWORD = 2;

export const typeWordsOf = (type: string): string => TYPE_WORDS[type] ?? type;

/** The words of the marker only the audience of an open version sees. */
const markerWords = (card: PositionCard): string | undefined =>
  card.openVersion === undefined ? undefined : card.openVersion.status === "draft" ? `Draft v${card.openVersion.number} in progress` : `v${card.openVersion.number} in review`;

const HEADINGS = ["Position", "Type", "Issue", "Status", "Review", "Sensitivity"];

function PositionRow({ card }: { card: PositionCard }) {
  const marker = markerWords(card);
  return (
    <tr data-position-id={card.id} data-testid="position-card">
      <NameCell icon="positions"><InAppLink path={positionPathOf(card.id)}>{card.title}</InAppLink></NameCell>
      <td>{typeWordsOf(card.positionType)}</td>
      <td data-label="Issue:">{card.issue === null ? "None" : <InAppLink path={issuePathOf(card.issue.id)}>{card.issue.title}</InAppLink>}</td>
      <td>
        <span className="record-cell-group">
          <PositionStatusMark status={card.viewerStatus} />
          {marker !== undefined && <span className="chip" data-testid="open-version-marker">{marker}</span>}
        </span>
      </td>
      <td>
        <span className="record-cell-group">
          {card.nextReviewDate !== undefined && card.nextReviewDate !== null && <span data-testid="review-date">Review {formatDate(card.nextReviewDate)}</span>}
          {card.reviewOverdue && <span className="chip status-pill-overdue" data-testid="review-overdue"><Icon name="overdue" /><span>Review overdue</span></span>}
        </span>
      </td>
      <td data-testid="sensitivity-badge"><SensitivityBadge level={card.sensitivity} /></td>
    </tr>
  );
}

export function LibraryPage() {
  const library = useLibraryClient();
  // A sentence left by the page the user came from (after a return that ended their sight of the position); said once.
  const [notice] = useState(takeLibraryNotice);
  const [filters, setFilters] = useState<Pick<PositionListQuery, "positionType" | "status" | "mine" | "reviewOverdue">>({});
  const [typed, setTyped] = useState("");
  const [cursors, setCursors] = useState<string[]>([]);
  const keyword = typed.trim().length >= SHORTEST_KEYWORD ? typed.trim() : undefined;
  const cursor = cursors.at(-1);
  const read = useRegisterRead(`positions:${JSON.stringify([filters, keyword, cursor])}`,
    () => (keyword === undefined ? library.listPositions({ ...filters, cursor }) : library.searchPositions(keyword, cursor)));
  const change = (next: typeof filters) => { setFilters(next); setCursors([]); };
  const chips = [...chipOf("positionType", "Type", TYPE_OPTIONS, filters.positionType), ...chipOf("status", "Status", STATUS_OPTIONS, filters.status)];
  const narrowed = keyword !== undefined || Object.values(filters).some((value) => value !== undefined);

  return (
    <section data-testid="library" aria-label="Message library">
      <Page
        description="Positions you can open. Only approved wording is wording to use."
        filters={(
          <BandPanel area="Message library" title="Find positions" icon="positions">
            <div className="filter-bar">
              <SearchField label="Search positions" value={typed} onChange={(value) => { setTyped(value); setCursors([]); }} />
              <FilterSelect label="Type" value={filters.positionType} options={TYPE_OPTIONS} onChange={(value) => change({ ...filters, positionType: value })} />
              <FilterSelect label="Status" value={filters.status} options={STATUS_OPTIONS} onChange={(value) => change({ ...filters, status: value })} />
              <label className="filter-check">
                <input type="checkbox" checked={filters.mine === true && filters.reviewOverdue === true}
                  onChange={(event) => change({ ...filters, mine: event.target.checked ? true : undefined, reviewOverdue: event.target.checked ? true : undefined })} />
                My positions with a review overdue
              </label>
            </div>
            <FilterChips chips={chips} onRemove={(key) => change({ ...filters, [key]: undefined })} onClear={() => change({ ...filters, positionType: undefined, status: undefined })} />
          </BandPanel>
        )}
      >
        {notice !== undefined && <p role="status" data-testid="library-notice">{notice}</p>}
        <ReadStateView state={read.state} tryAgain={read.tryAgain}>
          {(page) => (page.items.length === 0
            ? <EmptyState text={EMPTY_WORDS} action={narrowed ? <SecondaryButton label="Clear filters" onClick={() => { change({}); setTyped(""); }} /> : null} />
            : (
              <>
                <RecordTable label="Positions" headings={HEADINGS}>{page.items.map((card) => <PositionRow key={card.id} card={card} />)}</RecordTable>
                <ListPager
                  words={showingWords(cursors.length + 1, page.items.length, page.items.length)}
                  hasPrevious={cursors.length > 0}
                  hasNext={page.nextCursor !== undefined}
                  onPrevious={() => setCursors(cursors.slice(0, -1))}
                  onNext={() => setCursors([...cursors, page.nextCursor!])}
                />
              </>
            ))}
        </ReadStateView>
      </Page>
    </section>
  );
}
