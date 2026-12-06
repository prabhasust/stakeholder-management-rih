// The Interactions page (F-016 UI-05; FR-035, DEC-F016-12). The spec asks for no list of interactions, so this page holds
// only the links to the restore lists the user's rights allow. To find them it asks for each kind's list: a list the door
// answers is one the user may open, and one it refuses is not linked. A user who may open neither sees the shell's
// "not ready yet" words, as before this feature gave the page anything.
import { useEffect, useState } from "react";
import { InAppLink } from "../../shared/components/InAppLink";
import { LoadingState } from "../../shared/components/LoadingState";
import { SHELL_MESSAGES } from "../../shared/shell/shell-messages";
import type { Removal } from "./interaction-client";
import { REMOVAL_WORDS } from "./interaction-messages";
import { useInteractionClient } from "./interaction-session";

const KINDS: readonly Removal[] = ["soft-deleted", "archived"];

/** The address of one kind's restore list. */
export const removedListPath = (removal: Removal) => `/interactions/removed?removal=${removal}`;

export function InteractionsHomePage() {
  const client = useInteractionClient();
  const [allowed, setAllowed] = useState<readonly Removal[] | undefined>(undefined);

  useEffect(() => {
    let current = true;
    // A refusal, or any failure, means no link: the list's own page asks the door again and says what went wrong.
    Promise.all(KINDS.map((kind) => client.listRemovedInteractions(kind, undefined).then(() => true, () => false))).then((answers) => {
      if (current) setAllowed(KINDS.filter((_, index) => answers[index]));
    });
    return () => { current = false; };
  }, [client]);

  if (allowed === undefined) return <LoadingState />;
  if (allowed.length === 0) return <p data-testid="interactions-page">{SHELL_MESSAGES.notReadyYet.text}</p>;
  return (
    <ul data-testid="interactions-page" style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {allowed.map((kind) => <li key={kind}><InAppLink path={removedListPath(kind)}>{REMOVAL_WORDS.listTitleOf[kind]}</InAppLink></li>)}
    </ul>
  );
}
