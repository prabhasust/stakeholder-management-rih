// F-033 T087 (FR-027, FR-028, NFR-005; UI-07): the knowledge sessions the user may open, with title, participant, facilitator, date and
// status, and "Plan a session" for a data steward or S&E lead only. The list is the backend's: a session the user may not open is not
// in it. The reading is page by page; only the cursors of pages already seen are kept, in memory.
import { useCallback, useEffect, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { LoadingState } from "../../shared/components/LoadingState";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { StatusChip } from "../../shared/components/StatusChip";
import { formatDate } from "../../shared/format/date-time";
import { navigate } from "../../shared/shell/routing";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { ListPager, showingWords } from "../../shared/records/ListPager";
import type { KnowledgeClient, KnowledgeSession } from "./knowledge-client";
import { KNOWLEDGE_WORDS, STEP_WORDS } from "./knowledge-messages";
import { useKnowledgeClient } from "./knowledge-session";
import { PlanSessionDialog, type SearchParticipants } from "./PlanSessionDialog";

const PAGE_SIZE = 25;
export const sessionPath = (sessionId: string) => `/knowledge-sessions/${sessionId}`;

type View =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; sessions: readonly KnowledgeSession[]; hasNext: boolean };

interface SessionListProps {
  client: KnowledgeClient;
  /** Whether the user may plan a session: a data steward or an S&E lead. The backend decides again. */
  canPlan: boolean;
  onOpen: (sessionId: string) => void;
  /**
   * How the participant is found. The contract has no door that looks a hub user up by name, so a page given none finds no one
   * (recorded in implementation-notes.md for a person to decide).
   */
  searchParticipants?: SearchParticipants;
}

const noParticipants: SearchParticipants = async () => [];

export function SessionList({ client, canPlan, onOpen, searchParticipants }: SessionListProps) {
  // cursors[n] is the cursor that opens page n + 1; page 1 has none.
  const [cursors, setCursors] = useState<Array<string | undefined>>([undefined]);
  const [view, setView] = useState<View>({ state: "loading" });
  const [planning, setPlanning] = useState(false);
  const page = cursors.length;
  const [following, setFollowing] = useState<string>();

  const read = useCallback(async () => {
    setView({ state: "loading" });
    try {
      const reply = await client.listSessions(cursors[cursors.length - 1]);
      setFollowing(reply.nextCursor);
      setView({ state: "ready", sessions: reply.sessions, hasNext: reply.nextCursor !== undefined });
    } catch (error) {
      setView({ state: "error", message: problemMessage(error instanceof RecordsProblem ? error.kind : "unavailable", "read").lines.join(" ") });
    }
  }, [client, cursors]);
  useEffect(() => { void read(); }, [read]);

  return (
    <section aria-labelledby="session-list-heading" data-testid="session-list">
      <h2 id="session-list-heading">{KNOWLEDGE_WORDS.title}</h2>
      {canPlan && <PrimaryButton label={KNOWLEDGE_WORDS.plan} onClick={() => setPlanning(true)} />}
      {view.state === "loading" && <LoadingState />}
      {view.state === "error" && <ErrorState message={view.message} onTryAgain={() => { void read(); }} />}
      {view.state === "ready" && view.sessions.length === 0 && <p>{KNOWLEDGE_WORDS.none}</p>}
      {view.state === "ready" && view.sessions.length > 0 && (
        <>
          <table>
            <caption className="visually-hidden">Knowledge sessions, newest first</caption>
            <thead>
              <tr><th scope="col">Title</th><th scope="col">Participant</th><th scope="col">Facilitator</th><th scope="col">Date</th><th scope="col">Status</th></tr>
            </thead>
            <tbody>
              {view.sessions.map((session) => (
                <tr key={session.id} data-testid="session-row">
                  <th scope="row"><button type="button" className="button-secondary" onClick={() => onOpen(session.id)}>{session.title}</button></th>
                  <td>{session.participant.displayName}</td>
                  <td>{session.facilitator.displayName}</td>
                  <td>{formatDate(`${session.date}T00:00:00+11:00`)}</td>
                  <td><StatusChip tone={session.status === "closed" || session.status === "confirmed" ? "good" : "steady"} word={STEP_WORDS[session.status]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <ListPager
            words={showingWords(page, PAGE_SIZE, view.sessions.length)} hasPrevious={page > 1} hasNext={view.hasNext}
            onPrevious={() => setCursors(cursors.slice(0, -1))} onNext={() => { if (following !== undefined) setCursors([...cursors, following]); }}
          />
        </>
      )}
      {planning && (
        <PlanSessionDialog client={client} searchParticipants={searchParticipants ?? noParticipants} onClose={() => setPlanning(false)} onPlanned={(id) => { setPlanning(false); onOpen(id); }} />
      )}
    </section>
  );
}

/** @param canPlan whether the user's role may plan a session (a data steward or an S&E lead) */
export function SessionListPage({ canPlan, searchParticipants }: { canPlan: boolean; searchParticipants?: SearchParticipants }) {
  return <SessionList client={useKnowledgeClient()} canPlan={canPlan} searchParticipants={searchParticipants} onOpen={(id) => navigate(sessionPath(id))} />;
}
