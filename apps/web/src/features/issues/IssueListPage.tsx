// The issue list (F-022 FR-005, FR-007, UI-01): the issues the user may open as cards with type chip, status and owner,
// four filters (type, status, stakeholder role, client role) and a keyword search over title and state of play. What the user may
// open is decided by the backend; this screen draws only what it sent. Nothing typed goes in the address.
import { useState } from "react";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { InAppLink } from "../../shared/components/InAppLink";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import { useMayCreate } from "../../shared/records/useMayCreate";
import { EmptyState } from "../../shared/shell/EmptyState";
import { navigate } from "../../shared/shell/routing";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { Page } from "../../shared/theme-components/Page";
import { SearchField } from "../../shared/theme-components/SearchField";
import { ISSUE_WORDS } from "../message-library/library-messages";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterClient } from "../register/register-session";
import { useRegisterRead } from "../register/useRegisterRead";
import { IssueStatusMark } from "./IssueStatusMark";
import { issuePathOf, NEW_ISSUE_PATH } from "./issue-paths";
import { issueTypeWords } from "./issue-words";
import type { IssueCard } from "./issues-types";
import { useIssuesClient } from "./issues-session";
import "../register/register.css";

const TYPE_OPTIONS = (["issue", "opportunity", "sensitivity", "emerging-topic"] as const).map((value) => ({ value, label: issueTypeWords(value)! }));
const STATUS_OPTIONS = [{ value: "open", label: ISSUE_WORDS.open }, { value: "closed", label: ISSUE_WORDS.closed }];
/** The search doors refuse a shorter keyword. */
const SHORTEST_KEYWORD = 2;

interface Filters { issueType?: string; status?: string; stakeholderRole?: string; clientRole?: string }

function IssueCardView({ card }: { card: IssueCard }) {
  return (
    <li data-issue-id={card.id} data-testid="issue-card" className="register-card">
      <InAppLink path={issuePathOf(card.id)}>{card.title}</InAppLink>
      <span className="chip" data-testid="issue-type-chip">{issueTypeWords(card.issueType)}</span>
      <IssueStatusMark status={card.status} />
      <span data-testid="issue-owner">{card.owner.displayName}</span>
      <span data-testid="sensitivity-badge"><SensitivityBadge level={card.sensitivity} /></span>
    </li>
  );
}

export function IssueListPage() {
  const issues = useIssuesClient();
  const register = useRegisterClient();
  const mayCreate = useMayCreate();
  const [filters, setFilters] = useState<Filters>({});
  const [typed, setTyped] = useState("");
  const [cursors, setCursors] = useState<string[]>([]);
  const keyword = typed.trim().length >= SHORTEST_KEYWORD ? typed.trim() : undefined;
  const cursor = cursors.at(-1);
  const roles = useRegisterRead("issue-roles", async () => (await register.listReferenceValues("role", {})).values);
  const read = useRegisterRead(`issues:${JSON.stringify([filters, keyword, cursor])}`,
    () => (keyword === undefined ? issues.listIssues({ ...filters, cursor }) : issues.searchIssues(keyword, cursor)));
  const roleOptions = (side: "stakeholder" | "client") => (roles.state.status === "ready"
    ? roles.state.value.filter((role) => role.side === side).map((role) => ({ value: role.id, label: role.name })) : []);
  const change = (next: Filters) => { setFilters(next); setCursors([]); };
  const narrowed = keyword !== undefined || Object.values(filters).some((value) => value !== undefined);

  return (
    <section data-testid="issue-list" aria-label="Issues">
      <Page
        description="Issues you can open."
        actions={mayCreate ? <PrimaryButton label="New issue" onClick={() => navigate(NEW_ISSUE_PATH)} /> : undefined}
        filters={(
          <>
            <FilterSelect label="Filter by type" value={filters.issueType} options={TYPE_OPTIONS} onChange={(value) => change({ ...filters, issueType: value })} />
            <FilterSelect label="Filter by status" value={filters.status} options={STATUS_OPTIONS} onChange={(value) => change({ ...filters, status: value })} />
            <FilterSelect label="Filter by stakeholder role" value={filters.stakeholderRole} options={roleOptions("stakeholder")} onChange={(value) => change({ ...filters, stakeholderRole: value })} />
            <FilterSelect label="Filter by client role" value={filters.clientRole} options={roleOptions("client")} onChange={(value) => change({ ...filters, clientRole: value })} />
            <SearchField label="Search issues" value={typed} onChange={(value) => { setTyped(value); setCursors([]); }} />
          </>
        )}
      >
        <ReadStateView state={read.state} tryAgain={read.tryAgain}>
          {(page) => (page.items.length === 0
            ? <EmptyState text={ISSUE_WORDS.emptyList} action={narrowed ? <SecondaryButton label="Clear filters" onClick={() => { change({}); setTyped(""); }} /> : null} />
            : (
              <>
                <ul className="register-card-list">{page.items.map((card) => <IssueCardView key={card.id} card={card} />)}</ul>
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
