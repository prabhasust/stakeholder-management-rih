// The knowledge session doors (contracts/migration-bff.openapi.yaml; FR-022 to FR-029). T015 registers them; later
// tasks build each one. Until then a door that is switched on answers 501.
import { areaRouteFinder, type AreaRouteRow } from "../api/area-doors";

/** CR-F033-05: a session document (a transcript) is up to 200,000 characters, so attachSessionDocument alone takes a large body. */
export const ATTACH_DOCUMENT_BODY_LIMIT = 210_000;
const USUAL_BODY_LIMIT = 4_000;

const SESSION = "/api/v1/knowledge-sessions/([^/]+)";

export const KNOWLEDGE_ROUTES: readonly AreaRouteRow[] = [
  { method: "GET", path: "/api/v1/knowledge-sessions", operation: "listKnowledgeSessions", takesQuery: true },
  { method: "POST", path: "/api/v1/knowledge-sessions", operation: "createKnowledgeSession", bodyLimit: USUAL_BODY_LIMIT },
  { method: "GET", path: SESSION, operation: "getKnowledgeSession" },
  { method: "POST", path: `${SESSION}/step`, operation: "changeSessionStep", bodyLimit: USUAL_BODY_LIMIT },
  { method: "POST", path: `${SESSION}/document`, operation: "attachSessionDocument", bodyLimit: ATTACH_DOCUMENT_BODY_LIMIT, answersTooLarge: true },
  { method: "GET", path: `${SESSION}/proposals`, operation: "listSessionProposals", takesQuery: true },
  { method: "POST", path: `${SESSION}/proposals`, operation: "requestSessionProposals" },
  { method: "POST", path: `${SESSION}/proposals/([^/]+)/decision`, operation: "decideSessionProposal", bodyLimit: USUAL_BODY_LIMIT },
];

export const knowledgeRouteOf = areaRouteFinder("knowledge", KNOWLEDGE_ROUTES);
