// Whether the user may create business records: the same question the header's quick create asks. A list page shows its
// "New ..." button by this (design-system §9). The phone's More panel shows "Log an interaction" by it (F-018).
import { useEffect, useState } from "react";
import { useOptionalRecordsSession } from "./records-context";

export function useMayCreate(): boolean {
  // With no records session (the shell drawn on its own) the answer stays no.
  const client = useOptionalRecordsSession()?.client;
  const [mayCreate, setMayCreate] = useState(false);
  useEffect(() => {
    if (client === undefined) return;
    let current = true;
    // If the question cannot be answered the button stays hidden; the create door decides again in any case.
    client.getMyAccess().then(
      (access) => { if (current) setMayCreate(access.actions.business?.includes("create") === true); },
      () => {},
    );
    return () => { current = false; };
  }, [client]);
  return mayCreate;
}
