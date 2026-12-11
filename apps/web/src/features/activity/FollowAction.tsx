// F-035 T049 (FR-012, FR-014, FR-025, NFR-UX-10; contracts/activity-screens-ui.md UI-03 item 6, UI-07 M-06): the Follow control.
// It shows "Follow", or "Following" with `aria-pressed`. A click asks the backend and changes the words only after the backend
// says it is saved. If the save fails the control returns to its earlier state and says why (M-06), so a follow is never shown as
// saved when it was not. On a record header the control asks for its state first (`getRecordSocial`) and shows nothing when
// Follow is not offered; on a feed item the state comes with the item (`follow`) and no further read is made.
import { useEffect, useRef, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { problemMessage } from "../../shared/records/problem-messages";
import { RecordsProblem, type ProblemKind } from "../../shared/records/records-client";
import type { FollowKind } from "./activity-client";
import { useActivityClient } from "./activity-session";

interface FollowActionProps {
  kind: FollowKind;
  id: string;
  /** The state a feed item already carries. Without it the control reads the record's own state. */
  known?: { offered: boolean; following: boolean };
}

export function FollowAction({ kind, id, known }: FollowActionProps) {
  const client = useActivityClient();
  const [state, setState] = useState<{ offered: boolean; following: boolean } | undefined>(known);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ProblemKind | undefined>();
  const alive = useRef(true);
  // Set again on each run: React's development double run of an effect would otherwise leave it false for good.
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  useEffect(() => {
    if (known !== undefined) return;
    let current = true;
    client.getRecordSocial(kind, id).then(
      (social) => { if (current) setState(social.follow ?? { offered: false, following: false }); },
      // A header that cannot say whether Follow is offered shows no control: the page itself already says what went wrong.
      () => { if (current) setState({ offered: false, following: false }); },
    );
    return () => { current = false; };
  }, [client, kind, id, known]);

  if (state === undefined || !state.offered) return null;

  async function toggle() {
    if (state === undefined) return;
    setBusy(true);
    setProblem(undefined);
    try {
      const reply = state.following ? await client.stopFollowing(kind, id) : await client.followRecord(kind, id);
      if (alive.current) setState({ offered: true, following: reply.following });
    } catch (failure) {
      // The earlier state stays; only the message is new.
      if (alive.current) setProblem(failure instanceof RecordsProblem ? failure.kind : "unavailable");
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  return (
    <>
      <SecondaryButton label={state.following ? "Following" : "Follow"} pressed={state.following} disabled={busy} onClick={() => { void toggle(); }} />
      {problem !== undefined && <span role="alert" data-testid="follow-problem">{problemMessage(problem, "save").lines.join(" ")}</span>}
    </>
  );
}
