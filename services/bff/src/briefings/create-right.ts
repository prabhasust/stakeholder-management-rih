// F-030 (FR-033; data-model section 7): whether the user's role holds a create grant. It is the right that offers AI lines, lets a
// person act on them and mark a pack Reviewed. An Executive or Approver holds none, so they are refused (Story 5, scenario 7).
// It asks F-006's `decideAction` about an interaction, the business record a briefing is made from, so there is one rule.
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";

/** The first record the user may not export, as the access model decides it (FR-033), or undefined when every one may be. */
export function firstUnexportable(user: UserAccess, sources: ReadonlyArray<{ table: Parameters<typeof factsOf>[0]; scope: string | undefined; sensitivity: string | undefined }>): { receipt: "role" | "action" | "scope" | "sensitivity" | "field" } | undefined {
  for (const source of sources) {
    const decision = decideAction(user, "export", factsOf(source.table, { scope: source.scope, sensitivity: source.sensitivity }));
    if (!decision.allowed) return { receipt: decision.receipt };
  }
  return undefined;
}

/** `scope` is the scope of the record the person is working with; with none, the first scope the user holds is asked. */
export function holdsCreateGrant(user: UserAccess, scope?: string): boolean {
  return decideAction(user, "create", factsOf("interaction", { scope: scope ?? user.scopes[0], sensitivity: "general", responsiblePerson: user.hubUserId })).allowed;
}
