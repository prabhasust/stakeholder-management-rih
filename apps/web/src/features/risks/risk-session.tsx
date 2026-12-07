// The risk client of a risk screen (F-023 NFR-INT-06), built from what the app gave at sign-in
// (`risk-session-provider.tsx`). Only the on-demand risk screens import this, so the client loads with them.
import { useContext, useMemo } from "react";
import { createRiskClient, type RiskClient } from "./risk-client";
import { RiskSignInContext } from "./risk-session-provider";

/** A risk screen shown outside a signed-in session is a programming error. */
export function useRiskClient(): RiskClient {
  const signIn = useContext(RiskSignInContext);
  if (signIn === undefined) throw new Error("A risk screen needs a signed-in session.");
  return useMemo(() => createRiskClient(signIn), [signIn]);
}
