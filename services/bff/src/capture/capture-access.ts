// Who may use capture, and the scope and level a user's capture records take (FR-040 to FR-042; data-model §8;
// CR-F018-02 parts B and C). No role is named here: the right comes from the access model's role rights, so a change
// to those rights changes capture with them.
import { decideAction, type Scope, type Sensitivity, type TeamScope, type UserAccess } from "../../../../packages/access-model";

export interface CaptureAccess {
  scope: Scope;
  sensitivity: Sensitivity;
}

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];

/** The team scopes the user can work in: those they hold and are cleared in. */
function teamScopesOf(user: UserAccess): TeamScope[] {
  return user.scopes.filter((scope) => user.clearance[scope] !== undefined);
}

/**
 * The scope and level of a new capture item, read point, rate record or waiting attachment: the user's one team
 * scope, or the combined scope when they hold both, at the highest level they are cleared for in every one of them.
 * (An opt-in row is the exception: it is hub-wide and general.)
 */
export function captureAccessOf(user: UserAccess): CaptureAccess {
  const teamScopes = teamScopesOf(user);
  if (teamScopes.length === 0) throw new Error("A user with no team scope has no capture access (FR-040).");
  const lowest = Math.min(...teamScopes.map((scope) => LEVELS.indexOf(user.clearance[scope] as Sensitivity)));
  const scope = teamScopes.length === 1 ? teamScopes[0] : "network-and-retail-facing";
  return { scope, sensitivity: LEVELS[lowest] };
}

/** The levels a confirm may choose from: every level up to the highest the user is cleared for in any team scope. */
export function sensitivityChoicesOf(user: UserAccess): Sensitivity[] {
  const highest = Math.max(-1, ...teamScopesOf(user).map((scope) => LEVELS.indexOf(user.clearance[scope] as Sensitivity)));
  return LEVELS.slice(0, highest + 1);
}

/** Capture is for a user who has a team scope and may create an interaction there, because confirming does that. */
export function mayUseCapture(user: UserAccess): boolean {
  if (teamScopesOf(user).length === 0) return false;
  return decideAction(user, "create", {
    table: "srih_interaction", kindClass: "business", ...captureAccessOf(user),
    responsiblePerson: user.hubUserId, hasParent: false, isLink: false,
  }).allowed;
}

/** A typed note is opinion text, so adding one also needs the column profile (FR-042). */
export function mayAddNotes(user: UserAccess): boolean {
  return mayUseCapture(user) && user.holdsColumnProfile;
}
