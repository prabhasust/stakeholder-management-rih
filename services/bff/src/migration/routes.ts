// The migration doors (contracts/migration-bff.openapi.yaml; FR-001 to FR-016). T015 registers them; later tasks build
// each one. Until then a door that is switched on answers 501.
import { areaRouteFinder, type AreaRouteRow } from "../api/area-doors";

/** CR-F033-05: a staged file is up to 2,000 rows, so startMigrationBatch alone takes a large body. */
export const START_BATCH_BODY_LIMIT = 2_100_000;
const USUAL_BODY_LIMIT = 4_000;

const BATCH = "/api/v1/migration/batches/([^/]+)";

export const MIGRATION_ROUTES: readonly AreaRouteRow[] = [
  { method: "GET", path: "/api/v1/migration/templates", operation: "listMappingTemplates" },
  { method: "GET", path: "/api/v1/migration/batches", operation: "listMigrationBatches", takesQuery: true },
  { method: "POST", path: "/api/v1/migration/batches", operation: "startMigrationBatch", bodyLimit: START_BATCH_BODY_LIMIT, answersTooLarge: true },
  { method: "GET", path: BATCH, operation: "getMigrationBatch" },
  { method: "GET", path: `${BATCH}/rows`, operation: "listMigrationRows", takesQuery: true },
  { method: "POST", path: `${BATCH}/check`, operation: "checkMigrationBatch" },
  { method: "POST", path: `${BATCH}/rows/([^/]+)/action`, operation: "actOnMigrationRow", bodyLimit: USUAL_BODY_LIMIT },
  { method: "POST", path: `${BATCH}/load`, operation: "loadMigrationBatch" },
  { method: "GET", path: `${BATCH}/conflicts`, operation: "getConflictReport", takesQuery: true },
  { method: "GET", path: `${BATCH}/reconciliation`, operation: "getReconciliationReport" },
  { method: "POST", path: `${BATCH}/sign-off`, operation: "signOffMigrationBatch" },
];

export const migrationRouteOf = areaRouteFinder("migration", MIGRATION_ROUTES);
