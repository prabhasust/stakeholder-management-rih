// The record page building block (F-013 FR-016 to FR-021, FR-038, FR-043, FR-044; contracts/building-blocks-ui.md
// "RecordPage"). A screen gives the record's table and id, its header facts, tabs, detail sections and actions; this block
// reads the record through the record door (exactly the fields the page shows) and lays it out:
//   header → action bar (only allowed actions) and "Why can I see this?" → tabs, **Summary** first → status bar.
// The Summary tab holds up to three columns: key details, timeline, assistant. An unfilled column is not shown, and
// under 768 CSS pixels they stack in that order. A missing record and a refused one show the same not-found page.
// While the page is shown, the palette offers "Go to record" and the allowed actions, which run what the buttons run.
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { ErrorState } from "../components/ErrorState";
import { LoadingState } from "../components/LoadingState";
import { ActionBar, allowedRecordActions, type RecordAction, type RecordActionKind } from "./ActionBar";
import { DetailSections, type DetailField, type DetailSection } from "./DetailSections";
import { NotFoundRecord } from "./NotFoundRecord";
import { useRegisterPaletteEntries } from "./palette-hook";
import { problemMessage } from "./problem-messages";
import { orderRecordTabs, recordPageSlotsOf } from "./record-page-slots";
import { RecordHeader, statusWord, type HeaderFact } from "./RecordHeader";
import { RecordsProblem, type ProblemKind, type RecordView } from "./records-client";
import { useRecordsSession } from "./records-context";
import { StatusBar } from "./StatusBar";
import "./records.css";
import "../theme-components/theme-components.css";

/** Narrower than this many CSS pixels, the summary columns and the detail fields stack (FR-016). */
const NARROW_BELOW = 768;
const NARROW_QUERY = `(max-width: ${NARROW_BELOW - 1}px)`;

const LEVEL_WORDS: Record<string, string> = { general: "General", sensitive: "Sensitive", restricted: "Ministerial – restricted" };

/** What an action, the editor and the screen's own content get: the record shown and a way to read it again. */
export interface RecordContext {
  record: RecordView;
  reload: () => void;
}

export interface RecordPageAction {
  id: string;
  label: string;
  action: RecordActionKind;
  run: (context: RecordContext) => void;
}

export interface RecordPageProps {
  table: string;
  id: string;
  typeLabel: string;
  /** Up to 4; more is a programming error, cut to 4 (FR-016). */
  headerFacts: readonly HeaderFact[];
  statusField?: string;
  /** The tabs after **Summary**. */
  tabs?: ReadonlyArray<{ id: string; label: string; content: ReactNode }>;
  detailSections: readonly DetailSection[];
  actions: readonly RecordPageAction[];
  /** Shown under the action bar while the screen needs it: the form of an edit (FR-022). */
  editor?: (context: RecordContext) => ReactNode;
  /** What a field shows in place of its value while it is being edited in place. */
  fieldContent?: (field: DetailField, context: RecordContext) => ReactNode | undefined;
  /** The save indicator's words for the status bar ("Saved", or empty). */
  saveStatus?: string;
}

type Loaded =
  | { status: "loading" }
  | { status: "failed"; forKey: string; kind: ProblemKind }
  | { status: "ready"; forKey: string; record: RecordView };

/** Whether the screen is narrower than 768 CSS pixels; follows the window as it is resized or zoomed. */
export function useNarrowScreen(): boolean {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(NARROW_QUERY);
    const follow = () => setNarrow(query.matches);
    query.addEventListener("change", follow);
    follow();
    return () => query.removeEventListener("change", follow);
  }, []);
  return narrow;
}

/** The fields the page shows, once each: exactly what is asked of the record door (FR-008). */
function fieldsShown(props: RecordPageProps): string[] {
  const fields = [
    ...props.headerFacts.map((fact) => fact.field),
    ...(props.statusField === undefined ? [] : [props.statusField]),
    ...props.detailSections.flatMap((section) => section.fields.map((field) => field.field)),
  ];
  return [...new Set(fields)];
}

export function RecordPage(props: RecordPageProps) {
  const { table, id, typeLabel, headerFacts, statusField, tabs = [], detailSections, actions, editor, fieldContent, saveStatus } = props;
  if (headerFacts.length > 4 && import.meta.env.DEV) throw new Error("A record header shows at most 4 facts (FR-016).");
  const { client } = useRecordsSession();
  const [lastReply, setLastReply] = useState<Loaded>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const fieldsKey = fieldsShown(props).join(",");
  const readKey = `${table}/${id}/${fieldsKey}/${attempt}`;

  useEffect(() => {
    let current = true;
    client.getRecord(table, id, fieldsKey.split(",")).then(
      (record) => { if (current) setLastReply({ status: "ready", forKey: readKey, record }); },
      (problem: unknown) => {
        if (current) setLastReply({ status: "failed", forKey: readKey, kind: problem instanceof RecordsProblem ? problem.kind : "unavailable" });
      },
    );
    return () => { current = false; };
    // `readKey` stands for the table, id, fields and attempt the request reads.
  }, [client, readKey]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  // A reply for another record is never shown as this one: until this one arrives, the page is loading. A reload of the
  // same record keeps it on screen while it reads again, so a form beside it does not lose what was typed.
  const isThisRead = lastReply.status !== "loading" && lastReply.forKey === readKey;
  const isThisRecordReadAgain = lastReply.status === "ready" && lastReply.record.table === table && lastReply.record.id === id;
  const loaded: Loaded = isThisRead || isThisRecordReadAgain ? lastReply : { status: "loading" };

  if (loaded.status === "loading") return <LoadingState />;
  if (loaded.status === "failed") {
    if (loaded.kind === "not_found") return <NotFoundRecord />;
    const message = problemMessage(loaded.kind, "read");
    return <ErrorState message={message.lines.join(" ")} onTryAgain={message.action === "try_again" ? reload : undefined} />;
  }
  return (
    <ShownRecord
      record={loaded.record}
      reload={reload}
      typeLabel={typeLabel}
      headerFacts={headerFacts}
      statusField={statusField}
      tabs={tabs}
      detailSections={detailSections}
      actions={actions}
      editor={editor}
      fieldContent={fieldContent}
      saveStatus={saveStatus}
    />
  );
}

type ShownRecordProps = Omit<RecordPageProps, "table" | "id"> & RecordContext;

function ShownRecord({ record, reload, typeLabel, headerFacts, statusField, tabs = [], detailSections, actions, editor, fieldContent, saveStatus }: ShownRecordProps) {
  const narrow = useNarrowScreen();
  const slots = recordPageSlotsOf(record.table);
  const context: RecordContext = { record, reload };
  const shownActions: RecordAction[] = allowedRecordActions(
    actions.map((action) => ({ id: action.id, label: action.label, action: action.action, run: () => action.run(context) })),
    record.allowedActions,
  );
  const nameHeading = useRef<HTMLDivElement>(null);

  // The palette: "Go to record" brings focus back to this record's header; then each allowed action, the same function
  // as its button (FR-044). The key changes when the record or its allowed actions change.
  useRegisterPaletteEntries(`${record.id}:${shownActions.map((action) => action.id).join(",")}`, [
    { id: "go-to-record", label: `Go to record: ${record.displayName ?? typeLabel}`, run: () => nameHeading.current?.focus() },
    ...shownActions.map((action) => ({ id: action.id, label: action.label, run: action.run })),
  ]);

  const status = statusField === undefined ? undefined : record.fields[statusField];
  const keyDetails = (
    <div data-testid="summary-column-key-details">
      <DetailSections record={record} sections={detailSections} narrow={narrow} fieldContent={fieldContent && ((field) => fieldContent(field, context))} />
      <p>Sensitivity: <span data-testid="record-sensitivity">{LEVEL_WORDS[record.sensitivity] ?? record.sensitivity}</span></p>
    </div>
  );
  const columns: ReactNode[] = [keyDetails];
  // The key details draw their own cards (one for each section); the other two columns are one card each (F-051 FR-049).
  if (slots.timeline) columns.push(<div key="timeline" className="theme-card" data-testid="summary-column-timeline">{slots.timeline(record)}</div>);
  if (slots.assistant) columns.push(<div key="assistant" className="theme-card" data-testid="summary-column-assistant">{slots.assistant(record)}</div>);
  // The column count is the only value the stylesheet cannot know, so it goes in as a custom property, not a style rule.
  const summary = (
    <div className={narrow ? "summary-grid is-narrow" : "summary-grid"} style={{ "--size-summary-columns": columns.length } as CSSProperties}>
      {columns.map((column, index) => <div key={index} className="summary-column">{column}</div>)}
    </div>
  );

  return (
    <article data-testid="record-page" className="record-page" data-record-id={record.id}>
      <div ref={nameHeading} tabIndex={-1}>
        <RecordHeader record={record} typeLabel={typeLabel} statusField={statusField} facts={headerFacts} />
      </div>
      <ActionBar actions={shownActions} whyCanISeeThis={slots.whyCanISeeThis?.(record)} />
      {editor?.(context)}
      <RecordTabs tabs={orderRecordTabs([
        { id: "summary", label: "Summary", content: summary },
        ...tabs,
        ...(slots.tabs ?? []).map((tab) => ({ id: tab.id, label: tab.label, content: tab.content(record) })),
      ])} />
      <StatusBar statusWords={typeof status === "string" && status !== "" ? statusWord(status) : undefined} saveStatus={saveStatus} />
    </article>
  );
}

export interface RecordTab {
  id: string;
  label: string;
  content: ReactNode;
  /** Draws the content while another tab is chosen too (hidden), when the page needs what it reads (F-016). */
  keepMounted?: boolean;
}

/** Tabs with **Summary** first: arrow keys move between them, and only the chosen tab's panel is shown. */
export function RecordTabs({ tabs, chosen: chosenFromOutside, onChoose }: {
  tabs: readonly RecordTab[];
  /** Set (with `onChoose`) by a page that also opens a tab from outside the strip, such as a quick link. Left out, the strip keeps its own choice. */
  chosen?: string;
  onChoose?: (id: string) => void;
}) {
  const [own, setOwn] = useState(tabs[0].id);
  const chosen = chosenFromOutside ?? own;
  const setChosen = (id: string) => { setOwn(id); onChoose?.(id); };
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    setChosen(tabs[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label="Record sections" className="record-tabs">
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(element) => { tabRefs.current[index] = element; }}
            type="button"
            className="record-tab"
            role="tab"
            id={`${baseId}-tab-${tab.id}`}
            aria-selected={tab.id === chosen}
            aria-controls={`${baseId}-panel-${tab.id}`}
            tabIndex={tab.id === chosen ? 0 : -1}
            onClick={() => setChosen(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} role="tabpanel" data-tab={tab.id} id={`${baseId}-panel-${tab.id}`} aria-labelledby={`${baseId}-tab-${tab.id}`} hidden={tab.id !== chosen}>
          {(tab.id === chosen || tab.keepMounted) && tab.content}
        </div>
      ))}
    </div>
  );
}
