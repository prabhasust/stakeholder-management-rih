// The knowledge client of a session screen (F-033 NFR-INT-06), built from what the app gave at sign-in (the migration screens' provider).
import { useContext, useMemo } from "react";
import { MigrationSignInContext } from "../migration/migration-session-provider";
import { createKnowledgeClient, type KnowledgeClient } from "./knowledge-client";

/** A session screen shown outside a signed-in session is a programming error. */
export function useKnowledgeClient(): KnowledgeClient {
  const signIn = useContext(MigrationSignInContext);
  if (signIn === undefined) throw new Error("A knowledge session screen needs a signed-in session.");
  return useMemo(() => createKnowledgeClient(signIn), [signIn]);
}
