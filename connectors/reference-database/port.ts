// The port of the reference database connector, CON-25 (contracts/wider-backend-ports.md section 3, version 1.0.0; FR-005, FR-006).
// It is the only way hub code reaches SYS-025 (P4). It reads a page of a table and runs a named query. It has NO write operation:
// the only calls it ever sends are a GET of a table page and the POST of a named query.
import type { ConnectorMode } from "../shared/types";
import type { ConnectorReadiness } from "../shared/readiness";
import type { ConnectorResult } from "../shared/result";
import type { CallContext, CallLimits } from "../shared/wider-backend";
import type { NamedQueryRequest } from "./named-queries";

export type { CallContext, CallLimits } from "../shared/wider-backend";
export type { NamedQueryRequest } from "./named-queries";

/** The operations of CON-25, and nothing else (US7-7). */
export const REFERENCE_DATABASE_OPERATIONS = ["readReferencePage", "runNamedQuery", "health", "capabilities"] as const;
export type ReferenceDatabaseOperation = (typeof REFERENCE_DATABASE_OPERATIONS)[number];

export const REFERENCE_TABLES = ["projects", "sites"] as const;
export type ReferenceTable = (typeof REFERENCE_TABLES)[number];

/** One row of a reference table (data-model section 4.1). Every field is general. `scope` and `sensitivity` are the backend's to use, not to show. */
export interface ReferenceRow {
  rowId: string;
  table: ReferenceTable;
  name: string;
  storyline: "C" | "D";
  scope: "network" | "retail-facing";
  sensitivity: "general" | "sensitive";
  retired: boolean;
  /** Sites only. */
  projectId?: string;
  locality: string;
}

export interface ReferencePage {
  /** At most 50, each `rowId` once. */
  rows: ReferenceRow[];
  /** `null` is the last page. */
  nextCursor: string | null;
}

export interface ReferenceDatabaseHealth {
  status: "ok" | "unavailable" | "blocked";
  mode: ConnectorMode;
}

export interface ReferenceDatabasePort {
  readReferencePage(context: CallContext, request: { table: ReferenceTable; after?: string }, limits?: CallLimits): Promise<ConnectorResult<ReferencePage>>;
  runNamedQuery(context: CallContext, request: NamedQueryRequest, limits?: CallLimits): Promise<ConnectorResult<ReferencePage>>;
  /** Makes no request: the target has no health operation. Answers from readiness and, later, the breaker. */
  health(context: CallContext): Promise<ConnectorResult<ReferenceDatabaseHealth>>;
  capabilities(): ConnectorResult<readonly string[]>;
  /** Read by F-047 (DEC-F042-21). Worked out from the catalogue record each time it is asked. */
  readiness(): ConnectorReadiness;
}
