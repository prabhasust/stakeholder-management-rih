// The document client of a document screen (F-024 NFR-INT-06), built from what the app gave at sign-in
// (`document-session-provider.tsx`). Only the on-demand document screens import this, so the client loads with them.
import { useContext, useMemo } from "react";
import { createDocumentClient, type DocumentClient } from "./document-client";
import { DocumentSignInContext } from "./document-session-provider";

/** A document screen shown outside a signed-in session is a programming error. */
export function useDocumentClient(): DocumentClient {
  const signIn = useContext(DocumentSignInContext);
  if (signIn === undefined) throw new Error("A document screen needs a signed-in session.");
  return useMemo(() => createDocumentClient(signIn), [signIn]);
}
