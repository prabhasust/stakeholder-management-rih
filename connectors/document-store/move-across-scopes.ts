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
// A write that timed out may still have been applied (spec Story 6 s2), so a repeated copy first looks for the staged
// copy, and after this call's own DELETE a 404 on the old item means "removed", never a wrong `from`.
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
  // True once this call has sent the user's DELETE of the old item, whether or not its answer came back.
  let deleteSent = false;

  try {
    // copy: an earlier try may already have made the staged copy; it is found by its name and never made twice.
    const staging = await parts.directory.stagingOf(parts.reads, target);
    if (!staging) throw makeFailure("not_found");
    staged = await findStagedCopy(parts.reads, target.driveId, staging.id, prefix);
    if (!staged) {
      // With the old item gone, there is nothing to copy from: the reference is wrong (port contract, journal rule).
      if (move.fromName === undefined) throw wrongFrom();
      staged = await copyIntoStaging(parts, move.from, { driveId: target.driveId, stagingId: staging.id, prefix }, stagedNameOf(move.hubDocumentId, move.fromName));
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
        // A DELETE that timed out may still have been applied (spec Story 6 s2). Once this call has sent it, a 404 on
        // the guard's read means "removed": this call's own record says so, not a 404 alone (FR-006).
        if (await checkDeleteGuard(parts.reads, move, copy, done("apply_label"), deleteSent) === "removed") return;
        deleteSent = true;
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
    // The budget ended right after a DELETE whose answer never came: one read tells whether it was applied, so the
    // journal and the hold state say where the file really is, and a repeat with this journal can promote it.
    if (failedStep === "remove_old_item" && deleteSent && await isGone(parts.reads, move.from)) {
      record("remove_old_item");
      failedStep = "promote";
    }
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

/** Where the staged copy goes: the target's drive, its `_srih-move` folder, and the name prefix of this hub document. */
interface StagingPlace {
  driveId: string;
  stagingId: string;
  prefix: string;
}

/**
 * Starts the copy and polls its status every 2,000 ms until it is done, within the move's budget. Before each repeat it
 * looks in `_srih-move` again: a copy that timed out may still have been made, and it is never made twice.
 */
function copyIntoStaging(parts: AcrossScopesParts, from: DocumentRef, place: StagingPlace, name: string): Promise<StagedCopy> {
  const { driveId, stagingId } = place;
  let firstTry = true;
  return repeatStep(async () => {
    if (!firstTry) {
      const madeEarlier = await findStagedCopy(parts.reads, driveId, stagingId, place.prefix);
      if (madeEarlier) return madeEarlier;
    }
    firstTry = false;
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
 * else is a wrong `from`, and nothing is deleted. A 404 is "removed" only when this call already sent its DELETE.
 */
async function checkDeleteGuard(
  reads: GraphOperations, move: AcrossScopesMove, staged: StagedCopy, labelApplied: boolean, deleteSent: boolean,
): Promise<"present" | "removed"> {
  const prefix = `${move.hubDocumentId}--`;
  let old: GraphDriveItem;
  try {
    old = await reads.getItem(move.from.driveId, move.from.itemId);
  } catch (error) {
    if (asFailure(error).category !== "not_found") throw error;
    if (deleteSent) return "removed";
    throw wrongFrom();
  }
  if (!old.file || !old.name.startsWith(prefix) || !staged.name.startsWith(prefix) || !labelApplied) throw wrongFrom();
  return "present";
}

/** True when a read of the old item, as the user, answers 404; false on any other answer or failure. */
async function isGone(reads: GraphOperations, from: DocumentRef): Promise<boolean> {
  try {
    await reads.getItem(from.driveId, from.itemId);
    return false;
  } catch (error) {
    return asFailure(error).category === "not_found";
  }
}
