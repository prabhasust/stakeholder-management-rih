// F-022: which function serves each position operation. Kept apart from the doors so a write door can read a position's page through the
// read door without the files importing each other. An operation with no door here answers "not built" (501), so a half-built feature never
// serves anything by accident.
import type { PositionDoor, PositionDoorCall, PositionDoorOutcome, PositionDoorServices, PositionOperation } from "./position-door-call";
import { getPositionDoor, listPositionsDoor, searchPositionsDoor } from "./position-doors";
import {
  approvePositionVersionDoor, discardOpenDraftUnseenDoor, discardPositionVersionDoor, listEligibleApproversDoor, namePositionApproverDoor,
  retirePositionDoor, returnPositionVersionDoor, returnPositionVersionToDraftDoor, submitPositionVersionDoor,
} from "./position-version-doors";
import {
  changePositionOwnerDoor, createPositionDoor, createPositionVersionDoor, linkPersonToPositionDoor, updatePositionDoor, updatePositionVersionDoor,
} from "./position-write-doors";

export const BUILT_POSITION_DOORS: Partial<Record<PositionOperation, PositionDoor>> = {
  listPositions: listPositionsDoor,
  searchPositions: searchPositionsDoor,
  getPosition: getPositionDoor,
  createPosition: createPositionDoor,
  updatePosition: updatePositionDoor,
  linkPersonToPosition: linkPersonToPositionDoor,
  changePositionOwner: changePositionOwnerDoor,
  createPositionVersion: createPositionVersionDoor,
  updatePositionVersion: updatePositionVersionDoor,
  namePositionApprover: namePositionApproverDoor,
  listEligibleApprovers: listEligibleApproversDoor,
  retirePosition: retirePositionDoor,
  submitPositionVersion: submitPositionVersionDoor,
  approvePositionVersion: approvePositionVersionDoor,
  returnPositionVersion: returnPositionVersionDoor,
  returnPositionVersionToDraft: returnPositionVersionToDraftDoor,
  discardPositionVersion: discardPositionVersionDoor,
  discardOpenDraftUnseen: discardOpenDraftUnseenDoor,
};

export function servePositionDoor(services: PositionDoorServices, call: PositionDoorCall): Promise<PositionDoorOutcome> {
  const door = BUILT_POSITION_DOORS[call.route.operation];
  return door === undefined ? Promise.resolve({ kind: "not_built" }) : door(services, call);
}
