// The OneNote import doors (contracts/migration-bff.openapi.yaml; FR-017 to FR-021). T015 registers them; later tasks
// build each one. Until then a door that is switched on answers 501.
import { areaRouteFinder, type AreaRouteRow } from "../api/area-doors";

const USUAL_BODY_LIMIT = 4_000;

export const ONENOTE_ROUTES: readonly AreaRouteRow[] = [
  { method: "GET", path: "/api/v1/onenote/notebooks", operation: "listOwnNotebooks" },
  { method: "POST", path: "/api/v1/onenote/imports", operation: "importOneNotePages", bodyLimit: USUAL_BODY_LIMIT },
];

export const onenoteRouteOf = areaRouteFinder("onenote", ONENOTE_ROUTES);
