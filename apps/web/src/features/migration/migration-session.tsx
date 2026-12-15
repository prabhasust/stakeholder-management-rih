// The migration client of a Migration review screen (F-033 NFR-INT-06), built from what the app gave at sign-in
// (`migration-session-provider.tsx`). Only the on-demand migration screens import this, so the client loads with them.
import { useContext, useMemo } from "react";
import { createMigrationClient, type MigrationClient } from "./migration-client";
import { MigrationSignInContext } from "./migration-session-provider";

/** A migration screen shown outside a signed-in session is a programming error. */
export function useMigrationClient(): MigrationClient {
  const signIn = useContext(MigrationSignInContext);
  if (signIn === undefined) throw new Error("A migration screen needs a signed-in session.");
  return useMemo(() => createMigrationClient(signIn), [signIn]);
}
