// The Excel export doors (contracts/migration-bff.openapi.yaml; FR-030 to FR-033). T015 registers them; later tasks
// build each one. Until then a door that is switched on answers 501.
import { areaRouteFinder, type AreaRouteRow } from "../api/area-doors";

const USUAL_BODY_LIMIT = 4_000;

export const EXPORT_ROUTES: readonly AreaRouteRow[] = [
  { method: "GET", path: "/api/v1/exports/lists", operation: "listExportableLists" },
  { method: "POST", path: "/api/v1/exports", operation: "exportListToExcel", bodyLimit: USUAL_BODY_LIMIT },
  { method: "POST", path: "/api/v1/exports/refresh", operation: "refreshListWorkbook", bodyLimit: USUAL_BODY_LIMIT },
];

export const exportRouteOf = areaRouteFinder("exports", EXPORT_ROUTES);
