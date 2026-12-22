// F-030 T033 (FR-001, FR-002, B7; contracts/briefing-page-ui.md section 2): the Briefings page. A search for an issue to brief on (until
// F-022 builds the issue page), the person's own upcoming meetings (only when calendar reading is on and the person has opted in), and
// one line saying people and organisations are briefed from their own pages.
import { useEffect, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { InAppLink } from "../../shared/components/InAppLink";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { navigate } from "../../shared/shell/routing";
import type { BriefingClient, IssueChoices, MeetingList } from "./api/briefing-client";
import { BRIEFING_MESSAGES } from "./briefing-messages";
import { wordsOfProblem } from "./PackPage";
import { RecordsProblem } from "../../shared/records/records-client";
import "./briefings.css";

/** The address of a pack page. An event id is printable text of any shape, so it is encoded. */
export const packPathOf = (kind: string, id: string): string => `/briefings/for/${kind}/${encodeURIComponent(id)}`;

type Loaded<T> = { phase: "loading" } | { phase: "ready"; value: T } | { phase: "failed"; problem: RecordsProblem };

function useLoaded<T>(load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<Loaded<T>>({ phase: "loading" });
  useEffect(() => {
    let current = true;
    load().then((value) => { if (current) setState({ phase: "ready", value }); })
      .catch((error: unknown) => { if (current) setState({ phase: "failed", problem: error instanceof RecordsProblem ? error : new RecordsProblem("unavailable") }); });
    return () => { current = false; };
    // The loader is built from the client once per sign-in, so it is read once, when the section opens.
  }, []);
  return state;
}

function Meetings({ client }: { client: BriefingClient }) {
  const meetings = useLoaded<MeetingList>(() => client.listMeetings());
  if (meetings.phase === "loading") return <LoadingState />;
  if (meetings.phase === "failed") return <ErrorState message={wordsOfProblem(meetings.problem)} />;
  const { state, meetings: listed } = meetings.value;
  // With the calendar switch off, the section is not shown at all (Story 2 scenario 7).
  if (state === "switched-off") return null;
  return (
    <section aria-labelledby="briefing-meetings-title" data-testid="briefing-meetings">
      <h2 id="briefing-meetings-title">Your upcoming meetings</h2>
      {state === "not-opted-in" && <p>{BRIEFING_MESSAGES["MSG-CAL-OFF"]}</p>}
      {state === "listed" && listed.length === 0 && <p className="briefing-muted">No meetings in the next 14 days.</p>}
      {state === "listed" && listed.length > 0 && (
        <ul className="briefing-choices">
          {listed.map((meeting) => (
            <li key={meeting.eventId}>
              <span>{meeting.subject}</span> <span className="briefing-muted">{new Date(meeting.startsAt).toLocaleString()}</span>{" "}
              <SecondaryButton label="Brief me" name={`Brief me on ${meeting.subject}`} onClick={() => navigate(packPathOf("meeting", meeting.eventId))} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Issues({ client }: { client: BriefingClient }) {
  const [text, setText] = useState("");
  const [asked, setAsked] = useState<string | undefined>(undefined);
  const [issues, setIssues] = useState<Loaded<IssueChoices>>({ phase: "loading" });
  useEffect(() => {
    let current = true;
    setIssues({ phase: "loading" });
    client.listIssues(asked)
      .then((value) => { if (current) setIssues({ phase: "ready", value }); })
      .catch((error: unknown) => { if (current) setIssues({ phase: "failed", problem: error instanceof RecordsProblem ? error : new RecordsProblem("unavailable") }); });
    return () => { current = false; };
  }, [client, asked]);
  return (
    <section aria-labelledby="briefing-issues-title" data-testid="briefing-issues">
      <h2 id="briefing-issues-title">Brief me on an issue</h2>
      <form role="search" className="briefing-search" onSubmit={(event) => { event.preventDefault(); setAsked(text.trim() === "" ? undefined : text.trim()); }}>
        <label htmlFor="briefing-issue-search">Find an issue</label>
        <input id="briefing-issue-search" type="search" role="searchbox" value={text} minLength={1} maxLength={100} onChange={(event) => setText(event.target.value)} />
        <SecondaryButton label="Search" onClick={() => setAsked(text.trim() === "" ? undefined : text.trim())} />
      </form>
      {issues.phase === "loading" && <LoadingState />}
      {issues.phase === "failed" && <ErrorState message={wordsOfProblem(issues.problem)} />}
      {issues.phase === "ready" && issues.value.issues.length === 0 && <p className="briefing-muted">No issues found.</p>}
      {issues.phase === "ready" && issues.value.issues.length > 0 && (
        <ul className="briefing-choices">
          {issues.value.issues.map((issue) => (
            <li key={issue.id}>
              <span>{issue.title}</span>{" "}
              <SecondaryButton label="Brief me" name={`Brief me on ${issue.title}`} onClick={() => navigate(packPathOf("issue", issue.id))} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function BriefingsPage({ client }: { client: BriefingClient }) {
  return (
    <div data-testid="briefings-page" className="briefing-page">
      <p>To brief on a person or an organisation, open their page and choose <strong>Brief me</strong>. You can find them in the <InAppLink path="/stakeholders">register</InAppLink>.</p>
      <Issues client={client} />
      <Meetings client={client} />
    </div>
  );
}
