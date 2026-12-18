// The library client of a library screen (F-022 NFR-INT-06), built from what the app gave at sign-in (the issue screens' provider, so no
// screen signs in for itself). Only the on-demand library screens import this, so the client loads with them.
import { useContext, useMemo } from "react";
import { IssueSignInContext } from "../issues/issues-session-provider";
import { createLibraryClient, type LibraryClient } from "./library-client";

/** A library screen shown outside a signed-in session is a programming error. */
export function useLibraryClient(): LibraryClient {
  const signIn = useContext(IssueSignInContext);
  if (signIn === undefined) throw new Error("A library screen needs a signed-in session.");
  return useMemo(() => createLibraryClient(signIn), [signIn]);
}
