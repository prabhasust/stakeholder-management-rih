// F-025: which function serves each relationship operation. Kept apart from the doors, as the risk register's is, so the
// server imports one place and the door files do not import each other. All 13 operations are built.
import {
  getHeatMapDoor, getPriorityMapDoor, getStakeholderAssessmentsDoor, listHeatMapCellDoor, listNeedsAttentionDoor, listPriorityDoor,
} from "./relationship-doors";
import type { RelationshipDoor, RelationshipDoorCall, RelationshipDoorOutcome, RelationshipDoorServices, RelationshipOperation } from "./relationship-door-call";
import { changeAttentionStatusesDoor, changePriorityWeightsDoor, changeStaleDaysDoor, getRelationshipSettingsDoor } from "./relationship-settings-doors";
import { recordAssessmentDoor, refuseAssessmentChangeDoor, refuseAssessmentDeleteDoor } from "./relationship-write-doors";

export const BUILT_RELATIONSHIP_DOORS: Partial<Record<RelationshipOperation, RelationshipDoor>> = {
  getStakeholderAssessments: getStakeholderAssessmentsDoor,
  recordAssessment: recordAssessmentDoor,
  refuseAssessmentChange: refuseAssessmentChangeDoor,
  refuseAssessmentDelete: refuseAssessmentDeleteDoor,
  listPriority: listPriorityDoor,
  getPriorityMap: getPriorityMapDoor,
  getHeatMap: getHeatMapDoor,
  listHeatMapCell: listHeatMapCellDoor,
  listNeedsAttention: listNeedsAttentionDoor,
  getRelationshipSettings: getRelationshipSettingsDoor,
  changePriorityWeights: changePriorityWeightsDoor,
  changeAttentionStatuses: changeAttentionStatusesDoor,
  changeStaleDays: changeStaleDaysDoor,
};

export async function serveRelationshipDoor(services: RelationshipDoorServices, call: RelationshipDoorCall): Promise<RelationshipDoorOutcome> {
  const door = BUILT_RELATIONSHIP_DOORS[call.route.operation];
  return door ? door(services, call) : { kind: "not_built" };
}
