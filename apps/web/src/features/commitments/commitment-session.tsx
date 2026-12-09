// The commitment client of a commitment screen (F-021 NFR-INT-06), built from what the app gave at sign-in
// (`commitment-session-provider.tsx`). Only the on-demand commitment screens import this, so the client loads with them.
import { useContext, useMemo } from "react";
import { createCommitmentClient, type CommitmentClient } from "./commitment-client";
import { CommitmentSignInContext } from "./commitment-session-provider";

/** A commitment screen shown outside a signed-in session is a programming error. */
export function useCommitmentClient(): CommitmentClient {
  const signIn = useContext(CommitmentSignInContext);
  if (signIn === undefined) throw new Error("A commitment screen needs a signed-in session.");
  return useMemo(() => createCommitmentClient(signIn), [signIn]);
}
