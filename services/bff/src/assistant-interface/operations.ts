// The interface's published list of operations (F-029 FR-009, FR-011; contracts/assistant-interface.openapi.yaml `OperationList`).
// It is a fixed list written out here, never built from the routes the server has, so a route added later does not appear in it
// by accident. None of the four creates, changes, deletes, saves or sends anything, and the interface has no outbound adapter: it
// answers the call that asked and calls nobody else (T-WRITE-02, T-OUT-01).
import type { components } from "./interface-types";

export type OperationList = components["schemas"]["OperationList"];

/** The only operations: asking a question, this list, and the BFF's two shared health checks. */
const OPERATIONS: OperationList["operations"] = [
  { method: "POST", path: "/api/v1/assistant-interface/questions", operationId: "askOnBehalfOfUser" },
  { method: "GET", path: "/api/v1/assistant-interface/operations", operationId: "listOperations" },
  { method: "GET", path: "/health/live", operationId: "healthLive" },
  { method: "GET", path: "/health/ready", operationId: "healthReady" },
];

/** GET /api/v1/assistant-interface/operations: a new copy each call, so a caller cannot change the list for the next one. */
export function listOperations(): OperationList {
  return { interfaceVersion: "1.0.0", operations: OPERATIONS.map((operation) => ({ ...operation })) };
}
