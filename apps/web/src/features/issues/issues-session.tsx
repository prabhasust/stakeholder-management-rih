// The issues client of an issue screen (F-022 NFR-INT-06), built from what the app gave at sign-in. Only the on-demand
// issue screens import this, so the client loads with them.
import { useContext, useMemo } from "react";
import { createIssuesClient, type IssuesClient } from "./issues-client";
import { IssueSignInContext } from "./issues-session-provider";

/** An issue screen shown outside a signed-in session is a programming error. */
export function useIssuesClient(): IssuesClient {
  const signIn = useContext(IssueSignInContext);
  if (signIn === undefined) throw new Error("An issue screen needs a signed-in session.");
  return useMemo(() => createIssuesClient(signIn), [signIn]);
}
