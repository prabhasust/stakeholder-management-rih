// The accountability screens, loaded when someone opens the view (F-026 T036, T043). The client is built here from the
// sign-in the app gave, so it loads with the screens and not in the app's first load. The filter bar's role choices and
// stakeholder search are F-014's doors, through the register client the app already holds (UI contract UI-01).
import { useContext, useEffect, useMemo, useState } from "react";
import { useRegisterClient } from "../register/register-session";
import { createAccountabilityClient } from "./accountability-client";
import { AccountabilitySignInContext } from "./accountability-session-provider";
import type { FoundStakeholder } from "./AccountabilityFilterBar";
import { AccountabilityPage, type FilterSources } from "./AccountabilityPage";

/** Every role, retired ones said so, as the commitment filter bar offers them (F-021). */
function useRoleChoices(): FilterSources["roles"] {
  const register = useRegisterClient();
  const [roles, setRoles] = useState<FilterSources["roles"]>([]);
  useEffect(() => {
    let current = true;
    register.listReferenceValues("role", { pageSize: 100, includeRetired: true })
      .then((page) => { if (current) setRoles(page.values.map((value) => ({ value: value.id, label: value.active ? value.name : `${value.name} (no longer in use)` }))); })
      // Without the roles the role picker is empty; the view still works.
      .catch(() => undefined);
    return () => { current = false; };
  }, [register]);
  return roles;
}

export default function AccountabilityScreens({ title }: { title: string }) {
  const signIn = useContext(AccountabilitySignInContext);
  // An accountability screen shown outside a signed-in session is a programming error.
  if (signIn === undefined) throw new Error("An accountability screen needs a signed-in session.");
  const client = useMemo(() => createAccountabilityClient(signIn), [signIn]);
  const register = useRegisterClient();
  const roles = useRoleChoices();
  const sources = useMemo<FilterSources>(() => ({
    roles,
    // The search door lists only people and organisations the user may open.
    searchStakeholders: async (keyword) => (await register.searchStakeholders({ keyword })).cards
      .map((card): FoundStakeholder => ({ id: card.id, name: card.displayName, kind: card.kind })),
  }), [register, roles]);
  return <AccountabilityPage client={client} title={title} sources={sources} />;
}
