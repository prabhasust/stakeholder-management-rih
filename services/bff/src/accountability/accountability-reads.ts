// F-026 T025 (FR-001, FR-010, FR-012, F-006 FR-027, NFR-RF-01; data-model.md sections 1 and 8): what the view reads.
// The issue, commitment and risk tables are read as the signed-in user through F-006's read sequence (the store's own row
// security, F-006's check, masking, and the access-log entry for each restricted row, which fails the read closed when it
// cannot be written). Then each row is judged again with F-006's `view` right, so a row the user may not open is never
// kept or counted, whatever the store returned. Archived rows are not read, and a commitment with a removal is left out.
// At most 1,000 rows a table (10 store pages of 100); `complete` is false when a read stopped there, and the screen says so.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import { factsOf } from "../access/record-facts";
import { removalOf } from "../commitments/commitment-page";
import { hubUserNamesOf } from "../register/register-facts";
import { onceEach, type RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import { accountabilityItemOf, type AccountabilityItem, type AccountabilityItemType } from "./accountability-rules";

/** The fields each read asks for (data-model.md section 1); nothing a row does not show or the rules do not need. */
export const ACCOUNTABILITY_READ_FIELDS = {
  issue: ["title", "status", "responsiblePerson", "scope", "sensitivity", "state"],
  commitment: ["title", "dueDate", "status", "responsiblePerson", "removal", "scope", "sensitivity", "state"],
  risk: ["title", "status", "responsiblePerson", "scope", "sensitivity", "state"],
  link: ["person", "artefact", "role"],
};

export const ITEM_TYPES: readonly AccountabilityItemType[] = ["issue", "commitment", "risk"];

/** Items read, and whether every read was whole. */
export interface ItemsRead {
  items: AccountabilityItem[];
  complete: boolean;
}

const mayOpen = (user: UserAccess, type: AccountabilityItemType, row: StoredRecord) => decideAction(user, "view", factsOf(type, row)).allowed;

/** Whether a row is one the view may show: not removed, and one F-006 lets this user view. */
function isShown(user: UserAccess, type: AccountabilityItemType, row: StoredRecord): boolean {
  if (type === "commitment" && removalOf(row) !== null) return false;
  return mayOpen(user, type, row);
}

/**
 * The issues, commitments and risks the user may open, as items on the day `today`. With `onlyIds` the three tables are
 * read by id (a stakeholder's linked items, data-model section 8); without, every row up to the cap.
 */
export async function readVisibleItems(reader: RegisterReader, today: string, onlyIds?: readonly string[]): Promise<ReadResult<ItemsRead>> {
  const user = await reader.user();
  const items: AccountabilityItem[] = [];
  let complete = true;
  for (const type of ITEM_TYPES) {
    const fields = ACCOUNTABILITY_READ_FIELDS[type];
    let rows: StoredRecord[];
    if (onlyIds === undefined) {
      const read = await reader.listAll(type, { fields });
      if (!read.ok) return read;
      rows = read.value.rows;
      complete &&= read.value.complete;
    } else {
      if (onlyIds.length === 0) continue;
      const read = await reader.listIn(type, "id", onlyIds, { fields });
      if (!read.ok) return read;
      rows = read.value;
    }
    for (const row of rows) if (isShown(user, type, row)) items.push(accountabilityItemOf(type, row, today));
  }
  // A store that repeats a row is not believed twice (CF-14).
  return { ok: true, value: { items: onceEach(items), complete } };
}

/** The owner of each item named as F-014 names hub users; an item with no owner has none. */
export async function ownerNamesOf(reader: RegisterReader, items: readonly AccountabilityItem[]): Promise<ReadResult<(hubUserId: string) => HubUserRef>> {
  const ownerIds = [...new Set(items.flatMap((item) => (item.ownerId === null ? [] : [item.ownerId])))];
  return hubUserNamesOf(reader, ownerIds);
}
