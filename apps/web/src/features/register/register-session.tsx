// The register client of the signed-in session (F-014 NFR-INT-06). The app makes one register client over the same
// sign-in client as F-013's records client and provides it here, so every register screen calls the backend-for-
// frontend with the user's token and no screen builds its own client.
import { createContext, useContext, type ReactNode } from "react";
import type { RegisterClient } from "./register-client";

const RegisterClientContext = createContext<RegisterClient | undefined>(undefined);

export function RegisterSessionProvider({ client, children }: { client: RegisterClient; children: ReactNode }) {
  return <RegisterClientContext.Provider value={client}>{children}</RegisterClientContext.Provider>;
}

/** The session's register client. A register screen shown outside a signed-in session is a programming error. */
export function useRegisterClient(): RegisterClient {
  const client = useContext(RegisterClientContext);
  if (client === undefined) throw new Error("A register screen needs a signed-in session.");
  return client;
}
