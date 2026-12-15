// F-021: which function serves each commitment operation. Kept apart from the doors, so a write door may read a
// commitment's page through the read door without the files importing each other. An operation with no door here
// answers "not built" (501) until its task adds one, so a half-built feature never serves anything by accident.
import type { CommitmentDoor, CommitmentDoorCall, CommitmentDoorOutcome, CommitmentDoorServices, CommitmentOperation } from "./commitment-door-call";
import { loggedDoor, type CommitmentDoorLogWriter } from "./commitment-door-logging";
import { getCommitmentBoardDoor, getCommitmentDoor, getMyCommitmentsSummaryDoor, listCommitmentsDoor, listRemovedCommitmentsDoor } from "./commitment-doors";
import { addCommitmentPersonLinkDoor, endCommitmentPersonLinkDoor } from "./commitment-link-doors";
import { deleteCommitmentDoor, removeCommitmentDoor, restoreCommitmentDoor } from "./commitment-removal-doors";
import {
  changeCommitmentOwnerDoor, changeCommitmentStatusDoor, changeConsultedAndInformedDoor, createCommitmentDoor, updateCommitmentDoor,
} from "./commitment-write-doors";

export const BUILT_COMMITMENT_DOORS: Partial<Record<CommitmentOperation, CommitmentDoor>> = {
  getCommitment: getCommitmentDoor,
  listCommitments: listCommitmentsDoor,
  getCommitmentBoard: getCommitmentBoardDoor,
  getMyCommitmentsSummary: getMyCommitmentsSummaryDoor,
  listRemovedCommitments: listRemovedCommitmentsDoor,
  createCommitment: createCommitmentDoor,
  updateCommitment: updateCommitmentDoor,
  changeCommitmentStatus: changeCommitmentStatusDoor,
  changeCommitmentOwner: changeCommitmentOwnerDoor,
  changeConsultedAndInformed: changeConsultedAndInformedDoor,
  addCommitmentPersonLink: addCommitmentPersonLinkDoor,
  endCommitmentPersonLink: endCommitmentPersonLinkDoor,
  removeCommitment: removeCommitmentDoor,
  restoreCommitment: restoreCommitmentDoor,
  deleteCommitment: deleteCommitmentDoor,
};

/**
 * A server of these doors: each call goes through the logging wrapper (T106), so every operation, built or not, writes its one
 * payload-free line. Tests give their own doors and writer; the app uses the built doors and the standard output.
 */
export function createCommitmentDoorServer(
  doors: Partial<Record<CommitmentOperation, CommitmentDoor>>,
  write?: CommitmentDoorLogWriter,
): (services: CommitmentDoorServices, call: CommitmentDoorCall) => Promise<CommitmentDoorOutcome> {
  return (services, call) => {
    const { operation } = call.route;
    const door: CommitmentDoor = doors[operation] ?? (async () => ({ kind: "not_built" }));
    return loggedDoor(operation, door, write)(services, call);
  };
}

export const serveCommitmentDoor = createCommitmentDoorServer(BUILT_COMMITMENT_DOORS);
