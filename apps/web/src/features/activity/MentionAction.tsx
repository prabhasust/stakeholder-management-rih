// F-035 T061 (FR-015, FR-016, FR-017, FR-025; contracts/activity-screens-ui.md UI-03 item 6, UI-05, UI-06, UI-07 M-09 to M-12): the
// "Mention a colleague" action, on a record's header and on each feed item. It opens a dialog with the colleague picker; "Send" makes
// one request with the chosen colleagues' ids and nothing else (no text can be written, FR-015). The answer is shown as it came:
// "Sent to <names>." and one line "The mention can't be sent to <name>." for each colleague not reached, with no reason (FR-016).
// Nothing is sent by Teams, mail or any other channel (FR-017): the colleague finds the mention in their own feed. If the request
// fails the dialog stays as it was, with the words of F-013 for the failure, so a mention is never shown as sent when it was not.
import { lazy, Suspense, useEffect, useState } from "react";
import { SecondaryButton } from "../../shared/components/SecondaryButton";
import { useActivityClient } from "./activity-session";

// The dialog (MentionDialog.tsx) loads when the button is first pressed, so the first load of the app stays inside F-010's budget.
const MentionDialog = lazy(() => import("./MentionDialog"));

interface MentionActionProps {
  /** The path word of the record's kind (`people`, `organisations`, `issues`, `commitments`). */
  kind: string;
  id: string;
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
      {open && <Suspense fallback={null}><MentionDialog kind={kind} id={id} onClose={() => setOpen(false)} /></Suspense>}
    </>
  );
}
