// The Interactions page (F-016 UI-05; FR-035, DEC-F016-12). The spec asks for no list of interactions, so this page holds
// only the links to the restore lists the user's rights allow. It reads that from the user's own access (GET
// /api/v1/me/access) and the shared rights table, and asks for no restore list to find out: a refused list would be
// written to the access log. A user who may restore neither kind sees the shell's "not ready yet" page (UI-05).
// This only chooses links. Each list's door decides again, with the user's scopes.
import { useEffect, useState } from "react";
import { ROLE_RIGHTS, type GrantCondition } from "../../../../../packages/access-model/role-rights";
import { InAppLink } from "../../shared/components/InAppLink";
import { LoadingState } from "../../shared/components/LoadingState";
import { useRecordsSession } from "../../shared/records/records-context";
import { NotReadyYetPage } from "../shell/components/pages/NotReadyYetPage";
import type { Removal } from "./interaction-client";
import { REMOVAL_WORDS } from "./interaction-messages";
import "../../shared/theme-components/theme-components.css";
import "./interactions.css";

const KINDS: readonly Removal[] = ["soft-deleted", "archived"];
/** The condition of the delete grant that gives each kind's right. */
const RIGHT_OF: Record<Removal, GrantCondition> = { "soft-deleted": "soft-delete", archived: "archive" };

/** The kinds any of these roles may restore. A role the table does not know gives nothing. */
function restorableBy(roles: readonly string[]): Removal[] {
  const rights: Partial<typeof ROLE_RIGHTS> = ROLE_RIGHTS;
  return KINDS.filter((kind) => roles.some((role) =>
    rights[role as keyof typeof ROLE_RIGHTS]?.delete.some((grant) => grant.kindClass === "business" && grant.condition === RIGHT_OF[kind])));
}

/** The address of one kind's restore list. */
export const removedListPath = (removal: Removal) => `/interactions/removed?removal=${removal}`;

export function InteractionsHomePage() {
  const { client } = useRecordsSession();
  const [allowed, setAllowed] = useState<readonly Removal[] | undefined>(undefined);

  useEffect(() => {
    let current = true;
    // Access that cannot be read gives no link, as for a user without the right.
    client.getMyAccess().then(
      (access) => { if (current) setAllowed(restorableBy(access.roles ?? [])); },
      () => { if (current) setAllowed([]); },
    );
    return () => { current = false; };
  }, [client]);

  if (allowed === undefined) return <LoadingState />;
  if (allowed.length === 0) return <NotReadyYetPage />;
  return (
    <ul data-testid="interactions-page" className="theme-card interaction-list">
      {allowed.map((kind) => <li key={kind}><InAppLink path={removedListPath(kind)}>{REMOVAL_WORDS.listTitleOf[kind]}</InAppLink></li>)}
    </ul>
  );
}
