// The Usage section of the admin area (F-034 FR-019, FR-020, FR-030; admin-area-ui.md section 4).
// - One week at a time, the current week first (asked for with no week). **Previous week** and **Next week** ask for the Monday
//   a week before or after the one shown; Next is off on the current week and Previous on the earliest week the backend names.
// - Figures only: the tiles hold counts and the heading holds the week. No name, record, link or split is ever shown (FR-020).
// - A week with no activity shows every tile at 0 and says so in words.
import { useCallback, useEffect, useState } from "react";
import { SecondaryButton } from "../../../shared/components/SecondaryButton";
import { problemMessage } from "../../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../../shared/records/records-client";
import { Card } from "../../../shared/theme-components/Card";
import { EmptyNote } from "../../../shared/theme-components/EmptyNote";
import { KpiStrip } from "../../../shared/theme-components/KpiStrip";
import { USAGE_WORDS } from "../admin-messages";
import type { AdminUsageReport } from "../api/admin-client";
import { useAdminClient } from "../api/admin-session";
import "../admin.css";

type Read =
  | { state: "loading" }
  | { state: "failed"; kind: ProblemKind }
  | { state: "ready"; report: AdminUsageReport };

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** The Monday a whole number of weeks from this one, as YYYY-MM-DD. The dates are calendar dates, so UTC arithmetic is exact. */
const weeksFrom = (monday: string, weeks: number): string =>
  new Date(Date.parse(`${monday}T00:00:00Z`) + weeks * 7 * MILLISECONDS_PER_DAY).toISOString().slice(0, 10);

/** "Week of Monday 23 November 2026 (Canberra time)". */
function headingOf(monday: string): string {
  const [year, month, day] = monday.split("-").map(Number);
  return `Week of Monday ${day} ${MONTHS[month - 1]} ${year} (Canberra time)`;
}

export function UsageSection() {
  const client = useAdminClient();
  // `undefined` is the current week, so the first read names no week.
  const [week, setWeek] = useState<string | undefined>(undefined);
  const [reads, setReads] = useState(0);
  const [read, setRead] = useState<Read>({ state: "loading" });

  useEffect(() => {
    let current = true;
    setRead({ state: "loading" });
    client.readUsageReport(week).then(
      (report) => { if (current) setRead({ state: "ready", report }); },
      (error: unknown) => { if (current) setRead({ state: "failed", kind: error instanceof RecordsProblem ? error.kind : "unavailable" }); },
    );
    return () => { current = false; };
  }, [client, week, reads]);

  const readAgain = useCallback(() => setReads((count) => count + 1), []);

  if (read.state === "failed") {
    return (
      <div data-testid="admin-usage-section" role="alert">
        <Card>
          {problemMessage(read.kind, "read").lines.map((line) => <p key={line}>{line}</p>)}
          <SecondaryButton label="Try again" onClick={readAgain} />
        </Card>
      </div>
    );
  }
  if (read.state === "loading") return <p data-testid="admin-usage-section">{USAGE_WORDS.loading}</p>;

  const { report } = read;
  const start = report.week.start;
  const { aiSuggestions: ai } = report;
  return (
    <div data-testid="admin-usage-section" className="band-cards">
      <Card>
      <div className="card-stack compact-buttons">
      <h3 data-testid="admin-usage-week" className="section-title">{headingOf(start)}</h3>
      <div className="admin-buttons">
        <SecondaryButton label="Previous week" disabled={start <= report.earliestWeek} onClick={() => setWeek(weeksFrom(start, -1))} />
        <SecondaryButton label="Next week" disabled={start >= report.currentWeek} onClick={() => setWeek(weeksFrom(start, 1))} />
      </div>
      <KpiStrip figures={[
        { label: "pilot users active", number: `${report.activeUsers} of ${report.pilotUsers}`, testId: "admin-usage-tile-active" },
        { label: "Captures", number: report.captures, testId: "admin-usage-tile-captures" },
        { label: "Confirmations", number: report.confirmations, testId: "admin-usage-tile-confirmations" },
        { label: "AI suggestions made", number: ai.made, testId: "admin-usage-tile-made" },
      ]} />
      <KpiStrip figures={[
        { label: "Accepted", number: ai.accepted, testId: "admin-usage-tile-accepted" },
        { label: "Edited", number: ai.edited, testId: "admin-usage-tile-edited" },
        { label: "Rejected", number: ai.rejected, testId: "admin-usage-tile-rejected" },
      ]} />
      <p data-testid="admin-usage-tile-acceptedIncludingEdited">{`${ai.acceptedIncludingEdited} accepted (including edited)`}</p>
      {!report.hasActivity && <EmptyNote icon="chart" text={USAGE_WORDS.noActivity} />}
      </div>
      </Card>
    </div>
  );
}
