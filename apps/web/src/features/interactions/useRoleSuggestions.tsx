// The role suggestions of a draft, as the interaction form uses them (F-015 FR-014, FR-015; contracts/role-lens-ui.md section 5).
// After the form of a DRAFT has loaded it asks `listRoleSuggestions` once. Each suggestion becomes one people row: the role pre-filled
// and marked "AI suggested" when the hub gives one, no role and no mark when it gives none. A row is undecided until the person confirms
// it, picks a role or removes it (PeopleGrid). The hub answers with the suggestions it SHOWS: the person must be one the user may open,
// the AI settings allow them, and so on; this hook decides nothing of that.
// A call that fails (503, 429, no answer) leaves no suggestion row and stops Save until it answers (W-18): a save would be refused anyway.
// What the user has typed is never touched: rows are added to the values the form holds, not replaced.
import { useEffect, useState } from "react";
import { RecordsProblem } from "../../shared/records/records-client";
import { useInteractionClient } from "./interaction-session";
import type { PersonRow } from "./PeopleGrid";

export type SuggestionStatus = { status: "none" } | { status: "loading" } | { status: "failed" } | { status: "ready"; more: boolean };

/** `isDraft` is false for a new interaction and for a confirmed one: nothing is asked then. */
export function useRoleSuggestions(editId: string | undefined, isDraft: boolean, add: (rows: PersonRow[]) => void) {
  const client = useInteractionClient();
  const [state, setState] = useState<SuggestionStatus>({ status: "none" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (editId === undefined || !isDraft) return;
    let current = true;
    setState({ status: "loading" });
    client.listRoleSuggestions(editId).then(
      (list) => {
        if (!current) return;
        add(list.suggestions.map((suggestion): PersonRow => ({
          key: crypto.randomUUID(),
          personId: suggestion.person.id,
          displayName: suggestion.person.displayName,
          personType: suggestion.person.personType,
          roleId: suggestion.role?.id ?? "",
          ...(suggestion.person.organisationName === null ? {} : { organisationName: suggestion.person.organisationName }),
          suggestionId: suggestion.suggestionId,
          // A row with no role has nothing to confirm: picking a role or removing it decides it, and until then it needs a role.
          undecided: true,
        })));
        setState({ status: "ready", more: list.more });
      },
      (failure) => {
        if (!current) return;
        // Only a problem the client knows is a failed call; anything else is a bug and must not be hidden as "could not load".
        if (!(failure instanceof RecordsProblem)) throw failure;
        setState({ status: "failed" });
      },
    );
    return () => { current = false; };
    // `add` only sets the form's values; it is no reason to read again.
  }, [client, editId, isDraft, attempt]);

  return { state, tryAgain: () => setAttempt((count) => count + 1) };
}
