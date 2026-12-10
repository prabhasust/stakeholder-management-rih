// F-024 T050 (UI-01; FR-011, FR-013, FR-022, FR-023, FR-026): a record's Documents tab, from the design-system §9 list
// pattern. It lists the documents linked to the record that the signed-in user may open, newest document date first.
// - The heading counts only what the backend listed for this user (`total`), never more.
// - Filters: document type, topic, role, document date from and to, a title search, and "Include archived". There is no
//   "Open" filter, because a document has no status.
// - Each row shows the document icon and the word "Document" and no type strip (no document colour token exists, R-14);
//   its type, date and marks each show as an icon and a word, never by colour alone (FR-023).
// - "Upload" and "Link a document" show only when the backend's `actions` allow them; the backend decides again on use.
// Titles are rendered as text, never as markup (FR-006).
import { useEffect, useId, useState, type ReactNode } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { Icon } from "../../shared/components/Icon";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { SensitivityBadge } from "../../shared/components/SensitivityBadge";
import { formatDate } from "../../shared/format/date-time";
import { problemMessage } from "../../shared/records/problem-messages";
import { Card } from "../../shared/theme-components/Card";
import { EmptyNote } from "../../shared/theme-components/EmptyNote";
import { FilterSelect } from "../../shared/theme-components/FilterSelect";
import { SearchField } from "../../shared/theme-components/SearchField";
import { Switch } from "../../shared/theme-components/Switch";
import "../../shared/theme-components/theme-components.css";
import { useRegisterRead } from "../register/useRegisterRead";
import type { DocumentFilters, DocumentRow, RecordDocumentsPage, RecordKind } from "./document-client";
import { documentTypeLook, labelStateLook } from "./document-messages";
import { documentPagePathOf } from "./document-paths";
import { useDocumentClient } from "./document-session";
import { LinkDocumentDialog } from "./LinkDialogs";
import { UploadForm } from "./UploadForm";
import "./documents.css";

/** Rows asked for at a time; "Show more" asks for the next ones. */
const PAGE_SIZE = 25;
/** Typing pauses this long before the search is made, so each letter is not a request. */
const SEARCH_PAUSE_MILLISECONDS = 300;

export const DOCUMENTS_TAB_WORDS = {
  heading: "Documents",
  noDocuments: "No documents yet.",
  noMatch: "No documents match these filters.",
  incomplete: "Showing the first 500 documents. Narrow the filters to see the rest.",
  storedHere: "Stored here",
  archived: "Archived",
  softDeleted: "Soft deleted",
  showMore: "Show more",
} as const;

/** A row's marks, each an icon and a word: restricted level, stored here, label not applied, and a removal. */
function RowMarks({ row }: { row: DocumentRow }) {
  const label = labelStateLook(row.labelState);
  return (
    <span className="documents-marks">
      {row.sensitivity !== "general" && <SensitivityBadge level={row.sensitivity} />}
      {row.isParent && <span className="chip"><Icon name="source" /><span>{DOCUMENTS_TAB_WORDS.storedHere}</span></span>}
      {row.labelState === "not_applied" && <span className="chip">{label.icon && <Icon name={label.icon} />}<span>{label.word}</span></span>}
      {row.removal === "archived" && <span className="chip"><Icon name="lock" /><span>{DOCUMENTS_TAB_WORDS.archived}</span></span>}
      {row.removal === "soft-deleted" && <span className="chip"><Icon name="close" /><span>{DOCUMENTS_TAB_WORDS.softDeleted}</span></span>}
    </span>
  );
}

function DocumentRowItem({ row }: { row: DocumentRow }) {
  const type = documentTypeLook(row.documentType);
  return (
    <li className="documents-list-item" data-testid="document-row" data-document-id={row.id}>
      <span className="chip documents-keep-together"><Icon name="briefings" /><span>Document</span></span>
      {/* The title over a muted second line, as the shared list row draws them (design-system.md 8; picture review T098). */}
      <div className="list-row-text documents-row-text">
        <div className="list-row-title">
          <InAppLink path={documentPagePathOf(row.driveId, row.itemId)}>{row.title}</InAppLink>
        </div>
        <div className="list-row-secondary">
          {type.icon && <Icon name={type.icon} />}{type.word} · {formatDate(row.documentDate)}
        </div>
      </div>
      <RowMarks row={row} />
    </li>
  );
}

/** The search box: the search is made only once two characters are typed (the door's lower limit) and typing pauses. */
function TitleSearch({ keyword, onSearch }: { keyword: string | undefined; onSearch: (keyword: string | undefined) => void }) {
  const [typed, setTyped] = useState(keyword ?? "");
  useEffect(() => {
    const asked = typed.trim().length >= 2 ? typed.trim() : undefined;
    if (asked === keyword) return undefined;
    const timer = setTimeout(() => onSearch(asked), SEARCH_PAUSE_MILLISECONDS);
    return () => clearTimeout(timer);
  }, [typed, keyword, onSearch]);
  return <SearchField label="Search titles" value={typed} onChange={setTyped} />;
}

/** The filter bar. The choices are the values of the documents listed, as the backend gives them. */
function DocumentFilterBar({ filters, page, onChange }: {
  filters: DocumentFilters; page: RecordDocumentsPage | undefined; onChange: (change: Partial<DocumentFilters>) => void;
}) {
  const values = page?.filterValues;
  const named = (list: ReadonlyArray<{ id: string; name: string } | null> | undefined) =>
    (list ?? []).flatMap((value) => (value === null ? [] : [{ value: value.id, label: value.name }]));
  return (
    <div className="documents-toolbar">
      <TitleSearch keyword={filters.q} onSearch={(q) => onChange({ q })} />
      <FilterSelect label="Document type" value={filters.type}
        options={(values?.types ?? []).map((type) => ({ value: type.code, label: documentTypeLook(type).word }))}
        onChange={(type) => onChange({ type })} />
      <FilterSelect label="Topic" value={filters.topic} options={named(values?.topics)} onChange={(topic) => onChange({ topic })} />
      <FilterSelect label="Role" value={filters.role} options={named(values?.roles)} onChange={(role) => onChange({ role })} />
      <DateFilter label="Document date from" value={filters.from} onChange={(from) => onChange({ from })} />
      <DateFilter label="Document date to" value={filters.to} onChange={(to) => onChange({ to })} />
      <Switch label="Include archived" checked={filters.includeRemoved === true} onChange={(includeRemoved) => onChange({ includeRemoved })} />
    </div>
  );
}

/** A date filter, laid out as `FilterSelect` is: the label above its box (picture review T098). */
function DateFilter({ label, value, onChange }: { label: string; value: string | undefined; onChange: (date: string | undefined) => void }) {
  const inputId = useId();
  return (
    <div className="filter-select">
      <label htmlFor={inputId}>{label}</label>
      <input id={inputId} type="date" value={value ?? ""} onChange={(event) => onChange(event.target.value || undefined)} />
    </div>
  );
}

/** What the list part of the tab shows for one read: the rows, or the state that stands in for them. */
function ListOrState({ page, filtered, more, onMore }: {
  page: RecordDocumentsPage; filtered: boolean; more: readonly DocumentRow[]; onMore: (() => void) | undefined;
}): ReactNode {
  const rows = [...page.rows, ...more];
  // The designed empty state inside a card (F-051 EmptyNote; picture review T098).
  if (rows.length === 0) return <EmptyNote icon="briefings" text={filtered ? DOCUMENTS_TAB_WORDS.noMatch : DOCUMENTS_TAB_WORDS.noDocuments} />;
  return (
    <>
      {!page.complete && <p role="status">{DOCUMENTS_TAB_WORDS.incomplete}</p>}
      <ul className="documents-list">{rows.map((row) => <DocumentRowItem key={row.id} row={row} />)}</ul>
      {onMore && <SecondaryButton label={DOCUMENTS_TAB_WORDS.showMore} onClick={onMore} />}
    </>
  );
}

/**
 * @param kind the record's kind word, as the document doors name it
 * @param recordId the record whose documents are listed
 * The "Upload" and "Link a document" buttons show only when the backend allows them; each opens its dialog over the
 * tab (T068 the upload form, T075 the link dialog).
 */
export default function DocumentsTab({ kind, recordId }: { kind: RecordKind; recordId: string }) {
  const client = useDocumentClient();
  const [opened, setOpened] = useState<"upload" | "link">();
  const [filters, setFilters] = useState<DocumentFilters>({});
  // Further pages for the current filters: the cursor of the next one, and the rows read so far.
  const [more, setMore] = useState<{ forKey: string; rows: DocumentRow[]; cursor: string | undefined }>({ forKey: "", rows: [], cursor: undefined });
  const readKey = `documents:${kind}:${recordId}:${JSON.stringify(filters)}`;
  const { state, tryAgain } = useRegisterRead(readKey, () => client.listRecordDocuments(kind, recordId, { ...filters, pageSize: PAGE_SIZE }));
  const page = state.status === "ready" ? state.value : undefined;
  const extra = more.forKey === readKey ? more : { forKey: readKey, rows: [], cursor: page?.nextCursor };
  const filtered = Object.values(filters).some((value) => value !== undefined && value !== false);

  async function showMore() {
    if (extra.cursor === undefined) return;
    const next = await client.listRecordDocuments(kind, recordId, { ...filters, pageSize: PAGE_SIZE, cursor: extra.cursor });
    setMore({ forKey: readKey, rows: [...extra.rows, ...next.rows], cursor: next.nextCursor });
  }

  const actions = page && (page.actions.upload || page.actions.link) ? (
    <span className="documents-tab-actions">
      {page.actions.upload && <SecondaryButton label="Upload" onClick={() => setOpened("upload")} />}
      {page.actions.link && <SecondaryButton label="Link a document" onClick={() => setOpened("link")} />}
    </span>
  ) : undefined;

  return (
    <Card title={page === undefined ? DOCUMENTS_TAB_WORDS.heading : `${DOCUMENTS_TAB_WORDS.heading} (${page.total})`} aside={actions} testId="documents-tab">
      <DocumentFilterBar filters={filters} page={page} onChange={(change) => setFilters((current) => ({ ...current, ...change }))} />
      {state.status === "loading" && <div data-testid="documents-loading"><LoadingState /></div>}
      {state.status === "failed" && <ErrorState message={problemMessage(state.kind, "read").lines.join(" ")} onTryAgain={tryAgain} />}
      {page !== undefined && (
        <ListOrState page={page} filtered={filtered} more={extra.rows} onMore={extra.cursor === undefined ? undefined : () => void showMore()} />
      )}
      {opened === "upload" && <UploadForm kind={kind} recordId={recordId} onClose={() => setOpened(undefined)} />}
      {opened === "link" && (
        <LinkDocumentDialog kind={kind} recordId={recordId} onDone={() => { setOpened(undefined); tryAgain(); }} onClose={() => setOpened(undefined)} />
      )}
    </Card>
  );
}
