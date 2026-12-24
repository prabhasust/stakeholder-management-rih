// F-030 T033 (FR-001, FR-002, B7; contracts/briefing-page-ui.md section 2): the Briefings page. A search for an issue to brief on (until
// F-022 builds the issue page), the person's own upcoming meetings (only when calendar reading is on and the person has opted in), and
// one line saying people and organisations are briefed from their own pages.
import { useEffect, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import type { IconName } from "../../shared/components/icon-name";
import { InAppLink } from "../../shared/components/InAppLink";
import { LoadingState } from "../../shared/components/LoadingState";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { formatDateTime } from "../../shared/format/date-time";
import { navigate } from "../../shared/shell/routing";
import { BandPanel } from "../../shared/theme-components/BandPanel";
import { IconTile } from "../../shared/theme-components/IconTile";
import { Page } from "../../shared/theme-components/Page";
import { SearchField } from "../../shared/theme-components/SearchField";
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

/** One thing to brief on: its icon and name, and the button that opens its briefing. */
function Choice({ icon, name, detail, path }: { icon: IconName; name: string; detail?: string; path: string }) {
  return (
    <li>
      <span className="record-name line-list-words">
        <IconTile icon={icon} />
        <span className="record-name-words"><strong>{name}</strong>{detail !== undefined && <span className="briefing-muted">{detail}</span>}</span>
      </span>
      <SecondaryButton label="Brief me" name={`Brief me on ${name}`} onClick={() => navigate(path)} />
    </li>
  );
}

function Meetings({ client }: { client: BriefingClient }) {
  const meetings = useLoaded<MeetingList>(() => client.listMeetings());
  if (meetings.phase === "loading") return <LoadingState />;
  if (meetings.phase === "failed") return <ErrorState message={wordsOfProblem(meetings.problem)} />;
  const { state, meetings: listed } = meetings.value;
  // With the calendar switch off, the section is not shown at all (Story 2 scenario 7).
  if (state === "switched-off") return null;
  return (
    <BandPanel area="Briefings" title="Your upcoming meetings" icon="calendar" testId="briefing-meetings">
      <div className="band-panel-body">
        {state === "not-opted-in" && <p>{BRIEFING_MESSAGES["MSG-CAL-OFF"]}</p>}
        {state === "listed" && listed.length === 0 && <p className="briefing-muted">No meetings in the next 14 days.</p>}
        {state === "listed" && listed.length > 0 && (
          <ul className="line-list">
            {listed.map((meeting) => (
              <Choice key={meeting.eventId} icon="calendar" name={meeting.subject} detail={formatDateTime(meeting.startsAt)} path={packPathOf("meeting", meeting.eventId)} />
            ))}
          </ul>
        )}
      </div>
    </BandPanel>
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
  const search = () => setAsked(text.trim() === "" ? undefined : text.trim());
  return (
    <BandPanel area="Briefings" title="Brief me on an issue" icon="briefings" testId="briefing-issues">
      <form role="search" className="filter-bar" onSubmit={(event) => { event.preventDefault(); search(); }}>
        <SearchField label="Find an issue" value={text} onChange={setText} />
        <SecondaryButton label="Search" onClick={search} />
      </form>
      <div className="band-panel-body">
        {issues.phase === "loading" && <LoadingState />}
        {issues.phase === "failed" && <ErrorState message={wordsOfProblem(issues.problem)} />}
        {issues.phase === "ready" && issues.value.issues.length === 0 && <p className="briefing-muted">No issues found.</p>}
        {issues.phase === "ready" && issues.value.issues.length > 0 && (
          <ul className="line-list">
            {issues.value.issues.map((issue) => <Choice key={issue.id} icon="issues" name={issue.title} path={packPathOf("issue", issue.id)} />)}
          </ul>
        )}
      </div>
    </BandPanel>
  );
}

export function BriefingsPage({ client }: { client: BriefingClient }) {
  return (
    <div data-testid="briefings-page">
      <Page description={<>To brief on a person or an organisation, open their page and choose <strong>Brief me</strong>. You can find them in the <InAppLink path="/stakeholders">register</InAppLink>.</>}>
        <div className="page-columns">
          <Issues client={client} />
          <Meetings client={client} />
        </div>
      </Page>
    </div>
  );
}
