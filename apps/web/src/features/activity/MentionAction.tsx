// F-035 T061 (FR-015, FR-016, FR-017, FR-025; contracts/activity-screens-ui.md UI-03 item 6, UI-05, UI-06, UI-07 M-09 to M-12): the
// "Mention a colleague" action, on a record's header and on each feed item. It opens a dialog with the colleague picker; "Send" makes
// one request with the chosen colleagues' ids and nothing else (no text can be written, FR-015). The answer is shown as it came:
// "Sent to <names>." and one line "The mention can't be sent to <name>." for each colleague not reached, with no reason (FR-016).
// Nothing is sent by Teams, mail or any other channel (FR-017): the colleague finds the mention in their own feed. If the request
// fails the dialog stays as it was, with the words of F-013 for the failure, so a mention is never shown as sent when it was not.
import { useCallback, useEffect, useId, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { ColleaguePicker, type Colleague } from "../../shared/feed/ColleaguePicker";
import { RecordsProblem } from "../../shared/records/records-client";
import { ModalCard } from "../../shared/theme-components/ModalCard";
import type { MentionResult } from "./activity-client";
import { ACTIVITY_WORDS, activityMessage, notSentWords, sentWords } from "./activity-messages";
import { useActivityClient } from "./activity-session";
import "../../shared/components/primitives.css";
import "./activity.css";

interface MentionActionProps {
  /** The path word of the record's kind (`people`, `organisations`, `issues`, `commitments`). */
  kind: string;
  id: string;
}

const PICKER_WORDS = {
  label: "Search for a colleague by name",
  tooMany: ACTIVITY_WORDS.M09,
  noMatch: ACTIVITY_WORDS.M11,
  searchFailed: "Colleagues could not be searched. Try again.",
};

function MentionDialog({ kind, id, onClose }: MentionActionProps & { onClose: () => void }) {
  const client = useActivityClient();
  const headingId = useId();
  const [chosen, setChosen] = useState<readonly Colleague[]>([]);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<readonly string[] | undefined>();
  const [result, setResult] = useState<MentionResult | undefined>();
  // One function for the life of the dialog, so the picker does not search again when the dialog re-draws.
  const search = useCallback(async (text: string) => (await client.listColleagues(text)).colleagues, [client]);

  async function send() {
    if (sending || chosen.length === 0) return;
    setSending(true);
    setProblem(undefined);
    try {
      setResult(await client.sendMention(kind, id, chosen.map((one) => one.id)));
    } catch (failure) {
      // The dialog stays as it was, so the person can try again.
      setProblem(activityMessage(failure instanceof RecordsProblem ? { kind: failure.kind, field: failure.field } : { kind: "unavailable" }).lines);
    } finally {
      setSending(false);
    }
  }

  return (
    <ModalCard labelledBy={headingId} testId="mention-dialog" onClose={onClose}>
      <p id={headingId} className="register-panel-title">Mention a colleague</p>
      {result === undefined ? (
        <>
          <ColleaguePicker search={search} chosen={chosen} onChange={setChosen} words={PICKER_WORDS} />
          {problem && <div role="alert" data-testid="mention-problem">{problem.map((line) => <p key={line}>{line}</p>)}</div>}
          <div className="register-buttons">
            <button type="button" className="button-primary" onClick={() => { void send(); }} disabled={sending || chosen.length === 0}>{sending ? "Sending" : "Send"}</button>
            <SecondaryButton label="Cancel" onClick={onClose} disabled={sending} />
          </div>
        </>
      ) : (
        <>
          <div role="status" data-testid="mention-result">
            {result.sent.length > 0 && <p>{sentWords(result.sent.map((one) => one.displayName).join(", "))}</p>}
            {result.notSent.map((one) => <p key={one.id}>{notSentWords(one.displayName)}</p>)}
          </div>
          <div className="register-buttons"><SecondaryButton label="Close" onClick={onClose} /></div>
        </>
      )}
    </ModalCard>
  );
}

/** The "Mention a colleague" button, and its dialog once pressed. The button stays behind the dialog, so focus can return to it. */
export function MentionAction({ kind, id, offered: alreadyKnown }: MentionActionProps & { offered?: boolean }) {
  const client = useActivityClient();
  const [open, setOpen] = useState(false);
  const [offered, setOffered] = useState<boolean | undefined>(alreadyKnown);
  // A record's header asks whether the caller may mention (the backend decides, FR-008). A feed item already is one the caller reads,
  // so it is offered without a request for each card; if the caller may not, the backend refuses the send and the dialog says so.
  useEffect(() => {
    if (alreadyKnown !== undefined) return;
    let current = true;
    client.getRecordSocial(kind, id).then(
      (social) => { if (current) setOffered(social.mayMention); },
      () => { if (current) setOffered(false); },
    );
    return () => { current = false; };
  }, [client, kind, id, alreadyKnown]);
  if (offered !== true) return null;
  return (
    <>
      <SecondaryButton label="Mention a colleague" onClick={() => setOpen(true)} />
      {open && <MentionDialog kind={kind} id={id} onClose={() => setOpen(false)} />}
    </>
  );
}
