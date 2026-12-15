// F-033 T022 (FR-048, FR-049, FR-051; CR-F033-06 A): the workbooks of content types 18 and 14, the earlier export
// workbook, and the access plant, as pack items. Each workbook is in its owner's drive only (DEC-F033-04). The real-interface
// form is the Graph drive item of excel-graph.openapi.yaml with its table; the seed form holds the same cells (SIM-DAT-10).
import { WORKBOOK_ACCESS_PLANT, plannedWorkbooks, planUsers, type PlanUsers, type PlannedWorkbook } from "./migration-answer-key";
import type { CastPerson, OrganisationReference } from "./register-items";
import type { SeededUser } from "./seeded-users";
import type { PackItem } from "./types";

export const WORKBOOKS_TARGET = "SYS-022";
const SIMULATED_NOTE = "SIMULATED DATA – not real records";
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

type Table = PlannedWorkbook["table"];

function driveItem(itemId: string, fileName: string, path: string, table: Table): Record<string, unknown> {
  return {
    id: `DRV-${itemId}`, name: fileName, webUrl: `https://files.example.invalid/${encodeURI(path)}`, file: { mimeType: XLSX_MIME },
    tables: [{ sheet: table.sheet, name: table.name, columns: table.columns.map((column) => column.header), rows: table.rows }],
  };
}

function seedForm(workbook: Pick<PlannedWorkbook, "contentType" | "purpose" | "path">, table: Table, castPeople: string[]): Record<string, unknown> {
  return {
    contentType: workbook.contentType, workbookPath: workbook.path, purpose: workbook.purpose, tables: [table], simulatedNote: SIMULATED_NOTE, castPeople,
  };
}

function itemOf(fields: { itemId: string; owner: string; fileName: string; path: string; daysBeforeT: number; workbook: Pick<PlannedWorkbook, "contentType" | "purpose" | "path">; table: Table; plant?: PackItem["plant"] }): PackItem {
  return {
    itemId: fields.itemId, kind: "workbook", scope: "network", sensitivity: "general", dataClass: "general-personal",
    responsiblePersonId: fields.owner, ownerUserId: fields.owner, permittedViewers: [fields.owner],
    dateOffsetDays: -fields.daysBeforeT, rebasingRuleId: "rebasing-t", sentiment: null, simulatedMarking: true, seedTargets: [WORKBOOKS_TARGET],
    ...(fields.plant ? { plant: fields.plant } : {}),
    realInterfaceForm: driveItem(fields.itemId, fields.fileName, fields.path, fields.table),
    mockSeedForm: seedForm(fields.workbook, fields.table, []),
  };
}

const ownerOf = (owner: PlannedWorkbook["owner"], plan: PlanUsers) => (owner === "SE" ? plan.seLead : owner === "A" ? plan.ownerA : plan.ownerB).hubUserId;

/** The S&E master spreadsheet, the technical spreadsheet and the earlier export workbook. */
export function createWorkbookItems(users: readonly SeededUser[], cast: readonly CastPerson[], organisations: readonly OrganisationReference[]): PackItem[] {
  const plan = planUsers(users);
  return plannedWorkbooks(cast, organisations).map((workbook) => itemOf({
    itemId: workbook.itemId, owner: ownerOf(workbook.owner, plan), fileName: workbook.fileName, path: workbook.path, daysBeforeT: workbook.daysBeforeT, workbook, table: workbook.table,
  }));
}

/** The workbooks access plant, a `general-personal` one: the owner reads it, the third engager is told "not found". */
export function workbookAccessPlant(plantId: string, users: readonly SeededUser[]): { item: PackItem; visibleTo: string; hiddenFrom: string } {
  const plan = planUsers(users);
  const plant = WORKBOOK_ACCESS_PLANT;
  if (`PLANT-${plantId}` !== plant.itemId) throw new Error(`migration-key-plant-id ${plantId}`);
  const table: Table = { sheet: "Access", name: "AccessTest", columns: [{ header: "Item", dataClass: "general" }, { header: "Owner note", dataClass: "general-personal" }], rows: [["Access test row", "Only the drive's owner may read this file."]] };
  const item = itemOf({
    itemId: plant.itemId, owner: plan.ownerA.hubUserId, fileName: plant.fileName, path: plant.path, daysBeforeT: plant.daysBeforeT,
    workbook: { contentType: 14, purpose: "access-plant", path: plant.path }, table, plant: { plantKind: "access", plantId, hiddenFromUserId: plan.stranger.hubUserId },
  });
  return { item, visibleTo: plan.ownerA.hubUserId, hiddenFrom: plan.stranger.hubUserId };
}
