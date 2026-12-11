// F-026: rows of the accountability view for the web unit tests, built from the pack's 22 cases and the answer key (the
// id, type, title, status, due date, due state and column of each case), never typed by hand. The owner's name is the
// plan's profile name, which is what a test can know without the directory. Test-only.
import type { components } from "../../apps/web/src/features/accountability/accountability-types";
import { accountabilityKey, accountabilityLayout } from "./accountability-doors";

export type ViewRow = components["schemas"]["AccountabilityRow"];

/** The row the doors would give for a case, as the answer key has it at T. */
export function rowOfCase(caseId: string): ViewRow {
  const laid = accountabilityLayout().cases.find((one) => one.caseId === caseId);
  const keyed = accountabilityKey().items.find((one) => one.caseId === caseId);
  if (!laid || !keyed) throw new Error(`The pack has no case ${caseId}.`);
  return {
    id: laid.id,
    type: laid.type,
    title: laid.title,
    owner: { id: laid.ownerId, displayName: laid.ownerProfile },
    dueDate: laid.dueDate,
    status: keyed.status,
    open: keyed.openAtT,
    dueState: keyed.dueStateAtT,
    boardColumn: keyed.boardColumnAtT,
    sensitivity: keyed.sensitivity as ViewRow["sensitivity"],
  };
}
