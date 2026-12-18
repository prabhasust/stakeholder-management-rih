// The Interactions page (F-016 UI-05, FR-035; owner, 16 Dec 2026, deciding DEC-F016-12): the interactions the user may
// open, newest first, in the look of the commitments list. A "Find interactions" panel holds the search and the type,
// status and order choices in one thin row (the shared `filter-bar`), and beside its title the links to the restore
// lists the user's rights allow, as before. Each row links to the interaction's page and says its type, its date,
// "Upcoming" when it is still ahead, and whether it is a draft.
// The list is read through the shared records door as the signed-in user (interaction-list.ts), so the access rules,
// masking and removed rule apply as on Home. The restore links come from the user's own access (GET /api/v1/me/access)
// and the shared rights table; no restore list is asked for to find out, so a user without the right leaves no refusal
// in the access log. Each list's door decides again, with the user's scopes.
import { useCallback, useEffect, useState } from "react";
import { ROLE_RIGHTS, type GrantCondition } from "../../../../../packages/access-model/role-rights";
import { Icon } from "../../shared/components/Icon";
import { InAppLink } from "../../shared/components/InAppLink";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { StatusPill } from "../../shared/components/StatusPill";
import { FieldValue } from "../../shared/records/FieldValue";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import type { RecordPage } from "../../shared/records/records-client";
import { useRecordsSession } from "../../shared/records/records-context";
import { useMayCreate } from "../../shared/records/useMayCreate";
import { EmptyState } from "../../shared/shell/EmptyState";
import { navigate } from "../../shared/shell/routing";
import { FilterChips } from "../../shared/theme-components/FilterChips";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { IconTile } from "../../shared/theme-components/IconTile";
import { Page } from "../../shared/theme-components/Page";
import { SearchField } from "../../shared/theme-components/SearchField";
import { ReadStateView } from "../register/ReadStateView";
import { useRegisterRead } from "../register/useRegisterRead";
import type { Removal } from "./interaction-client";
import { interactionTypeIcon } from "./interaction-icon";
import { FIRST_VIEW, isNarrowed, listQueryOf, rowOf, searchQueryOf, type InteractionListView, type InteractionRow, type ListOrder } from "./interaction-list";
import { REMOVAL_WORDS } from "./interaction-messages";
import { useTypeChoices } from "./useTypeChoices";
import "../../shared/theme-components/theme-components.css";
import "./interactions.css";

const KINDS: readonly Removal[] = ["soft-deleted", "archived"];
/** The condition of the delete grant that gives each kind's right. */
const RIGHT_OF: Record<Removal, GrantCondition> = { "soft-deleted": "soft-delete", archived: "archive" };
const NEW_INTERACTION_PATH = "/interactions/new";
/** Typing pauses this long before the search is made, so each letter is not a request. */
const SEARCH_PAUSE_MILLISECONDS = 300;

const STATUS_CHOICES = [{ value: "draft", label: "Draft" }, { value: "confirmed", label: "Confirmed" }];
/** "Newest first" is the order with nothing chosen, so it is the select's first entry. */
const ORDER_CHOICES: ReadonlyArray<{ value: ListOrder; label: string }> = [
  { value: "oldest", label: "Oldest first" },
  { value: "subject", label: "Subject A to Z" },
];
const STATUS_WORDS: Record<string, string> = { draft: "Draft", confirmed: "Confirmed" };

/** The kinds any of these roles may restore. A role the table does not know gives nothing. */
function restorableBy(roles: readonly string[]): Removal[] {
  const rights: Partial<typeof ROLE_RIGHTS> = ROLE_RIGHTS;
  return KINDS.filter((kind) => roles.some((role) =>
    rights[role as keyof typeof ROLE_RIGHTS]?.delete.some((grant) => grant.kindClass === "business" && grant.condition === RIGHT_OF[kind])));
}

/** The address of one kind's restore list. */
export const removedListPath = (removal: Removal) => `/interactions/removed?removal=${removal}`;

/** The restore lists this user may open; none until the user's access is read, and none if it cannot be. */
function useRestorableKinds(): readonly Removal[] {
  const { client } = useRecordsSession();
  const [allowed, setAllowed] = useState<readonly Removal[]>([]);
  useEffect(() => {
    let current = true;
    client.getMyAccess().then(
      (access) => { if (current) setAllowed(restorableBy(access.roles ?? [])); },
      () => { if (current) setAllowed([]); },
    );
    return () => { current = false; };
  }, [client]);
  return allowed;
}

/** The search box. The door takes a keyword of two letters or more; anything shorter is no search. */
function KeywordSearch({ keyword, onSearch }: { keyword: string | undefined; onSearch: (keyword: string | undefined) => void }) {
  const [typed, setTyped] = useState(keyword ?? "");
  useEffect(() => {
    const asked = typed.trim().length >= 2 ? typed.trim() : undefined;
    if (asked === keyword) return undefined;
    const timer = setTimeout(() => onSearch(asked), SEARCH_PAUSE_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [typed, keyword, onSearch]);
  return <SearchField label="Search interactions" value={typed} onChange={setTyped} />;
}

function Row({ row }: { row: InteractionRow }) {
  const { record } = row;
  return (
    <tr data-interaction-id={row.id}>
      <th scope="row">
        <span className="interaction-name">
          <IconTile icon={interactionTypeIcon(row.typeCode)} />
          <span className="interaction-title">
            <InAppLink path={`/interactions/${row.id}`}>{record.displayName ?? <FieldValue record={record} field="subject" />}</InAppLink>
            {(record.sensitivity === "sensitive" || record.sensitivity === "restricted") && <SensitivityBadge level={record.sensitivity} />}
          </span>
        </span>
      </th>
      <td><FieldValue record={record} field="interactionType" /></td>
      <td>
        <span className="interaction-when">
          <FieldValue record={record} field="occurredAt" kind="date" />
          {row.upcoming && <span className="chip interaction-upcoming"><Icon name="calendar" />Upcoming</span>}
        </span>
      </td>
      <td>
        {record.maskedFields.includes("status")
          ? <FieldValue record={record} field="status" />
          : <StatusPill tone={row.draft ? "steady" : "good"} word={STATUS_WORDS[String(record.fields.status)] ?? String(record.fields.status ?? "")} />}
      </td>
    </tr>
  );
}

function InteractionTable({ page }: { page: RecordPage }) {
  const now = new Date();
  return (
    <div className="list-table-wrap">
      <table data-testid="interaction-table" aria-label="Interactions" className="list-table interaction-table">
        <colgroup>
          {["subject", "type", "when", "status"].map((column) => <col key={column} className={`interaction-col-${column}`} />)}
        </colgroup>
        <thead>
          <tr>{["Interaction", "Type", "When", "Status"].map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr>
        </thead>
        <tbody>{page.records.map((record) => <Row key={record.id} row={rowOf(record, now)} />)}</tbody>
      </table>
    </div>
  );
}

function ListBody({ view, setView, mayCreate }: { view: InteractionListView; setView: (view: InteractionListView) => void; mayCreate: boolean }) {
  const { client } = useRecordsSession();
  const keyword = view.keyword;
  const read = useRegisterRead(`interactions:${JSON.stringify(view)}`, async (): Promise<RecordPage> => (
    keyword !== undefined
      ? (await client.searchRecords("interaction", searchQueryOf({ ...view, keyword }))).page
      : (await client.listRecords("interaction", listQueryOf(view))).page
  ));
  return (
    <ReadStateView state={read.state} tryAgain={read.tryAgain}>
      {(page) => page.records.length === 0
        // An empty result and a match on hidden interactions only look the same.
        ? (isNarrowed(view)
          ? <EmptyState text="No interactions match these filters." action={<SecondaryButton label="Clear all filters" onClick={() => setView(FIRST_VIEW)} />} />
          : <EmptyState text="No interactions yet." action={mayCreate ? <PrimaryButton label="Log an interaction" onClick={() => navigate(NEW_INTERACTION_PATH)} /> : null} />)
        : (
          <>
            <div className="theme-card interaction-list-card">
              <InteractionTable page={page} />
            </div>
            <ListPager
              words={showingWords(view.page, page.pageSize, page.records.length)}
              hasPrevious={view.page > 1}
              hasNext={page.nextCursor !== undefined}
              onPrevious={() => setView({ ...view, page: view.page - 1, cursorStack: view.cursorStack.slice(0, Math.max(view.page - 2, 0)) })}
              onNext={() => setView({ ...view, page: view.page + 1, cursorStack: [...view.cursorStack.slice(0, view.page - 1), page.nextCursor!] })}
            />
          </>
        )}
    </ReadStateView>
  );
}

export function InteractionsHomePage() {
  const [view, setView] = useState<InteractionListView>(FIRST_VIEW);
  const mayCreate = useMayCreate();
  const restorable = useRestorableKinds();
  const types = useTypeChoices();
  const searching = view.keyword !== undefined;
  // Any change other than paging starts again at page 1.
  const choose = useCallback((change: Partial<InteractionListView>) => setView((current) => ({ ...current, ...change, page: 1, cursorStack: [] })), []);
  const typeWord = types.choices.find((choice) => choice.value === view.type)?.label ?? view.type;
  const chips = [
    ...(view.type !== undefined ? [{ key: "type", label: `Type: ${typeWord}` }] : []),
    ...(view.status !== undefined ? [{ key: "status", label: `Status: ${STATUS_WORDS[view.status]}` }] : []),
  ];

  return (
    <section data-testid="interactions-page" className="interactions-page" aria-label="Interactions">
      <Page
        description="Interactions you can open, newest first. One still ahead is marked Upcoming."
        actions={mayCreate ? <PrimaryButton label="Log an interaction" onClick={() => navigate(NEW_INTERACTION_PATH)} /> : undefined}
      >
        <div className="theme-card band-card interaction-controls">
          <div className="panel-band">
            <span className="panel-band-tile" aria-hidden="true"><Icon name="interactions" /></span>
            <div className="panel-band-heading">
              <p className="panel-band-area">Interactions</p>
              <h2 className="panel-band-title">Find interactions</h2>
            </div>
            {restorable.length > 0 && (
              <ul className="interaction-restore-links">
                {restorable.map((kind) => <li key={kind}><InAppLink path={removedListPath(kind)}>{REMOVAL_WORDS.listTitleOf[kind]}</InAppLink></li>)}
              </ul>
            )}
          </div>
          <div className="filter-bar interaction-toolbar">
            <KeywordSearch keyword={view.keyword} onSearch={(keyword) => choose({ keyword })} />
            {/* The search door takes no filter or order, so they are offered on the full list only (as F-013's list). */}
            {!searching && (
              <>
                <FilterSelect label="Type" value={view.type} options={types.choices} onChange={(type) => choose({ type })} />
                <FilterSelect label="Status" value={view.status} options={STATUS_CHOICES}
                  onChange={(status) => choose({ status: status as InteractionListView["status"] })} />
                <div className="filter-bar-end">
                  <FilterSelect label="Sort by" anyLabel="Newest first" value={view.order === "newest" ? undefined : view.order} options={ORDER_CHOICES}
                    onChange={(order) => choose({ order: (order ?? "newest") as ListOrder })} />
                </div>
              </>
            )}
          </div>
          {searching && <p className="interaction-search-words">Showing interactions that match “{view.keyword}”. Type, status and order apply when the search is empty.</p>}
          {!searching && chips.length > 0 && (
            <FilterChips chips={chips} onRemove={(key) => choose({ [key]: undefined })} onClear={() => choose({ type: undefined, status: undefined })} />
          )}
        </div>
        <div data-testid="interaction-list">
          <ListBody view={view} setView={setView} mayCreate={mayCreate} />
        </div>
      </Page>
    </section>
  );
}
