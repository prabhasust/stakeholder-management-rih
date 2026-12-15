// "Log an interaction" from a person's timeline opens the new form with `?person=<id>` (F-016 FR-025). The person is read
// as the user and added to the form. A slow or failed read is reported, so they are never left out without a word.
import { useEffect, useState } from "react";
import { useRegisterClient } from "../register/register-session";
import type { PersonRow } from "./PeopleGrid";

export type PreLinkStatus = "none" | "loading" | "added" | "failed";

/**
 * @param isNew true for a new interaction; an edit never reads the address
 * @param add   puts the person on the form
 */
export function usePreLinkedPerson(isNew: boolean, add: (row: PersonRow) => void) {
  const register = useRegisterClient();
  const [personId] = useState(() => (isNew ? new URLSearchParams(window.location.search).get("person") : null));
  const [status, setStatus] = useState<PreLinkStatus>(personId === null ? "none" : "loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (personId === null) return;
    let current = true;
    setStatus("loading");
    register.getPersonRecord(personId).then(
      (record) => {
        if (!current) return;
        add({ key: crypto.randomUUID(), personId: record.id, displayName: record.displayName ?? "", personType: record.details.personType, roleId: "" });
        setStatus("added");
      },
      () => { if (current) setStatus("failed"); },
    );
    return () => { current = false; };
    // `add` only sets the form's values; it is no reason to read again.
  }, [personId, register, attempt]);

  return { status, tryAgain: () => setAttempt((count) => count + 1) };
}
