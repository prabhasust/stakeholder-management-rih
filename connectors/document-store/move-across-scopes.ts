// A move across scopes (FR-006, FR-001, FR-010; ADR-004). The two scopes are two libraries, and SharePoint cannot move
// a file between libraries, so the move is four steps, each made as the signed-in user:
//
//   copy             copy the file into the target folder's `_srih-move` sub-folder, where no route returns it (DS-07)
//   apply_label      ask CON-12 to label the copy for its new level
//   remove_old_item  the delete guard, then the user's own DELETE of the old item (never the service; C1)
//   promote          move the copy out of `_srih-move` into the target folder, where it can be reached
//
// So the file is never reachable in two folders. Between remove_old_item and promote it is reachable in neither: it is
// "held", and the hub shows it as moving. A step goes into the journal only after SharePoint confirmed it, and a
// failure returns the journal in `IncompleteMove`, so a later request continues from the first step not done.
//
// The connector has already checked, as the user, that the user may open both folders and may remove from the old
// one (DS-05, DS-10). This module is never given the service credential.
import type { SharedErrorCategory } from "../shared/types";
import { asFailure, makeFailure, type DocumentStoreFailure } from "./failure";
import type { FolderDirectory } from "./folder-directory";
import type { GraphDriveItem, GraphOperations } from "./graph-operations";
import { pause, repeatStep, type MoveBudget } from "./move-repeat";
import type { DocumentRef, FolderRef, IncompleteMove, MoveJournalEntry, MoveStep, SensitivityLevel } from "./port";

/** The order of the steps; the journal keeps them in this order. */
const STEP_ORDER: readonly MoveStep[] = ["copy", "apply_label", "remove_old_item", "promote"];

/** The size of one page when the `_srih-move` folder is read to find a staged copy; it holds only copies in flight. */
const STAGING_PAGE_SIZE = 100;

export interface AcrossScopesParts {
  /** Graph as the user, with no retry of its own: each step repeats itself (move-repeat.ts). */
  steps: GraphOperations;
  /** Graph as the user, with the read retry, for the look-ups and the copy status. */
  reads: GraphOperations;
  directory: FolderDirectory;
  applyLabel: (ref: DocumentRef, level: SensitivityLevel) => Promise<SharedErrorCategory | undefined>;
  budget: MoveBudget;
  copyPollMilliseconds: number;
}

export interface AcrossScopesMove {
  hubDocumentId: string;
  from: DocumentRef;
  /** The old item's name as the user read it, or undefined when it is gone (removed by an earlier try). */
  fromName: string | undefined;
  targetFolder: FolderRef;
  /** The journal the request carried (checked by the connector), or a new one with no step done. */
  journal: MoveJournalEntry;
}

/** The staged copy in the target's `_srih-move`: its reference and its name. */
interface StagedCopy {
  ref: DocumentRef;
  name: string;
}

/** The answer to a `from` that is not the item this move is for: bad_data naming `from`, nothing deleted (T-MOV-10, T-MOV-11). */
const wrongFrom = (): DocumentStoreFailure => makeFailure("bad_data", { fieldName: "from" });

/** The staged copy's name: the move's hub document id, then the file's own name without the id it had (port contract). */
function stagedNameOf(hubDocumentId: string, fromName: string): string {
  const separator = fromName.indexOf("--");
  return `${hubDocumentId}--${separator >= 0 ? fromName.slice(separator + 2) : fromName}`;
}

/** Moves the file into the target folder of another scope's library; returns the promoted item. */
export async function moveAcrossScopes(parts: AcrossScopesParts, move: AcrossScopesMove): Promise<GraphDriveItem> {
  const journal: MoveJournalEntry = { ...move.journal, stepsCompleted: [...move.journal.stepsCompleted] };
  const done = (step: MoveStep): boolean => journal.stepsCompleted.includes(step);
  const record = (step: MoveStep): void => {
    if (!done(step)) journal.stepsCompleted = STEP_ORDER.filter((candidate) => candidate === step || done(candidate));
  };
  const prefix = `${move.hubDocumentId}--`;
  const target = move.targetFolder;
  let failedStep: MoveStep = "copy";
  let staged: StagedCopy | undefined;

  try {
    // copy: an earlier try may already have made the staged copy; it is found by its name and never made twice.
    const staging = await parts.directory.stagingOf(parts.reads, target);
    if (!staging) throw makeFailure("not_found");
    staged = await findStagedCopy(parts.reads, target.driveId, staging.id, prefix);
    if (!staged) {
      // With the old item gone, there is nothing to copy from: the reference is wrong (port contract, journal rule).
      if (move.fromName === undefined) throw wrongFrom();
      staged = await copyIntoStaging(parts, move.from, target.driveId, staging.id, stagedNameOf(move.hubDocumentId, move.fromName));
    }
    record("copy");

    failedStep = "apply_label";
    if (!done("apply_label")) {
      const copy = staged;
      await repeatStep(async () => {
        const category = await parts.applyLabel(copy.ref, target.sensitivity);
        if (category) throw makeFailure(category);
      }, parts.budget);
      record("apply_label");
    }

    failedStep = "remove_old_item";
    if (!done("remove_old_item")) {
      const copy = staged;
      await repeatStep(async () => {
        await checkDeleteGuard(parts.reads, move, copy, done("apply_label"));
        await parts.steps.deleteItem(move.from.driveId, move.from.itemId);
      }, parts.budget);
      record("remove_old_item");
    }

    failedStep = "promote";
    const copy = staged;
    const promoted = await repeatStep(() => parts.steps.moveItem(target.driveId, copy.ref.itemId, target.folderItemId), parts.budget);
    record("promote");
    return promoted;
  } catch (error) {
    const failure = asFailure(error);
    // A wrong `from` is not an incomplete move: nothing of it was done, and repeating it would not help.
    if (failure.category === "bad_data" && failure.fieldName === "from") throw failure;
    const incompleteMove: IncompleteMove = {
      hubDocumentId: move.hubDocumentId,
      from: move.from,
      targetFolder: target,
      failedStep,
      holdState: done("remove_old_item") ? "held_unreachable" : "old_item_reachable",
      journal,
      ...(staged ? { stagedCopy: staged.ref } : {}),
    };
    throw makeFailure(failure.category, { retryAfterMilliseconds: failure.retryAfterMilliseconds, details: { incompleteMove } });
  }
}

/** The staged copy of this hub document in the `_srih-move` folder, found by its name prefix; undefined when absent. */
async function findStagedCopy(reads: GraphOperations, driveId: string, stagingId: string, prefix: string): Promise<StagedCopy | undefined> {
  const found = (await reads.listChildren(driveId, stagingId, STAGING_PAGE_SIZE)).items.find((item) => item.file && item.name.startsWith(prefix));
  return found ? { ref: { driveId, itemId: found.id }, name: found.name } : undefined;
}

/** Starts the copy and polls its status every 2,000 ms until it is done, within the move's budget. */
function copyIntoStaging(parts: AcrossScopesParts, from: DocumentRef, driveId: string, stagingId: string, name: string): Promise<StagedCopy> {
  return repeatStep(async () => {
    const monitor = await parts.steps.copyItem(from.driveId, from.itemId, { driveId, id: stagingId }, name);
    let status = await parts.reads.getCopyStatus(monitor);
    while (status.status !== "completed") {
      if (status.status === "failed") throw makeFailure("unavailable");
      if (Date.now() + parts.copyPollMilliseconds >= parts.budget.deadline) throw makeFailure("timeout");
      await pause(parts.copyPollMilliseconds);
      status = await parts.reads.getCopyStatus(monitor);
    }
    if (!status.resourceId) throw makeFailure("bad_data");
    return { ref: { driveId, itemId: status.resourceId }, name };
  }, parts.budget);
}

/**
 * The delete guard, the second guard before the user's DELETE (port contract; T-MOV-11, T-ID-03): the old item, read
 * as the user, is named for this move's hub document id, so is the staged copy, and the copy has its label. Anything
 * else is a wrong `from`, and nothing is deleted.
 */
async function checkDeleteGuard(reads: GraphOperations, move: AcrossScopesMove, staged: StagedCopy, labelApplied: boolean): Promise<void> {
  const prefix = `${move.hubDocumentId}--`;
  let old: GraphDriveItem;
  try {
    old = await reads.getItem(move.from.driveId, move.from.itemId);
  } catch (error) {
    if (asFailure(error).category === "not_found") throw wrongFrom();
    throw error;
  }
  if (!old.file || !old.name.startsWith(prefix) || !staged.name.startsWith(prefix) || !labelApplied) throw wrongFrom();
}
