// F-023: which function serves each risk operation. Kept apart from the doors, so the write doors may read a risk's
// page through the read door without the files importing each other.
import { clearRiskEscalationDoor, escalateRiskDoor, listEscalatedRisksDoor } from "./risk-escalation-doors";
import { getRiskDoor, getRiskMatrixDoor, getRiskSettingsDoor, listRisksDoor } from "./risk-doors";
import { addRiskPersonLinkDoor, addRiskRelationDoor, endRiskPersonLinkDoor, endRiskRelationDoor } from "./risk-link-doors";
import type { RiskDoor, RiskDoorCall, RiskDoorOutcome, RiskDoorServices, RiskOperation } from "./risk-door-call";
import { changeEscalationContactsDoor, changeRiskMatrixDoor, getEscalationContactsDoor } from "./risk-settings-doors";
import { archiveRiskDoor, changeRiskOwnerDoor, closeRiskDoor, createRiskDoor, updateRiskDoor } from "./risk-write-doors";

const BUILT_RISK_DOORS: Partial<Record<RiskOperation, RiskDoor>> = {
  listRisks: listRisksDoor,
  getRiskMatrix: getRiskMatrixDoor,
  getRisk: getRiskDoor,
  getRiskSettings: getRiskSettingsDoor,
  createRisk: createRiskDoor,
  updateRisk: updateRiskDoor,
  changeRiskOwner: changeRiskOwnerDoor,
  closeRisk: closeRiskDoor,
  archiveRisk: archiveRiskDoor,
  getEscalationContacts: getEscalationContactsDoor,
  changeEscalationContacts: changeEscalationContactsDoor,
  changeRiskMatrix: changeRiskMatrixDoor,
  escalateRisk: escalateRiskDoor,
  clearRiskEscalation: clearRiskEscalationDoor,
  listEscalatedRisks: listEscalatedRisksDoor,
  addRiskPersonLink: addRiskPersonLinkDoor,
  endRiskPersonLink: endRiskPersonLinkDoor,
  addRiskRelation: addRiskRelationDoor,
  endRiskRelation: endRiskRelationDoor,
};

export async function serveRiskDoor(services: RiskDoorServices, call: RiskDoorCall): Promise<RiskDoorOutcome> {
  const door = BUILT_RISK_DOORS[call.route.operation];
  return door ? door(services, call) : { kind: "not_built" };
}
