// The timeline client for the signed-in session, so a record page can show a timeline without being handed a client
// (the same idea as F-013's records session). Provided once by the signed-in app; a `Timeline` given its own `client`
// does not need it.
import { createContext, useContext, type ReactNode } from "react";
import type { TimelineClient } from "./timeline-client";

const TimelineClientContext = createContext<TimelineClient | undefined>(undefined);

export function TimelineSessionProvider({ client, children }: { client: TimelineClient; children: ReactNode }) {
  return <TimelineClientContext.Provider value={client}>{children}</TimelineClientContext.Provider>;
}

/** The session's timeline client, or undefined outside a signed-in session. */
export function useSessionTimelineClient(): TimelineClient | undefined {
  return useContext(TimelineClientContext);
}
