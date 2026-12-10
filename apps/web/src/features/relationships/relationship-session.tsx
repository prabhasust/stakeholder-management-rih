// The relationship client of a relationship screen (F-025 NFR-INT-06), built from what the app gave at sign-in
// (`relationship-session-provider.tsx`). Only the on-demand screens import this, so the client loads with them.
import { useContext, useMemo } from "react";
import { createRelationshipClient, type RelationshipClient } from "./relationship-client";
import { RelationshipSignInContext } from "./relationship-session-provider";

/** A relationship screen shown outside a signed-in session is a programming error. */
export function useRelationshipClient(): RelationshipClient {
  const signIn = useContext(RelationshipSignInContext);
  if (signIn === undefined) throw new Error("A relationship screen needs a signed-in session.");
  return useMemo(() => createRelationshipClient(signIn), [signIn]);
}
