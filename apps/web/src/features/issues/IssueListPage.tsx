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
import { BandPanel } from "../../shared/theme-components/BandPanel";
import { chipOf, FilterChips } from "../../shared/theme-components/FilterChips";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { Page } from "../../shared/theme-components/Page";
import { NameCell, RecordTable } from "../../shared/theme-components/RecordTable";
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

const HEADINGS = ["Issue", "Type", "Status", "Owner", "Sensitivity"];

function IssueRow({ card }: { card: IssueCard }) {
  return (
    <tr data-issue-id={card.id} data-testid="issue-card">
      <NameCell icon="issues"><InAppLink path={issuePathOf(card.id)}>{card.title}</InAppLink></NameCell>
      <td data-testid="issue-type-chip">{issueTypeWords(card.issueType)}</td>
      <td><IssueStatusMark status={card.status} /></td>
      <td data-testid="issue-owner">{card.owner.displayName}</td>
      <td data-testid="sensitivity-badge"><SensitivityBadge level={card.sensitivity} /></td>
    </tr>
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
  const chips = [
    ...chipOf("issueType", "Type", TYPE_OPTIONS, filters.issueType),
    ...chipOf("status", "Status", STATUS_OPTIONS, filters.status),
    ...chipOf("stakeholderRole", "Stakeholder role", roleOptions("stakeholder"), filters.stakeholderRole),
    ...chipOf("clientRole", "Client role", roleOptions("client"), filters.clientRole),
  ];
  const narrowed = keyword !== undefined || Object.values(filters).some((value) => value !== undefined);

  return (
    <section data-testid="issue-list" aria-label="Issues">
      <Page
        description="Issues you can open."
        actions={mayCreate ? <PrimaryButton label="New issue" onClick={() => navigate(NEW_ISSUE_PATH)} /> : undefined}
        filters={(
          <BandPanel area="Issues" title="Find issues" icon="issues">
            <div className="filter-bar">
              <SearchField label="Search issues" value={typed} onChange={(value) => { setTyped(value); setCursors([]); }} />
              <FilterSelect label="Type" value={filters.issueType} options={TYPE_OPTIONS} onChange={(value) => change({ ...filters, issueType: value })} />
              <FilterSelect label="Status" value={filters.status} options={STATUS_OPTIONS} onChange={(value) => change({ ...filters, status: value })} />
              <FilterSelect label="Stakeholder role" value={filters.stakeholderRole} options={roleOptions("stakeholder")} onChange={(value) => change({ ...filters, stakeholderRole: value })} />
              <FilterSelect label="Client role" value={filters.clientRole} options={roleOptions("client")} onChange={(value) => change({ ...filters, clientRole: value })} />
            </div>
            <FilterChips chips={chips} onRemove={(key) => change({ ...filters, [key]: undefined })} onClear={() => change({})} />
          </BandPanel>
        )}
      >
        <ReadStateView state={read.state} tryAgain={read.tryAgain}>
          {(page) => (page.items.length === 0
            ? <EmptyState text={ISSUE_WORDS.emptyList} action={narrowed ? <SecondaryButton label="Clear filters" onClick={() => { change({}); setTyped(""); }} /> : null} />
            : (
              <>
                <RecordTable label="Issues" headings={HEADINGS}>{page.items.map((card) => <IssueRow key={card.id} card={card} />)}</RecordTable>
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
