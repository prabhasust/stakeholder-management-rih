// Whether the user may create business records: the same question the header's quick create asks. A list page shows its
// "New ..." button by this (design-system §9).
import { useEffect, useState } from "react";
import { useRecordsSession } from "./records-context";

export function useMayCreate(): boolean {
  const { client } = useRecordsSession();
  const [mayCreate, setMayCreate] = useState(false);
  useEffect(() => {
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
