// The text of the refused page (F-010 FR-030, G2 note 2, data-model.md section 4).
// It depends only on the roles a page needs, never on the rest of the address, so it is the same for an
// address that holds a record identifier and one that does not (threat T-02).
import { HUB_ROLE_LABELS, type HubRoleId } from "../../../../../packages/navigation-catalogue";

const START = "You can't open this page with your current access.";
const END = "Ask your hub administrator.";

/** "X", "X or Y", "X, Y or Z". */
function listWithOr(labels: string[]): string {
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} or ${labels[labels.length - 1]}`;
}

export function refusedMessage(rolesNeeded: readonly HubRoleId[]): string {
  const labels = rolesNeeded.map((role) => HUB_ROLE_LABELS[role]);
  const need = labels.length === 1 ? `It needs the role ${labels[0]}.` : `It needs one of these roles: ${listWithOr(labels)}.`;
  return `${START} ${need} ${END}`;
}
