// The client of a Policy watch screen (F-045 NFR-INT-06), built from what the app gave at sign-in.
import { useContext, useMemo } from "react";
import { createIssuesClient } from "../issues/issues-client";
import { useRegisterClient } from "../register/register-session";
import { createPolicyWatchClient, type PolicyWatchClient } from "./policy-watch-client";
// The same sign-in every feature client gets (NFR-INT-06): the app already provides it, so the watch adds no provider to the first load.
import { RiskSignInContext } from "../risks/risk-session-provider";
import type { WatchLookups } from "./watch-lookups";

/** A watch screen shown outside a signed-in session is a programming error. */
export function usePolicyWatchClient(): PolicyWatchClient {
  const signIn = useContext(RiskSignInContext);
  if (signIn === undefined) throw new Error("A policy watch screen needs a signed-in session.");
  return useMemo(() => createPolicyWatchClient(signIn), [signIn]);
}

/**
 * What the accept and link dialogs look up, over the hub's own register and issue doors, so the lists hold only records the signed-in user
 * may open (the backend decides again when the link is made).
 */
export function usePolicyWatchLookups(): WatchLookups {
  const signIn = useContext(RiskSignInContext);
  const register = useRegisterClient();
  if (signIn === undefined) throw new Error("A policy watch screen needs a signed-in session.");
  return useMemo(() => {
    const issues = createIssuesClient(signIn);
    return {
      roles: async () => (await register.listReferenceValues("role", {})).values.flatMap((value) => (value.side === undefined ? [] : [{ id: value.id, name: value.name, active: value.active, side: value.side }])),
      findPeople: async (keyword) => (await register.searchStakeholders({ keyword, kind: "person" })).cards.map((card) => ({ id: card.id, name: card.displayName, personType: card.personType })),
      findIssues: async (keyword) => (await issues.searchIssues(keyword)).items.map((issue) => ({ id: issue.id, name: issue.title })),
    } satisfies WatchLookups;
  }, [signIn, register]);
}
