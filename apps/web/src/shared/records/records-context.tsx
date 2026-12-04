// What every record building block needs from the signed-in session (F-013 FR-008, FR-015, R-15): the one records
// client (backend-for-frontend only) and the signed-in user's id, which keys the list view state so one user never
// sees another user's view. Provided once by the signed-in session; a block outside a session cannot call anything.
import { createContext, useContext, type ReactNode } from "react";
import type { RecordsClient } from "./records-client";

export interface RecordsSession {
  client: RecordsClient;
  /** The signed-in user's object id. Used only as the key of the kept list views, never shown. */
  userId: string;
}

const RecordsSessionContext = createContext<RecordsSession | undefined>(undefined);

export function RecordsSessionProvider({ session, children }: { session: RecordsSession; children: ReactNode }) {
  return <RecordsSessionContext.Provider value={session}>{children}</RecordsSessionContext.Provider>;
}

/** The session's records client and user id, or undefined outside a signed-in session (the header in a unit test). */
export function useOptionalRecordsSession(): RecordsSession | undefined {
  return useContext(RecordsSessionContext);
}

/** The session's records client and user id. A block used outside a signed-in session is a programming error. */
export function useRecordsSession(): RecordsSession {
  const session = useContext(RecordsSessionContext);
  if (session === undefined) throw new Error("A record building block needs a signed-in session.");
  return session;
}
