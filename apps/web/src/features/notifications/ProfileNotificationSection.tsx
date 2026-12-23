// The "Notifications" card of the profile page (F-032 FR-015, FR-017; contracts/notification-screens-ui.md section 2). One row for each
// kind of notification with a Teams switch and where the value comes from, in words. Risk escalation is shown on and cannot be changed,
// with the reason beside it. There is no email choice and no daily summary choice. One Save sends the kinds that were changed.
import { useEffect, useMemo, useState } from "react";
import { ErrorState } from "../../shared/components/ErrorState";
import { PrimaryButton } from "../../shared/components/PrimaryButton";
import { Skeleton } from "../../shared/components/Skeleton";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { Card } from "../../shared/theme-components/Card";
import { Switch } from "../../shared/theme-components/Switch";
import { createNotificationsClient, type ChannelChoice, type NotificationKind } from "./notifications-client";
import { KIND_LABELS, PROFILE_NOTIFICATION_WORDS as WORDS } from "./notifications-messages";
import "./notifications.css";

type State = { status: "loading" } | { status: "failed" } | { status: "ready"; saved: ChannelChoice[]; edited: Map<NotificationKind, boolean>; message?: string };

const SOURCE_WORDS = { own: WORDS.own, default: WORDS.default, fixed: WORDS.fixed } as const;

export default function ProfileNotificationSection({ signIn }: { signIn: BackendDoorOptions }) {
  const client = useMemo(() => createNotificationsClient(signIn), [signIn]);
  const [state, setState] = useState<State>({ status: "loading" });
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    client.getChoices().then(
      (reply) => { if (current) setState({ status: "ready", saved: reply.choices, edited: new Map() }); },
      () => { if (current) setState({ status: "failed" }); },
    );
    return () => { current = false; };
  }, [client, attempt]);

  async function save() {
    if (state.status !== "ready" || state.edited.size === 0) return;
    const { saved, edited } = state;
    setSaving(true);
    try {
      const reply = await client.saveChoices([...edited].map(([kind, teams]) => ({ kind, teams })));
      setState({ status: "ready", saved: reply.choices, edited: new Map(), message: WORDS.saved });
    } catch {
      setState({ status: "ready", saved, edited, message: WORDS.saveFailed });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title={WORDS.cardTitle} icon="inbox">
      {state.status === "loading" && <Skeleton shape="card" rows={4} />}
      {state.status === "failed" && <ErrorState message={WORDS.loadFailed} onTryAgain={() => setAttempt((count) => count + 1)} />}
      {state.status === "ready" && (
        <div className="card-stack">
          <ul className="notification-choices">
            {state.saved.map((choice) => {
              const fixed = choice.source === "fixed";
              const shown = state.edited.get(choice.kind) ?? choice.teams;
              return (
                <li key={choice.kind} data-testid={`choice-${choice.kind}`}>
                  <Switch
                    label={WORDS.teamsLabel(KIND_LABELS[choice.kind])}
                    checked={shown}
                    disabled={fixed || saving}
                    onChange={(teams) => setState({ ...state, message: undefined, edited: new Map(state.edited).set(choice.kind, teams) })}
                  />
                  <span className="form-hint">{state.edited.has(choice.kind) ? "" : SOURCE_WORDS[choice.source]}</span>
                  {fixed && <p className="form-hint">{WORDS.riskFixed}</p>}
                </li>
              );
            })}
          </ul>
          <PrimaryButton label={saving ? WORDS.saving : WORDS.save} onClick={() => void save()} disabled={saving || state.edited.size === 0} />
          {state.message !== undefined && <p role="status" className="form-hint">{state.message}</p>}
        </div>
      )}
    </Card>
  );
}
