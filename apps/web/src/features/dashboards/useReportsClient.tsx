// F-027 T042 (NFR-INT-06): the dashboard client of a signed-in screen.
import { useContext, useMemo } from "react";
// The app gives one way to get the user's token to the on-demand screens, through the risk screens' context; using it
// again keeps Dashboards out of the app's first load (F-010's budget).
import { RiskSignInContext } from "../risks/risk-session-provider";
import { createReportsClient, type ReportsClient } from "./reports-client";

/** A dashboard shown outside a signed-in session is a programming error. */
export function useReportsClient(): ReportsClient {
  const signIn = useContext(RiskSignInContext);
  if (signIn === undefined) throw new Error("A dashboard needs a signed-in session.");
  return useMemo(() => createReportsClient(signIn), [signIn]);
}
