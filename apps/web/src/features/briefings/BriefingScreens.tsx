// The Briefings screens, loaded when someone opens one (F-030 T033). The client is built here from the sign-in the app gave, so it loads
// with the screens and not in the app's first load (F-010's budget). The stakeholder-side roles of the filter come from F-014's
// reference-value door through the register client the app already holds.
import { useContext, useEffect, useMemo, useState } from "react";
import { useRegisterClient } from "../register/register-session";
import { createBriefingClient, type SubjectKind } from "./api/briefing-client";
import { BriefingsPage } from "./BriefingsPage";
import { BriefingSignInContext } from "./briefing-session-provider";
import type { RoleChoice } from "./FilterForm";
import { PackPage } from "./PackPage";

const KINDS: readonly SubjectKind[] = ["person", "organisation", "issue", "meeting"];

/** `/briefings/for/<kind>/<id>` as its kind and id; undefined for any other address. */
export function packAddressOf(path: string): { kind: SubjectKind; id: string } | undefined {
  const found = /^\/briefings\/for\/([a-z]+)\/([^/]+)\/?$/.exec(path);
  const kind = KINDS.find((candidate) => candidate === found?.[1]);
  if (found === null || kind === undefined) return undefined;
  try { return { kind, id: decodeURIComponent(found[2]) }; } catch { return undefined; }
}

function useStakeholderRoles(): RoleChoice[] {
  const register = useRegisterClient();
  const [roles, setRoles] = useState<RoleChoice[]>([]);
  useEffect(() => {
    let current = true;
    register.listReferenceValues("role", { pageSize: 100 })
      .then((page) => { if (current) setRoles(page.values.filter((value) => value.active && value.side === "stakeholder").map((value) => ({ id: value.id, name: value.name }))); })
      // Without the roles the filter offers "All roles" only; the briefing still works.
      .catch(() => undefined);
    return () => { current = false; };
  }, [register]);
  return roles;
}

export default function BriefingScreens({ path }: { path: string }) {
  const signIn = useContext(BriefingSignInContext);
  // A briefing screen shown outside a signed-in session is a programming error.
  if (signIn === undefined) throw new Error("A briefing screen needs a signed-in session.");
  const client = useMemo(() => createBriefingClient(signIn), [signIn]);
  const roles = useStakeholderRoles();
  const subject = packAddressOf(path);
  // A key per subject, so choosing another subject starts a clean page and the old pack is dropped from memory.
  return subject === undefined
    ? <BriefingsPage client={client} />
    : <PackPage key={`${subject.kind}:${subject.id}`} client={client} subject={subject} roles={roles} />;
}
