// The access-report page (F-034 FR-035, FR-036; contracts/admin-area-ui.md section 6), for the compliance reviewer only: the role
// check is the shell's, and F-008's door decides again on every call.
// - A period is two date-and-time fields and **Show report**. Both are checked here first ("Enter a date and time.", "The start
//   must be before the end."), and nothing is sent until they pass.
// - The report is F-008's, shown as it comes: oldest submission first, 50 a page. **Next page** uses the page token the door gave and
//   **Previous page** goes back through the tokens kept here, so no earlier page is asked for twice by guesswork.
// - F-008 refuses a period with `bad_request`, an English title and no code; the title is mapped to words below. The browser does not
//   hold F-008's retention setting, so that refusal always comes from the hub.
// - No export: this page reads and shows, and has no control that saves or sends the report (A-07).
import { useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import { Card } from "../../shared/theme-components/Card";
import { EmptyNote } from "../../shared/theme-components/EmptyNote";
import { FormField } from "../../shared/theme-components/form-fields";
import { Page } from "../../shared/theme-components/Page";
import { useAdminClient } from "../admin/api/admin-session";
import "../admin/admin.css";
import "../../shared/records/records.css";
import type { AccessReportEntry, AccessReportPage as ReportPage } from "./access-report-client";

const WORDS = {
  enterDate: "Enter a date and time.",
  startBeforeEnd: "The start must be before the end.",
  withinRetention: "Choose a start date within the retention period.",
  general: "The hub could not show this period. Check the dates and try again.",
  empty: "No access report entries for this period.",
} as const;

/** F-008's refusal titles (Observed in `elevation-routes.ts`), by the words each is told in. Any other title gets the general words. */
const REFUSAL_WORDS: Record<string, string> = {
  "The period starts before the retention period": WORDS.withinRetention,
  "from must not be after to": WORDS.startBeforeEnd,
  "from and to must be dates and times": WORDS.enterDate,
};

const COLUMNS: ReadonlyArray<{ heading: string; cell: (entry: AccessReportEntry) => string }> = [
  { heading: "Requester", cell: (entry) => entry.requesterId },
  { heading: "Approver", cell: (entry) => entry.approverId ?? "" },
  { heading: "Role", cell: (entry) => entry.role },
  { heading: "Scopes opened", cell: (entry) => entry.scopesOpened.join(", ") },
  { heading: "Levels opened", cell: (entry) => entry.levelsOpened.join(", ") },
  { heading: "Reason", cell: (entry) => entry.reason },
  { heading: "Requested minutes", cell: (entry) => String(entry.requestedMinutes) },
  { heading: "Submitted", cell: (entry) => entry.submittedAt },
  { heading: "Actual start", cell: (entry) => entry.actualStart ?? "" },
  { heading: "Approved end", cell: (entry) => entry.approvedEnd ?? "" },
  { heading: "Actual end", cell: (entry) => entry.actualEnd ?? "" },
  { heading: "Outcome", cell: (entry) => entry.outcome },
  { heading: "Refusal code", cell: (entry) => entry.refusalCode ?? "" },
  { heading: "End reason", cell: (entry) => entry.endReason ?? "" },
];

type Shown =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "refused"; words: string }
  | { state: "failed"; kind: ProblemKind }
  | { state: "ready"; page: ReportPage };

interface Period { from: string; to: string }

/** The words at fault for each field of the period, or none. A date and time that cannot be read counts as empty. */
function problemsOf(from: string, to: string): { from?: string; to?: string; range?: string } {
  const start = Date.parse(from);
  const end = Date.parse(to);
  return {
    from: Number.isNaN(start) ? WORDS.enterDate : undefined,
    to: Number.isNaN(end) ? WORDS.enterDate : undefined,
    range: !Number.isNaN(start) && !Number.isNaN(end) && start > end ? WORDS.startBeforeEnd : undefined,
  };
}

/** One entry row; its test id and submission time let a test follow the order without reading words. */
function EntryRow({ entry }: { entry: AccessReportEntry }) {
  return (
    <tr data-testid={`access-report-row-${entry.requestId}`} data-submitted={entry.submittedAt}>
      {COLUMNS.map((column) => <td key={column.heading}>{column.cell(entry)}</td>)}
    </tr>
  );
}

export default function AccessReportPage() {
  const client = useAdminClient();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [errors, setErrors] = useState<ReturnType<typeof problemsOf>>({});
  // The period that was asked for and the tokens of the pages shown so far: the last is the page on screen (undefined is page 1).
  const [asked, setAsked] = useState<Period | undefined>(undefined);
  const [tokens, setTokens] = useState<Array<string | undefined>>([undefined]);
  const [shown, setShown] = useState<Shown>({ state: "idle" });

  async function load(period: Period, pageTokens: Array<string | undefined>) {
    setShown({ state: "loading" });
    try {
      const page = await client.readAccessReport({ from: period.from, to: period.to, pageToken: pageTokens[pageTokens.length - 1] });
      setTokens(pageTokens);
      setShown({ state: "ready", page });
    } catch (error) {
      if (error instanceof RecordsProblem && error.kind === "bad_request") {
        setShown({ state: "refused", words: REFUSAL_WORDS[error.detail ?? ""] ?? WORDS.general });
      } else {
        setShown({ state: "failed", kind: error instanceof RecordsProblem ? error.kind : "unavailable" });
      }
    }
  }

  function showReport() {
    const problems = problemsOf(from, to);
    setErrors(problems);
    if (problems.from !== undefined || problems.to !== undefined || problems.range !== undefined) return;
    // The fields are the browser's own clock; the request names the same moments in UTC.
    const period = { from: new Date(from).toISOString(), to: new Date(to).toISOString() };
    setAsked(period);
    void load(period, [undefined]);
  }

  const page = shown.state === "ready" ? shown.page : undefined;
  const periodWords = errors.range ?? (shown.state === "refused" ? shown.words : undefined);
  return (
    <div data-testid="access-report">
      <Page>
        <div className="band-cards page-stack">
        <Card title="Period" icon="calendar">
          <form noValidate className="form-stack" onSubmit={(event) => { event.preventDefault(); showReport(); }}>
            <div className="access-report-period">
            <FormField label="From" error={errors.from}
              control={(control) => <input {...control} data-testid="access-report-from" className="form-control" type="datetime-local" value={from} onChange={(event) => setFrom(event.target.value)} />} />
            <FormField label="To" error={errors.to}
              control={(control) => <input {...control} data-testid="access-report-to" className="form-control" type="datetime-local" value={to} onChange={(event) => setTo(event.target.value)} />} />
            </div>
            {periodWords !== undefined && <p role="alert" className="form-error">{periodWords}</p>}
            <div className="admin-buttons">
              <button type="submit" className="button-primary" disabled={shown.state === "loading"}>Show report</button>
            </div>
          </form>
        </Card>
        {shown.state === "failed" && (
          <div role="alert">{problemMessage(shown.kind, "read").lines.map((line) => <p key={line}>{line}</p>)}</div>
        )}
        {page !== undefined && page.entries.length === 0 && <Card title="Requests" icon="lock"><EmptyNote icon="lock" text={WORDS.empty} /></Card>}
        {page !== undefined && page.entries.length > 0 && (
          <Card title="Requests" icon="lock">
            {/* The table scrolls sideways on a narrow screen, so the keyboard must be able to reach it (WCAG 2.1.1). */}
            <div className="list-table-wrap" role="region" aria-label="Access report requests" tabIndex={0}>
              <table className="list-table">
                <thead><tr>{COLUMNS.map((column) => <th key={column.heading} scope="col">{column.heading}</th>)}</tr></thead>
                <tbody>{page.entries.map((entry) => <EntryRow key={entry.requestId} entry={entry} />)}</tbody>
              </table>
            </div>
            <div className="admin-buttons">
              <SecondaryButton label="Previous page" disabled={tokens.length < 2}
                onClick={() => { if (asked !== undefined) void load(asked, tokens.slice(0, -1)); }} />
              <SecondaryButton label="Next page" disabled={page.nextPageToken === undefined}
                onClick={() => { if (asked !== undefined) void load(asked, [...tokens, page.nextPageToken]); }} />
            </div>
          </Card>
        )}
        </div>
      </Page>
    </div>
  );
}
