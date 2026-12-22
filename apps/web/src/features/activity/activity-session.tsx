// The activity client of an activity screen (F-035 NFR-INT-06), built from what the app gave at sign-in
// (`activity-session-provider.tsx`). The Follow and Mention controls import this in the first load, so the client it builds loads
// itself on the first call (`lazy-activity-client.ts`).
import { useContext, useMemo } from "react";
import type { ActivityClient } from "./activity-client";
import { createLazyActivityClient } from "./lazy-activity-client";
import { ActivitySignInContext } from "./activity-session-provider";

/** An activity screen shown outside a signed-in session is a programming error. */
export function useActivityClient(): ActivityClient {
  const signIn = useContext(ActivitySignInContext);
  if (signIn === undefined) throw new Error("An activity screen needs a signed-in session.");
  return useMemo(() => createLazyActivityClient(signIn), [signIn]);
}
