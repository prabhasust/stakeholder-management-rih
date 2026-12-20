// The words above a list that say which role(s) it is kept to (F-015 FR-006; W-05, W-06). It is a polite live region, so a
// change of role is announced. With "All contexts" it says nothing. It names only roles from the choices the backend gave.
import "./role-lens.css";
import { useRoleLens } from "./role-lens-session";
import { summaryOneRole, summaryTwoRoles } from "./role-lens-words";

export function RoleLensSummary() {
  const { choice, options } = useRoleLens();
  let words = "";
  if (options.status === "ready") {
    const nameOf = (roles: readonly { id: string; name: string }[], id: string | null) => roles.find((role) => role.id === id)?.name;
    const internal = nameOf(options.internalRoles, choice.internalRole);
    const external = nameOf(options.externalRoles, choice.externalRole);
    if (internal !== undefined && external !== undefined) words = summaryTwoRoles(internal, external);
    else if (internal !== undefined || external !== undefined) words = summaryOneRole((internal ?? external)!);
  }
  return <p className="role-lens-summary" role="status" aria-live="polite" data-testid="role-lens-summary">{words}</p>;
}
