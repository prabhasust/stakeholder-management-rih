// The activity client of an activity screen (F-035 NFR-INT-06), built from what the app gave at sign-in
// (`activity-session-provider.tsx`). Only the on-demand screens import this, so the client loads with them.
import { useContext, useMemo } from "react";
import { createActivityClient, type ActivityClient } from "./activity-client";
import { ActivitySignInContext } from "./activity-session-provider";

/** An activity screen shown outside a signed-in session is a programming error. */
export function useActivityClient(): ActivityClient {
  const signIn = useContext(ActivitySignInContext);
  if (signIn === undefined) throw new Error("An activity screen needs a signed-in session.");
  return useMemo(() => createActivityClient(signIn), [signIn]);
}
