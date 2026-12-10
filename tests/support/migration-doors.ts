// F-033: the operations of contracts/migration-bff.openapi.yaml that no task has built yet. T015 registers all 24 and each
// answers 501; the door inventory (tests/system/door-inventory.test.ts) lets exactly these through. Each door task
// removes its operation from this list, so the list only shrinks and is empty when F-033's doors are all built.
export const MIGRATION_DOORS_NOT_BUILT: readonly string[] = [
  "listMappingTemplates", "listMigrationBatches", "startMigrationBatch", "getMigrationBatch", "listMigrationRows",
  "checkMigrationBatch", "actOnMigrationRow", "loadMigrationBatch", "getConflictReport", "getReconciliationReport",
  "signOffMigrationBatch",
  "listOwnNotebooks", "importOneNotePages",
  "listKnowledgeSessions", "createKnowledgeSession", "getKnowledgeSession", "changeSessionStep", "attachSessionDocument",
  "listSessionProposals", "requestSessionProposals", "decideSessionProposal",
  "listExportableLists", "exportListToExcel", "refreshListWorkbook",
];
