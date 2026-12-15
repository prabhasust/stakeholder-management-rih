// F-026 T031 (FR-004, F-050 FR-035; data-model.md section 6, DEC-F026-04): the order of the list.
// Owner groups by the owner's name (`en-AU`, case and accents ignored), then hub user id; the "No owner" group last.
// Inside a group: overdue by due date, then due soon by due date, then the rest with a due date by due date, then the
// items with no due date by title. Ties are broken by title, then type (issue, commitment, risk), then id, so the order
// is the same on every request.
import { ACCOUNTABILITY_COLUMNS, type AccountabilityColumn, type AccountabilityItem, type AccountabilityItemType } from "./accountability-rules";

const collator = new Intl.Collator("en-AU", { sensitivity: "base" });
const TYPE_ORDER: Record<AccountabilityItemType, number> = { issue: 0, commitment: 1, risk: 2 };

/** Title, then type, then id: the last tie-breakers of every order in the view. */
export function compareTail(first: AccountabilityItem, second: AccountabilityItem): number {
  return collator.compare(first.title, second.title) || TYPE_ORDER[first.type] - TYPE_ORDER[second.type] || first.id.localeCompare(second.id);
}

/** Earlier due date first; 0 when either has none (the caller has already put dated and undated apart). */
export function compareDue(first: AccountabilityItem, second: AccountabilityItem): number {
  return first.dueDate !== null && second.dueDate !== null ? first.dueDate.localeCompare(second.dueDate) : 0;
}

/** 0 overdue, 1 due soon, 2 other items with a due date, 3 items with none. */
function placeInGroup(item: AccountabilityItem): number {
  if (item.dueState === "overdue") return 0;
  if (item.dueState === "due-soon") return 1;
  return item.dueDate !== null ? 2 : 3;
}

const withinGroup = (first: AccountabilityItem, second: AccountabilityItem) =>
  placeInGroup(first) - placeInGroup(second) || compareDue(first, second) || compareTail(first, second);

/** The owner ids in group order: by name, then id. The "No owner" group is not here; it always comes last. */
export function ownersInOrder(ownerIds: Iterable<string>, nameOf: (ownerId: string) => string): string[] {
  return [...new Set(ownerIds)].sort((first, second) => collator.compare(nameOf(first), nameOf(second)) || first.localeCompare(second));
}

/** The items in list order (arrange=owner). */
export function inListOrder(items: readonly AccountabilityItem[], nameOf: (ownerId: string) => string): AccountabilityItem[] {
  const owners = ownersInOrder(items.flatMap((item) => (item.ownerId === null ? [] : [item.ownerId])), nameOf);
  const groups: Array<string | null> = [...owners, null];
  return groups.flatMap((owner) => items.filter((item) => item.ownerId === owner).sort(withinGroup));
}

/** Board order inside a column: items with a due date first, by due date; then the rest by title. Ties as the list. */
const withinColumn = (first: AccountabilityItem, second: AccountabilityItem) => {
  const firstDated = first.dueDate !== null;
  if (firstDated !== (second.dueDate !== null)) return firstDated ? -1 : 1;
  return compareDue(first, second) || compareTail(first, second);
};

/** The items of one column in board order. */
export function inColumnOrder(items: readonly AccountabilityItem[], column: AccountabilityColumn): AccountabilityItem[] {
  return items.filter((item) => item.boardColumn === column).sort(withinColumn);
}

/** The items in board-table order (arrange=column): column by column, each in board order. Cancelled is on no column. */
export function inBoardOrder(items: readonly AccountabilityItem[]): AccountabilityItem[] {
  return ACCOUNTABILITY_COLUMNS.flatMap((column) => inColumnOrder(items, column));
}
