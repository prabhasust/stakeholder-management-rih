// The "Calendar matching" card of the profile page (F-018 FR-006, FS-CAP-02, NFR-PRV-06; CAP-15 and CAP-18). Off
// unless the user turns it on, with the notice of what is read beside the one switch. While matching is not switched on
// in this build, the card says so and offers no switch.
import { useEffect, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { Skeleton } from "../../shared/components/Skeleton";
import { formatDateTime } from "../../shared/format/date-time";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { Card } from "../../shared/theme-components/Card";
import { Switch } from "../../shared/theme-components/Switch";
import type { CalendarMatching, CaptureClient } from "./capture-client";
import { PROFILE_WORDS } from "./capture-messages";

type State =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; switchedOn: boolean; matching: CalendarMatching };

export function CalendarMatchingCard({ client }: { client: CaptureClient }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [saving, setSaving] = useState(false);
  const [saveProblem, setSaveProblem] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    Promise.all([client.getSettings(), client.getCalendarMatching()]).then(
      ([settings, matching]) => { if (current) setState({ status: "ready", switchedOn: settings.calendarMatchingAvailable, matching }); },
      () => { if (current) setState({ status: "failed" }); },
    );
    return () => { current = false; };
  }, [client, attempt]);

  async function turn(on: boolean) {
    setSaving(true);
    setSaveProblem(undefined);
    try {
      const matching = await client.setCalendarMatching({ idempotencyKey: crypto.randomUUID() }, on ? "on" : "off");
      setState({ status: "ready", switchedOn: true, matching });
    } catch (error) {
      if (!(error instanceof RecordsProblem)) throw error;
      setSaveProblem(problemMessage(error.kind, "save").lines.join(" "));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title={PROFILE_WORDS.cardTitle} icon="calendar">
      {state.status === "loading" && <Skeleton shape="card" rows={2} />}
      {state.status === "failed" && <ErrorState message={PROFILE_WORDS.loadFailed} onTryAgain={() => setAttempt((count) => count + 1)} />}
      {state.status === "ready" && !state.switchedOn && <p>{PROFILE_WORDS.notSwitchedOn}</p>}
      {state.status === "ready" && state.switchedOn && (
        <div className="card-stack">
          <p>{PROFILE_WORDS.notice}</p>
          <Switch label={PROFILE_WORDS.switchLabel} checked={state.matching.state === "on"} onChange={(on) => void turn(on)} disabled={saving} />
          {/* The switch already says "Off"; only an "on" setting has more to say. */}
          {state.matching.since && <p className="form-hint">{PROFILE_WORDS.onSince(formatDateTime(state.matching.since))}</p>}
          {saveProblem !== undefined && <p role="alert" className="form-error">{saveProblem}</p>}
        </div>
      )}
    </Card>
  );
}
