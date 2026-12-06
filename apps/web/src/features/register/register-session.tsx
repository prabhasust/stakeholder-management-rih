// The register client of the signed-in session (F-014 NFR-INT-06). The app makes one register client over the same
// sign-in client as F-013's records client and provides it here, so every register screen calls the backend-for-
// frontend with the user's token and no screen builds its own client. The signed-in user's id and name come with it,
// for what a screen shows about them (the create form's read-only primary owner, FR-014); the server never takes them
// from the screen.
import { createContext, useContext, type ReactNode } from "react";
import type { RegisterClient } from "./register-client";

/** The signed-in user as the register's screens show them. */
export interface RegisterUser {
  id: string;
  displayName: string;
}

interface RegisterSession {
  client: RegisterClient;
  user: RegisterUser;
}

const RegisterSessionContext = createContext<RegisterSession | undefined>(undefined);

export function RegisterSessionProvider({ client, user, children }: { client: RegisterClient; user: RegisterUser; children: ReactNode }) {
  return <RegisterSessionContext.Provider value={{ client, user }}>{children}</RegisterSessionContext.Provider>;
}

function useRegisterSession(): RegisterSession {
  const session = useContext(RegisterSessionContext);
  if (session === undefined) throw new Error("A register screen needs a signed-in session.");
  return session;
}

/** The session's register client. A register screen shown outside a signed-in session is a programming error. */
export function useRegisterClient(): RegisterClient {
  return useRegisterSession().client;
}

/** The signed-in user. */
export function useRegisterUser(): RegisterUser {
  return useRegisterSession().user;
}
