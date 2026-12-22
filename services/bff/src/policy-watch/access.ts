// F-045 T020 (FR-005, FR-007, FR-008, FR-010, FR-014; data-model.md section 4): who may do what on a watch item.
//   - Seeing an item is F-006's `view` on the item, as the signed-in user: the store hides what the user may not open, and a hidden
//     item answers exactly as a missing one (404, FS-ACC-04).
//   - Changing anything (accept, reject, link, unlink, record a receipt) needs the Q4 right: the role `se_lead` (the S&E Lead) or
//     `data_steward`, with F-006's `edit` on the item. A user who may open the item but lacks the right is refused with 403, and
//     F-006 logs the refusal (a log that cannot be written gives 503 `log_unavailable`, never a silent refusal).
//   - Seeing a receipt id is the same Q4 right (DEC-F045-08).
import { refusal, type RoleId } from "../../../../packages/access-model";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { refuse } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { decideOnStored, problem } from "../api/register-write-doors";
import type { RegisterReader } from "../register/register-reads";

/** The two roles that act on a watch item (Q4). */
export const Q4_ROLES: readonly RoleId[] = ["se_lead", "data_steward"];

export const holdsQ4Role = (roles: readonly RoleId[]): boolean => roles.some((role) => Q4_ROLES.includes(role));

/**
 * The watch item as the user may act on it: found and visible (404 otherwise), the Q4 role held, and F-006 `edit` allowed.
 * The order is the contract's: sight (404), then the role right (403, logged), then F-006's own decision (403, logged).
 */
export async function decideWatchChange(
  reader: RegisterReader, operation: string, id: string, fields: string[],
): Promise<{ row: StoredRecord } | { refusal: RegisterDoorOutcome }> {
  const user = await reader.user();
  // Sight and F-006's `edit` first: a user who cannot open the item learns nothing from a role message.
  const decided = await decideOnStored(reader, operation, "edit", "watch-item", id, fields);
  if ("refusal" in decided) return decided;
  if (holdsQ4Role(user.roles)) return decided;
  const logged = await refuse(reader.request, operation, "edit", storeTableOf("watch-item"), refusal("no_role"), id);
  return { refusal: problem(logged.error.category === "log_unavailable" ? "log_unavailable" : "not_allowed") };
}
