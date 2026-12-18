// The admin client of the signed-in session (F-034 NFR-INT-06), provided the way the register's client is: the app makes one over
// the same sign-in client, and no admin screen builds its own.
import { createContext, useContext, type ReactNode } from "react";
import type { AdminClient } from "./admin-client";

const AdminSessionContext = createContext<AdminClient | undefined>(undefined);

export function AdminSessionProvider({ client, children }: { client: AdminClient; children: ReactNode }) {
  return <AdminSessionContext.Provider value={client}>{children}</AdminSessionContext.Provider>;
}

/** The session's admin client, or undefined outside a signed-in session (the area then shows no section content). */
export function useOptionalAdminClient(): AdminClient | undefined {
  return useContext(AdminSessionContext);
}

/** The session's admin client. An admin screen shown outside a signed-in session is a programming error. */
export function useAdminClient(): AdminClient {
  const client = useContext(AdminSessionContext);
  if (client === undefined) throw new Error("An admin screen needs a signed-in session.");
  return client;
}
