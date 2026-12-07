// The timeline building block (F-016 contracts/timeline-building-block.md TB-02; FR-001, FR-002, FR-004, FR-006,
// FR-028, NFR-002, NFR-UX-09, NFR-UX-10). It asks the door for one page at a time and shows what comes back:
// "Upcoming and overdue" first, then "History"; a group with no entries is not shown. It has the loading, empty and
// error states, and "Show more" for the next page. "None yet" and "none match the filters" are said differently, and
// filter choices that could not be got are said so.
//
// A failure never leaves a partial list looking complete: when the first page fails nothing is listed, and when a
// later page fails the entries already shown stay and an error with "Try again" says more could not be loaded.
// "Show more" stays where it is while the next page loads, so a keyboard user keeps their place (WCAG 2.4.3).
// The words are UI-07 (M-01 to M-04); the word "scope" is never shown (FR-028).
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorState } from "../components/ErrorState";
import { SecondaryButton, SECONDARY_BUTTON_STYLE } from "../components/SecondaryButton";
import { problemMessage, type ProblemKind } from "../records/problem-messages";
import { allowedQuickCreates } from "../records/quick-create-registry";
import type { MyAccessActions } from "../records/records-client";
import { RecordsProblem } from "../records/records-client";
import { EmptyState } from "../shell/EmptyState";
import { TimelineEntryRow } from "./TimelineEntry";
import { filterSummaryOf, TimelineFilters } from "./TimelineFilters";
import type { FilterChoices, TimelineClient, TimelineEntryView, TimelineFilterValues, TimelineSubject } from "./timeline-client";
import { LOG_ONE_ACTION_KEY, useTimelineQuickActions, type TimelineQuickAction } from "./timeline-place";
import { useSessionTimelineClient } from "./timeline-session";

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
function useTimelinePages(client: TimelineClient, subject: TimelineSubject, filtersKey: string) {
  const [state, setState] = useState<PagesState>(LOADING_STATE);
  // An answer that arrives after the subject or filters changed is for a timeline no longer shown, so it is dropped.
  const currentLoad = useRef(0);
  const { recordType, recordId } = subject;

  const loadFirstPage = useCallback(async () => {
    const thisLoad = ++currentLoad.current;
    setState(LOADING_STATE);
    try {
      const filters = JSON.parse(filtersKey) as TimelineFilterValues;
      const page = await client.getTimeline({ subject: { recordType, recordId }, filters });
      if (thisLoad !== currentLoad.current) return;
      setState({ entries: page.entries, nextCursor: page.nextCursor, rollUpComplete: page.rollUpComplete, firstPage: "done", morePage: "idle" });
    } catch (problem) {
      if (thisLoad !== currentLoad.current) return;
      setState({ ...LOADING_STATE, firstPage: { failed: kindOfFailure(problem) } });
    }
  }, [client, recordType, recordId, filtersKey]);

  const loadNextPage = useCallback(
    async (cursor: string) => {
      const thisLoad = ++currentLoad.current;
      setState((shown) => ({ ...shown, morePage: "loading" }));
      try {
        const filters = JSON.parse(filtersKey) as TimelineFilterValues;
        const page = await client.getTimeline({ subject: { recordType, recordId }, filters, cursor });
        if (thisLoad !== currentLoad.current) return;
        setState((shown) => ({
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
    [client, recordType, recordId, filtersKey, loadFirstPage],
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
 * to the top of the document. It goes to the last entry instead, or to the block when there is none (WCAG 2.4.3).
 */
function useFocusKeptAfterMore(state: PagesState) {
  const block = useRef<HTMLDivElement>(null);
  const isWaiting = useRef(false);
  useEffect(() => {
    // A new subject or filter starts again: what was asked for no longer arrives.
    if (state.firstPage !== "done") isWaiting.current = false;
    if (!isWaiting.current || state.morePage !== "idle") return;
    isWaiting.current = false;
    // Focus is moved only when it was lost, never from something the user has gone to meanwhile.
    if (document.activeElement !== document.body) return;
    const entries = block.current?.querySelectorAll<HTMLElement>("[data-testid='timeline-entry']");
    const target = entries?.[entries.length - 1] ?? block.current;
    if (!target) return;
    target.tabIndex = -1;
    target.focus();
  }, [state]);
  return { block, noteMoreAsked: () => { isWaiting.current = true; } };
}

/**
 * The actions features have filled for this timeline and the user may use, each by its own name, or nothing when there
 * are none (FR-025). On an empty timeline the log-an-interaction action reads "Log one", beside the sentence; the others
 * keep their names.
 */
function TimelineActions({ subject, getMyAccess, empty }: { subject: TimelineSubject; getMyAccess?: () => Promise<MyAccessActions>; empty: boolean }) {
  const registered = useTimelineQuickActions();
  const { recordType, recordId } = subject;
  const [allowed, setAllowed] = useState<{ key: string; label: string; run: () => void }[]>([]);

  useEffect(() => {
    if (registered.length === 0 || getMyAccess === undefined) {
      setAllowed([]);
      return;
    }
    let current = true;
    getMyAccess().then(
      (access) => {
        // Each action is given this timeline's subject when it runs, so "Log one" starts with this person on it.
        const forThisSubject = (action: TimelineQuickAction) => ({ key: action.key, label: action.label, run: () => action.run({ recordType, recordId }) });
        if (current) setAllowed(allowedQuickCreates(registered, access.actions).map(forThisSubject));
      },
      // The list only guides the user; with no answer nothing is offered.
      () => { if (current) setAllowed([]); },
    );
    return () => { current = false; };
  }, [registered, getMyAccess, recordType, recordId]);

  if (allowed.length === 0) return null;
  const logOne = empty ? allowed.find((action) => action.key === LOG_ONE_ACTION_KEY) : undefined;
  const named = allowed.filter((action) => action !== logOne);
  return (
    <div data-testid="timeline-places" style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-1)" }}>
      {logOne && <SecondaryButton label="Log one" onClick={logOne.run} />}
      {named.map((action) => <SecondaryButton key={action.label} label={action.label} onClick={action.run} />)}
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
      style={isLoading ? { ...SECONDARY_BUTTON_STYLE, opacity: 0.6, cursor: "default" } : SECONDARY_BUTTON_STYLE}
    >
      Show more
    </button>
  );
}

function EntryGroup({ title, entries }: { title: string; entries: TimelineEntryView[] }) {
  if (entries.length === 0) return null;
  return (
    <section>
      <h3>{title}</h3>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {entries.map((entry) => (
          <TimelineEntryRow key={`${entry.kind}:${entry.id}`} entry={entry} />
        ))}
      </ul>
    </section>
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
  if (!isFiltered) return <EmptyState text={EMPTY_MESSAGE} action={<TimelineActions subject={subject} getMyAccess={getMyAccess} empty />} />;
  return (
    <>
      <p>{NO_MATCH_MESSAGE}</p>
      <TimelineActions subject={subject} getMyAccess={getMyAccess} empty={false} />
    </>
  );
}

interface TimelineProps {
  subject: TimelineSubject;
  /** The timeline client; when absent, the signed-in session's. */
  client?: TimelineClient;
  filters?: TimelineFilterValues;
  /** The actions the user's roles allow, to decide whether "Log one" is offered. */
  getMyAccess?: () => Promise<MyAccessActions>;
  /** Words for the active filters in place of the block's own, and what else to do when they are cleared. */
  filterSummary?: string;
  onClearFilters?: () => void;
}

export function Timeline({ subject, client, filters, getMyAccess, filterSummary, onClearFilters }: TimelineProps) {
  const sessionClient = useSessionTimelineClient();
  const timelineClient = client ?? sessionClient;
  if (timelineClient === undefined) throw new Error("A timeline needs a timeline client or a signed-in session.");
  // The filters the user has chosen are held here and nowhere else: not in the address, not in storage (TB-W6, T-12).
  // `filters` only gives the starting values.
  const [chosen, setChosen] = useState<TimelineFilterValues>(filters ?? {});
  const filterChoices = useFilterChoices(timelineClient, subject);
  const { choices } = filterChoices;
  const { state, loadFirstPage, loadNextPage } = useTimelinePages(timelineClient, subject, JSON.stringify(chosen));
  const { block, noteMoreAsked } = useFocusKeptAfterMore(state);
  const showMore = (cursor: string) => {
    noteMoreAsked();
    void loadNextPage(cursor);
  };
  const clearAll = () => {
    setChosen({});
    onClearFilters?.();
  };
  // The filter controls stay in place while a page loads, so a user who has just chosen a filter keeps their place.
  const controls = (
    <TimelineFilters
      choices={choices} values={chosen} onChange={setChosen} onClearAll={clearAll}
      summary={filterSummary ?? filterSummaryOf(chosen, choices)}
    />
  );

  if (state.firstPage === "loading") {
    return (
      <div data-testid="timeline">
        {controls}
        <div role="status" aria-busy="true">
          <p>{LOADING_MESSAGE}</p>
        </div>
      </div>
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
      <div data-testid="timeline">
        {controls}
        <ErrorState message={failure.message} onTryAgain={failure.canTryAgain ? tryBoth : undefined} />
      </div>
    );
  }

  const unfinished = state.entries.filter((entry) => entry.group !== "history");
  const history = state.entries.filter((entry) => entry.group === "history");
  const morePage = state.morePage;

  return (
    <div data-testid="timeline" ref={block}>
      {controls}
      {filterChoices.failed && (
        <div role="alert">
          <p>{FILTERS_FAILED_MESSAGE}</p>
          <SecondaryButton label="Try again" onClick={filterChoices.tryAgain} />
        </div>
      )}
      {!state.rollUpComplete && <p>{ROLL_UP_MESSAGE}</p>}
      {state.entries.length === 0 ? (
        <NoEntries
          subject={subject} getMyAccess={getMyAccess} hasMore={state.nextCursor !== undefined}
          isFiltered={filterSummaryOf(chosen, choices) !== undefined}
        />
      ) : (
        <>
          <TimelineActions subject={subject} getMyAccess={getMyAccess} empty={false} />
          <EntryGroup title="Upcoming and overdue" entries={unfinished} />
          <EntryGroup title="History" entries={history} />
        </>
      )}
      {morePage === "loading" && (
        <div role="status" aria-busy="true">
          <p>{LOADING_MESSAGE}</p>
        </div>
      )}
      {typeof morePage === "object" && state.nextCursor !== undefined && (
        <ErrorState
          message={failureShown(morePage.failed).message}
          onTryAgain={failureShown(morePage.failed).canTryAgain ? () => showMore(state.nextCursor!) : undefined}
        />
      )}
      {state.nextCursor !== undefined && (
        <ShowMoreButton isLoading={morePage === "loading"} onClick={() => showMore(state.nextCursor!)} />
      )}
    </div>
  );
}
