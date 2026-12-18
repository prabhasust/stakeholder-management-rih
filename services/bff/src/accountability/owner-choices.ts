// F-026 T042 (FR-005, FR-006; data-model.md section 7): the owner choices. They are the owners of the items the user may
// see, open and closed, in owner group order (by name, then id). An owner of only hidden items is never a choice, so the
// list cannot tell the user that such a person owns anything. No count is given for any owner (FR-004).
import type { HubUserRef } from "../register/register-views";
import { ownersInOrder } from "./accountability-order";
import type { AccountabilityItem } from "./accountability-rules";

export function ownerChoicesOf(items: readonly AccountabilityItem[], nameOf: (hubUserId: string) => HubUserRef): HubUserRef[] {
  const ownerIds = items.flatMap((item) => (item.ownerId === null ? [] : [item.ownerId]));
  return ownersInOrder(ownerIds, (id) => nameOf(id).displayName).map(nameOf);
}
