// The interaction client of the signed-in session (F-016 NFR-INT-06). The app makes one interaction client over the same
// sign-in client as the records and register clients and provides it here, so no interaction screen builds its own.
import { createContext, useContext, type ReactNode } from "react";
import type { InteractionClient } from "./interaction-client";

const InteractionSessionContext = createContext<InteractionClient | undefined>(undefined);

export function InteractionSessionProvider({ client, children }: { client: InteractionClient; children: ReactNode }) {
  return <InteractionSessionContext.Provider value={client}>{children}</InteractionSessionContext.Provider>;
}

/** The session's interaction client. An interaction screen shown outside a signed-in session is a programming error. */
export function useInteractionClient(): InteractionClient {
  const client = useContext(InteractionSessionContext);
  if (client === undefined) throw new Error("An interaction screen needs a signed-in session.");
  return client;
}
