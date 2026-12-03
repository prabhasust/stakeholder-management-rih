// A move inside one library (FR-006, FR-035): SharePoint moves the file and it keeps its ids. The connector has
// already checked, as the user, that the user may open both folders and may remove from the old one (DS-05, DS-10);
// this module moves the file, then asks CON-12 to label it for its new level. Every call is the signed-in user's; this
// module is never given the service credential.
import type { SharedErrorCategory } from "../shared/types";
import type { GraphDriveItem, GraphOperations } from "./graph-operations";
import { repeatStep, type MoveBudget } from "./move-repeat";
import type { DocumentRef, FolderRef, SensitivityLevel } from "./port";

export interface WithinLibraryParts {
  /** Graph as the user, with no retry of its own: the move repeats its step itself (move-repeat.ts). */
  steps: GraphOperations;
  /** CON-12 `applyLabels` as the user; gives the failure category, or undefined when the label was applied. */
  applyLabel: (ref: DocumentRef, level: SensitivityLevel) => Promise<SharedErrorCategory | undefined>;
  budget: MoveBudget;
}

export interface WithinLibraryResult {
  item: GraphDriveItem;
  /** Set when CON-12 could not apply the label: the file is moved, the label is reported not applied (G2 note 2). */
  labelFailure?: SharedErrorCategory;
}

/** Moves the file into the target folder of the same library, then labels it. */
export async function moveWithinLibrary(parts: WithinLibraryParts, from: DocumentRef, targetFolder: FolderRef): Promise<WithinLibraryResult> {
  const item = await repeatStep(() => parts.steps.moveItem(from.driveId, from.itemId, targetFolder.folderItemId), parts.budget);
  const labelFailure = await parts.applyLabel(from, targetFolder.sensitivity);
  return labelFailure ? { item, labelFailure } : { item };
}
