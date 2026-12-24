// The "Weekly digest" card of the profile page (F-031 T091; FR-021, Story 8 scenarios 1, 2 and 6; UI-09): how the user is told the digest is
// ready (Teams or email), on which day, and a link to the digest. A user who never chose is told which default applies. A save is last
// write wins, so the card sends no version. A user without a business role gets no card: the door refuses and the card shows nothing.
import { useEffect, useRef, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { InAppLink } from "../../shared/components/InAppLink";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { Skeleton } from "../../shared/components/Skeleton";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem } from "../../shared/records/records-client";
import { Card } from "../../shared/theme-components/Card";
import { SelectField } from "../../shared/theme-components/form-fields";
import type { DigestChoiceView, DigestClient } from "./digest-client";
import { CHANNEL_WORDS, CHOICE_WORDS, WEEKDAY_WORDS } from "./digest-words";

type State =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "hidden" }
  | { status: "ready"; view: DigestChoiceView };

const CHANNELS = Object.entries(CHANNEL_WORDS).map(([value, label]) => ({ value, label }));
const DAYS = Object.entries(WEEKDAY_WORDS).map(([value, label]) => ({ value, label }));

export function DigestChoiceCard({ client }: { client: DigestClient }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [channel, setChannel] = useState("teams");
  const [day, setDay] = useState("monday");
  const [saved, setSaved] = useState<string | undefined>(undefined);
  const [problem, setProblem] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // The key of one user action: a retry of the same save reuses it, a new save makes a new one.
  const key = useRef<string | undefined>(undefined);

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    client.getChoice().then(
      (view) => { if (!current) return; setChannel(view.channel); setDay(view.day); setState({ status: "ready", view }); },
      (error: unknown) => { if (current) setState({ status: error instanceof RecordsProblem && error.kind === "not_allowed" ? "hidden" : "failed" }); },
    );
    return () => { current = false; };
  }, [client, attempt]);

  async function save() {
    key.current ??= crypto.randomUUID();
    setSaving(true);
    setProblem(undefined);
    try {
      const view = await client.saveChoice({ channel: channel as DigestChoiceView["channel"], day: day as DigestChoiceView["day"] }, key.current);
      key.current = undefined;
      setState({ status: "ready", view });
      setSaved(`Saved. Your next notice will come on ${WEEKDAY_WORDS[view.day]}.`);
    } catch (error) {
      if (!(error instanceof RecordsProblem)) throw error;
      setSaved(undefined);
      setProblem(problemMessage(error.kind, "save").lines.join(" "));
    } finally {
      setSaving(false);
    }
  }

  if (state.status === "hidden") return null;
  // The card is itself a region named by its title.
  return (
    <>
      <Card title={CHOICE_WORDS.cardTitle} icon="briefings">
        {state.status === "loading" && <Skeleton shape="card" rows={2} />}
        {state.status === "failed" && <ErrorState message={CHOICE_WORDS.loadFailed} onTryAgain={() => setAttempt((count) => count + 1)} />}
        {state.status === "ready" && (
          <div className="card-stack">
            <SelectField label={CHOICE_WORDS.channelLabel} value={channel} choices={CHANNELS} onChange={(value) => { key.current = undefined; setChannel(value); setSaved(undefined); }} />
            <SelectField label={CHOICE_WORDS.dayLabel} value={day} choices={DAYS} onChange={(value) => { key.current = undefined; setDay(value); setSaved(undefined); }} />
            <p>{`We tell you at ${state.view.time} Canberra time.`}</p>
            {!state.view.chosen && <p>{`You are using the default: ${CHANNEL_WORDS[state.view.channel]}, ${WEEKDAY_WORDS[state.view.day]}.`}</p>}
            <SecondaryButton label={CHOICE_WORDS.save} onClick={() => void save()} disabled={saving} />
            {saved !== undefined && <p role="status">{saved}</p>}
            {problem !== undefined && <p role="alert" className="form-error">{problem}</p>}
            <p><InAppLink path="/digest">{CHOICE_WORDS.link}</InAppLink></p>
          </div>
        )}
      </Card>
    </>
  );
}
