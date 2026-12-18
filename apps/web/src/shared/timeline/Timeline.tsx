// The timeline building block (F-016 contracts/timeline-building-block.md TB-02; FR-001, FR-002, FR-004, FR-006,
// FR-028, NFR-002, NFR-UX-09, NFR-UX-10). It asks the door for one page at a time and shows what comes back:
// "Upcoming and overdue" first, then "History"; a group with no entries is not shown. It has the loading, empty and
// error states, and "Show more" for the next page. "None yet" and "none match the filters" are said differently, and
// filter choices that could not be got are said so. One entry is chosen and shown beside the history
// (design-system.md 12.1). Logging an interaction is the record header's action, never the block's.
//
// A failure never leaves a partial list looking complete: when the first page fails nothing is listed, and when a
// later page fails the entries already shown stay and an error with "Try again" says more could not be loaded.
// "Show more" stays where it is while the next page loads, so a keyboard user keeps their place (WCAG 2.4.3).
// The words are UI-07 (M-01 to M-04); the word "scope" is never shown (FR-028).
import { useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ErrorState } from "../components/ErrorState";
import { SecondaryButton, SECONDARY_BUTTON_CLASS } from "../components/SecondaryButton";
import { problemMessage, type ProblemKind } from "../records/problem-messages";
import type { MyAccessActions } from "../records/records-client";
import { RecordsProblem } from "../records/records-client";
import { RoleLens } from "../role-lens/RoleLens";
import { RoleLensBusy } from "../role-lens/RoleLensBusy";
import { RoleLensEmpty } from "../role-lens/RoleLensEmpty";
import { RoleLensSummary } from "../role-lens/RoleLensSummary";
import { isBusyProblem, lensQueryOf } from "../role-lens/role-lens-client";
import { useLensShownAbove, useOptionalRoleLens } from "../role-lens/role-lens-session";
import { EmptyState } from "../shell/EmptyState";
import "../theme-components/theme-components.css";
import { HistoryListener } from "./history-listener";
import { SelectedItemPanel } from "./SelectedItemPanel";
import { TimelineEntryRow } from "./TimelineEntry";
import { filterSummaryOf, TimelineFilters } from "./TimelineFilters";
import type { FilterChoices, TimelineClient, TimelineQuery,TimelineEntryView, TimelineFilterValues, TimelineSubject } from "./timeline-client";
import { LOG_INTERACTION_ACTION_KEY } from "./timeline-place";
import { useSessionTimelineClient } from "./timeline-session";
import { useAllowedTimelineActions } from "./useAllowedTimelineActions";
import "./timeline.css";

const LOADING_MESSAGE = "Loading the history…"; // M-01
const BUSY_MESSAGE = "The hub is busy right now and can't show this history. Try again in a minute."; // M-02
const EMPTY_MESSAGE = "No interactions yet."; // M-03
// A filtered page can come back with nothing and a way to carry on: that is not "none" (FR-006).
const KEEP_LOOKING_MESSAGE = "Nothing found so far. Choose Show more to keep looking.";
const NO_MATCH_MESSAGE = "No interactions match these filters.";
const FILTERS_FAILED_MESSAGE = "The filters could not be loaded right now.";
const ROLL_UP_MESSAGE ="This history covers the first 300 people in this organisation and its units."; // M-04

/** The problems M-02 answers: the history could not be got, and trying again in a minute may help. */
const BUSY_KINDS: ReadonlySet<ProblemKind> = new Set<ProblemKind>(["throttled", "unavailable", "no_answer"]);

/** What to say, and whether "Try again" can help, for a failed read. */
function failureShown(kind: ProblemKind): { message: string; canTryAgain: boolean } {
  if (BUSY_KINDS.has(kind)) return { message: BUSY_MESSAGE, canTryAgain: true };
  const message = problemMessage(kind, "read");
  return { message: message.lines.join(" "), canTryAgain: message.action === "try_again" };
}

type Failure = { failed: ProblemKind };

interface PagesState {
  /** The filters the entries were asked for with, so a filtered list is never taken for the whole history. */
  filtersKey?: string;
  entries: TimelineEntryView[];
  nextCursor?: string;
  rollUpComplete: boolean;
  firstPage: "loading" | "done" | Failure;
  morePage: "idle" | "loading" | Failure;
}

const LOADING_STATE: PagesState = { entries: [], rollUpComplete: true, firstPage: "loading", morePage: "idle" };

function kindOfFailure(problem: unknown): ProblemKind {
  return problem instanceof RecordsProblem ? problem.kind : "unavailable";
}

/** The backend no longer accepts the cursor (a restart or a changed query): the list starts again from its first page. */
function isCursorRefused(problem: unknown): boolean {
  return problem instanceof RecordsProblem && problem.kind === "bad_request" && problem.field === "cursor";
}

/** Loads the first page, and the next ones on request, for one subject and one set of filters. */
function useTimelinePages(client: TimelineClient, subject: TimelineSubject, filtersKey: string, lensKey: string) {
  const [state, setState] = useState<PagesState>(LOADING_STATE);
  // An answer that arrives after the subject or filters changed is for a timeline no longer shown, so it is dropped.
  const currentLoad = useRef(0);
  const { recordType, recordId } = subject;

  const loadFirstPage = useCallback(async () => {
    const thisLoad = ++currentLoad.current;
    setState(LOADING_STATE);
    try {
      const filters = JSON.parse(filtersKey) as TimelineFilterValues;
      const page = await client.getTimeline({ subject: { recordType, recordId }, lens: JSON.parse(lensKey) as TimelineQuery["lens"], filters });
      if (thisLoad !== currentLoad.current) return;
      setState({ filtersKey, entries: page.entries, nextCursor: page.nextCursor, rollUpComplete: page.rollUpComplete, firstPage: "done", morePage: "idle" });
    } catch (problem) {
      if (thisLoad !== currentLoad.current) return;
      setState({ ...LOADING_STATE, firstPage: { failed: kindOfFailure(problem) } });
    }
  }, [client, recordType, recordId, filtersKey, lensKey]);

  const loadNextPage = useCallback(
    async (cursor: string) => {
      const thisLoad = ++currentLoad.current;
      setState((shown) => ({ ...shown, morePage: "loading" }));
      try {
        const filters = JSON.parse(filtersKey) as TimelineFilterValues;
        const page = await client.getTimeline({ subject: { recordType, recordId }, lens: JSON.parse(lensKey) as TimelineQuery["lens"], filters, cursor });
        if (thisLoad !== currentLoad.current) return;
        setState((shown) => ({
          filtersKey,
          entries: [...shown.entries, ...page.entries],
          nextCursor: page.nextCursor,
          rollUpComplete: page.rollUpComplete,
          firstPage: "done",
          morePage: "idle",
        }));
      } catch (problem) {
        if (thisLoad !== currentLoad.current) return;
        if (isCursorRefused(problem)) {
          void loadFirstPage();
          return;
        }
        // The entries already shown stay: only the next page failed.
        setState((shown) => ({ ...shown, morePage: { failed: kindOfFailure(problem) } }));
      }
    },
    [client, recordType, recordId, filtersKey, lensKey, loadFirstPage],
  );

  useEffect(() => {
    void loadFirstPage();
    return () => {
      currentLoad.current += 1;
    };
  }, [loadFirstPage]);

  return { state, loadFirstPage, loadNextPage };
}

/**
 * "Show more" and "Try again" can go away when the page they asked for arrives, and the keyboard focus would then fall
 * to the top of the document. It goes to the last entry instead, or to the block when there is none. When the page
 * fails again, it goes to the new "Try again" (WCAG 2.4.3).
 */
function useFocusKeptAfterMore(state: PagesState) {
  const block = useRef<HTMLDivElement>(null);
  const isWaiting = useRef(false);
  useEffect(() => {
    // A new subject or filter starts again: what was asked for no longer arrives.
    if (state.firstPage !== "done") isWaiting.current = false;
    if (!isWaiting.current || state.morePage === "loading") return;
    isWaiting.current = false;
    // Focus is moved only when it was lost, never from something the user has gone to meanwhile.
    if (document.activeElement !== document.body) return;
    if (state.morePage !== "idle") {
      block.current?.querySelector<HTMLElement>("[data-testid='timeline-more-failed'] button")?.focus();
      return;
    }
    const entries = block.current?.querySelectorAll<HTMLElement>("[data-testid='timeline-entry']");
    const target = entries?.[entries.length - 1] ?? block.current;
    if (!target) return;
    target.tabIndex = -1;
    target.focus();
  }, [state]);
  return { block, noteMoreAsked: () => { isWaiting.current = true; } };
}

/**
 * The actions later features have filled for this timeline and the user may use, each by its own name, or nothing when
 * there are none (FR-025). Logging an interaction is left out: the record header offers it, once (design-system.md 12.1).
 */
function TimelineActions({ subject, getMyAccess }: { subject: TimelineSubject; getMyAccess?: () => Promise<MyAccessActions> }) {
  const allowed = useAllowedTimelineActions(subject, getMyAccess).filter((action) => action.key !== LOG_INTERACTION_ACTION_KEY);
  if (allowed.length === 0) return null;
  return (
    <div data-testid="timeline-places" className="timeline-row">
      {allowed.map((action) => <SecondaryButton key={action.label} label={action.label} onClick={action.run} />)}
    </div>
  );
}

/**
 * Asks for the next page. While one is loading it is marked disabled and does nothing, but is not removed or natively
 * disabled: either would drop the keyboard focus to the top of the page.
 */
function ShowMoreButton({ isLoading, onClick }: { isLoading: boolean; onClick: () => void }) {
  return (
    <button
      type="button" aria-disabled={isLoading ? true : undefined} onClick={() => { if (!isLoading) onClick(); }}
      className={SECONDARY_BUTTON_CLASS}
    >
      Show more
    </button>
  );
}

const keyOf = (entry: TimelineEntryView) => `${entry.kind}:${entry.id}`;

interface EntryGroupProps {
  title: string;
  entries: TimelineEntryView[];
  selectedKey: string | undefined;
  onSelect: (key: string) => void;
}

function EntryGroup({ title, entries, selectedKey, onSelect }: EntryGroupProps) {
  if (entries.length === 0) return null;
  return (
    <section>
      <h3>{title}</h3>
      <ul className="timeline-list">
        {entries.map((entry) => (
          <TimelineEntryRow key={keyOf(entry)} entry={entry} isSelected={keyOf(entry) === selectedKey} onSelect={() => onSelect(keyOf(entry))} />
        ))}
      </ul>
    </section>
  );
}

/**
 * The entry shown beside the history: the one the user chose while it is still listed, otherwise the newest past one,
 * otherwise the first. `choose` also moves a narrow screen down to the panel, which sits below the history there.
 */
function useSelectedEntry(entries: readonly TimelineEntryView[]) {
  const [chosenKey, setChosenKey] = useState<string>();
  const panel = useRef<HTMLElement>(null);
  const selected = entries.find((entry) => keyOf(entry) === chosenKey)
    ?? entries.find((entry) => entry.group === "history") ?? entries[0];
  const choose = (key: string) => {
    setChosenKey(key);
    // matchMedia is missing outside a browser, where there is nothing to scroll.
    if (window.matchMedia?.(PANEL_BELOW_QUERY).matches) panel.current?.focus();
  };
  return { selected, panel, choose };
}

/** Narrower than this many CSS pixels, timeline.css stacks the panel below the history. */
const PANEL_BELOW = 1024;
const PANEL_BELOW_QUERY = `(max-width: ${PANEL_BELOW - 1}px)`;

interface FrameProps {
  heading: string | undefined;
  blockRef?: RefObject<HTMLDivElement | null>;
  beside?: ReactNode;
  children: ReactNode;
}

/** The history card, with its title, and the chosen entry beside it. Every state of the block keeps this frame. */
function HistoryFrame({ heading, blockRef, beside, children }: FrameProps) {
  return (
    <div data-testid="timeline" ref={blockRef} className={beside ? "timeline-layout has-selected" : "timeline-layout"}>
      <section className="theme-card timeline-history">
        {heading !== undefined && <h3 className="timeline-title">{heading}</h3>}
        {children}
      </section>
      {beside}
    </div>
  );
}

/**
 * The values the filters may offer, got once for each subject and again on `tryAgain`. A client with no such call gives
 * none. A call that fails sets `failed`: the timeline still shows, only without filters, because the choices are a
 * convenience and never a gate.
 */
function useFilterChoices(client: TimelineClient, subject: TimelineSubject) {
  const [choices, setChoices] = useState<FilterChoices | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { recordType, recordId } = subject;
  useEffect(() => {
    setChoices(undefined);
    setFailed(false);
    if (client.getFilterChoices === undefined) return;
    let current = true;
    client.getFilterChoices({ recordType, recordId }).then(
      (offered) => { if (current) setChoices(offered); },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [client, recordType, recordId, attempt]);
  return { choices, failed, tryAgain: () => setAttempt((count) => count + 1) };
}

interface NoEntriesProps {
  subject: TimelineSubject;
  getMyAccess?: () => Promise<MyAccessActions>;
  hasMore: boolean;
  isFiltered: boolean;
}

/** What a page with no entry says: more to look through, nothing that matches, or nothing yet. */
function NoEntries({ subject, getMyAccess, hasMore, isFiltered }: NoEntriesProps) {
  if (hasMore) return <p>{KEEP_LOOKING_MESSAGE}</p>;
  if (!isFiltered) return <EmptyState text={EMPTY_MESSAGE} action={<TimelineActions subject={subject} getMyAccess={getMyAccess} />} />;
  return (
    <>
      <p>{NO_MATCH_MESSAGE}</p>
      <TimelineActions subject={subject} getMyAccess={getMyAccess} />
    </>
  );
}

interface TimelineProps {
  subject: TimelineSubject;
  /** The timeline client; when absent, the signed-in session's. */
  client?: TimelineClient;
  filters?: TimelineFilterValues;
  /** The actions the user's roles allow, to decide which of the timeline's actions are offered. */
  getMyAccess?: () => Promise<MyAccessActions>;
  /** Words for the active filters in place of the block's own, and what else to do when they are cleared. */
  filterSummary?: string;
  onClearFilters?: () => void;
  /** The title of the history card, on a record page. */
  heading?: string;
}

export function Timeline({ subject, client, filters, getMyAccess, filterSummary, onClearFilters, heading }: TimelineProps) {
  const sessionClient = useSessionTimelineClient();
  const timelineClient = client ?? sessionClient;
  if (timelineClient === undefined) throw new Error("A timeline needs a timeline client or a signed-in session.");
  // The filters the user has chosen are held here and nowhere else: not in the address, not in storage (TB-W6, T-12).
  // `filters` only gives the starting values.
  const [chosen, setChosen] = useState<TimelineFilterValues>(filters ?? {});
  const filterChoices = useFilterChoices(timelineClient, subject);
  const { choices } = filterChoices;
  // F-015: the session's role lens goes with every page; a new choice starts the history again from its first page.
  const roleLens = useOptionalRoleLens();
  // A page that already shows the lens (a person's or organisation's page) has one lens, not two.
  const lensShownAbove = useLensShownAbove();
  const lensKey = JSON.stringify(roleLens === undefined ? {} : lensQueryOf(roleLens.choice));
  const lensSet = lensKey !== "{}";
  const { state, loadFirstPage, loadNextPage } = useTimelinePages(timelineClient, subject, JSON.stringify(chosen), lensKey);
  const { block, noteMoreAsked } = useFocusKeptAfterMore(state);
  const showMore = (cursor: string) => {
    noteMoreAsked();
    void loadNextPage(cursor);
  };
  const clearAll = () => {
    setChosen({});
    onClearFilters?.();
  };
  const { selected, panel, choose } = useSelectedEntry(state.entries);
  const listener = useContext(HistoryListener);
  useEffect(() => {
    if (state.firstPage !== "done" || state.filtersKey !== "{}" || lensSet) return;
    listener?.({ recordId: subject.recordId, entries: state.entries, hasMore: state.nextCursor !== undefined });
    // The subject's id is not a trigger of its own: its entries arrive as a new state.
  }, [state, listener]);
  const backToEntry = () => block.current?.querySelector<HTMLElement>("[data-testid='entry-details'][aria-pressed='true']")?.focus();
  // The filter controls stay in place while a page loads, so a user who has just chosen a filter keeps their place.
  const controls = (
    <>
      {roleLens !== undefined && !lensShownAbove && <><RoleLens /><RoleLensSummary /></>}
      <TimelineFilters
        choices={choices} values={chosen} onChange={setChosen} onClearAll={clearAll}
        summary={filterSummary ?? filterSummaryOf(chosen, choices)}
      />
    </>
  );

  if (state.firstPage === "loading") {
    return (
      <HistoryFrame heading={heading}>
        {controls}
        <div role="status" aria-busy="true">
          <p>{LOADING_MESSAGE}</p>
        </div>
      </HistoryFrame>
    );
  }
  if (state.firstPage !== "done") {
    const failure = failureShown(state.firstPage.failed);
    // One "Try again" for the whole block: filter choices that failed with the history are asked for again with it.
    const tryBoth = () => {
      if (filterChoices.failed) filterChoices.tryAgain();
      void loadFirstPage();
    };
    return (
      <HistoryFrame heading={heading}>
        {controls}
        {lensSet && isBusyProblem(new RecordsProblem(state.firstPage.failed))
          ? <RoleLensBusy onTryAgain={tryBoth} />
          : <ErrorState message={failure.message} onTryAgain={failure.canTryAgain ? tryBoth : undefined} />}
      </HistoryFrame>
    );
  }

  const unfinished = state.entries.filter((entry) => entry.group !== "history");
  const history = state.entries.filter((entry) => entry.group === "history");
  const morePage = state.morePage;

  return (
    <HistoryFrame heading={heading} blockRef={block} beside={selected && <SelectedItemPanel ref={panel} entry={selected} onBack={backToEntry} />}>
      {controls}
      {filterChoices.failed && (
        <div role="alert">
          <p>{FILTERS_FAILED_MESSAGE}</p>
          <SecondaryButton label="Try again" onClick={filterChoices.tryAgain} />
        </div>
      )}
      {!state.rollUpComplete && <p>{ROLL_UP_MESSAGE}</p>}
      {state.entries.length === 0 && lensSet && state.nextCursor === undefined ? (
        <RoleLensEmpty />
      ) : state.entries.length === 0 ? (
        <NoEntries
          subject={subject} getMyAccess={getMyAccess} hasMore={state.nextCursor !== undefined}
          isFiltered={filterSummaryOf(chosen, choices) !== undefined}
        />
      ) : (
        <>
          <TimelineActions subject={subject} getMyAccess={getMyAccess} />
          <EntryGroup title="Upcoming and overdue" entries={unfinished} selectedKey={selected && keyOf(selected)} onSelect={choose} />
          <EntryGroup title="History" entries={history} selectedKey={selected && keyOf(selected)} onSelect={choose} />
        </>
      )}
      {morePage === "loading" && (
        <div role="status" aria-busy="true">
          <p>{LOADING_MESSAGE}</p>
        </div>
      )}
      {typeof morePage === "object" && state.nextCursor !== undefined && (
        <div data-testid="timeline-more-failed">
          <ErrorState
            message={failureShown(morePage.failed).message}
            onTryAgain={failureShown(morePage.failed).canTryAgain ? () => showMore(state.nextCursor!) : undefined}
          />
        </div>
      )}
      {state.nextCursor !== undefined && (
        <ShowMoreButton isLoading={morePage === "loading"} onClick={() => showMore(state.nextCursor!)} />
      )}
    </HistoryFrame>
  );
}
