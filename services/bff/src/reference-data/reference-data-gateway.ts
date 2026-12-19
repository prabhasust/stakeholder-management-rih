// The reference-data gateway (contracts/wider-backend-ports.md section 5, "Reference read"; data-model sections 4.4 and 9.1;
// FR-005 to FR-008, FR-007a, FR-012, FR-022). It reads a page of projects or sites, or runs a named query, from the client's
// database through CON-25 as the signed-in person, and gives back only the rows that person may see.
//   readiness -> CON-25 (one attempt, 1,000 ms) -> the hub's own rule on each row -> one access log entry when ring-fenced rows
//   remain -> the answer.
// It keeps no row, no cache and no queue (FR-008), and its log line holds a table, a count and a category, never a row.
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import type { ConnectorReadiness } from "../../../../connectors/shared/readiness";
import type { NamedQueryRequest } from "../../../../connectors/reference-database/named-queries";
import type { ReferenceDatabasePort, ReferencePage, ReferenceRow, ReferenceTable } from "../../../../connectors/reference-database/port";
import { canSee, type UserAccess } from "../../../../packages/access-model";
import { buildSecurityEvent } from "../../../../packages/security-domain/src/events/security-event";
import type { SecurityEvent } from "../../../../packages/security-domain/src/ports/records";
import { referenceCallLimits, REFERENCE_REASON_TEXT } from "./limits";

const FLOW_ID = "reference-read";

/** Who is asking, with what the gateway needs and nothing it could keep (no row, no record store token). */
export interface ReferenceCaller {
  /** The person's hub user id, for diagnostics and the event. */
  reference: string;
  /** The person's token for the database's audience. Never logged, never kept. */
  token: string;
  /** What the person may see, from the settings read of this request. */
  access: UserAccess;
  /** The scopes the hub ring-fences (`access.ringFencedScopes`). */
  ringFencedScopes: readonly string[];
  /** When the request began (`Date.now()`), so the call to the database is given only the time left of the 1,500 ms answer (P-05). */
  requestStartedAt?: number;
  /** Writes the one access log entry of a page with ring-fenced rows (data-model 9.1). False: it could not be written. */
  logRingFenced(table: ReferenceTable, count: number): Promise<boolean>;
  /** Called once for each row the database gave that this person may not see (the hub's own check caught what the target let through). */
  onRowRefused?(): void;
}

/** A row as the person may see it. `scope` and `sensitivity` are used here and not returned (contract ReferenceRow). */
export interface ReferenceRowOut {
  rowId: string;
  table: ReferenceTable;
  name: string;
  storyline: "C" | "D";
  retired: boolean;
  projectId?: string;
  locality: string;
}

export type ReferenceReasonCode =
  | "blocked_no_approved_data_class" | "blocked_location_not_recorded" | "database_unavailable" | "database_bad_data" | "cursor_unknown";
export interface ReferenceReason { code: ReferenceReasonCode; text: string }

export type ReferenceAnswer =
  | { status: "available"; rows: ReferenceRowOut[]; nextCursor: string | null }
  | { status: "not_available"; reason: ReferenceReason }
  | { status: "incomplete"; reason: ReferenceReason }
  /** The access log entry could not be written, so nothing is given (the route answers 503 log_unavailable). */
  | { status: "log_unavailable" };

/** One line of the gateway's log: ids, counts and categories only (FR-008, NFR-SEC-L01). */
export interface ReferenceGatewayLogEntry {
  event: "reference.read";
  requestIdentifier: string;
  table: ReferenceTable;
  outcome: string;
  rowCount?: number;
  /** From the start of the request to this line, when the caller says when the request began. */
  elapsedMilliseconds?: number;
}

export interface ReferenceDataGatewayParts {
  database: ReferenceDatabasePort;
  /** Sends one F-008 security event (the outbox in the hub; a recorder in tests). */
  sendSecurityEvent: (event: SecurityEvent) => void | Promise<void>;
  log?: (entry: ReferenceGatewayLogEntry) => void;
  clock?: () => Date;
}

export interface UserReferenceData {
  readPage(table: ReferenceTable, after?: string): Promise<ReferenceAnswer>;
  runQuery(request: NamedQueryRequest): Promise<ReferenceAnswer>;
}

export interface ReferenceDataGateway {
  forUser(caller: ReferenceCaller, requestIdentifier: string): UserReferenceData;
}

/** The table each named query reads. */
const TABLE_OF_QUERY: Record<NamedQueryRequest["name"], ReferenceTable> = { "sites-for-project": "sites", "projects-by-storyline": "projects" };

/** A composite scope is ring-fenced when either of its team scopes is; hub-wide never is (the access model's rule). */
function isRingFenced(scope: string, fenced: readonly string[]): boolean {
  if (scope === "hub-wide") return false;
  if (scope === "network-and-retail-facing") return fenced.includes("network") || fenced.includes("retail-facing");
  return fenced.includes(scope);
}

function reasonOf(code: ReferenceReasonCode, readiness?: ConnectorReadiness): ReferenceReason {
  if (code === "blocked_no_approved_data_class" || code === "blocked_location_not_recorded") return { code, text: readiness?.reasonText ?? "blocked" };
  return { code, text: REFERENCE_REASON_TEXT[code] };
}

const rowOut = (row: ReferenceRow): ReferenceRowOut => ({
  rowId: row.rowId, table: row.table, name: row.name, storyline: row.storyline, retired: row.retired,
  ...(row.projectId === undefined ? {} : { projectId: row.projectId }), locality: row.locality,
});

export function createReferenceDataGateway(parts: ReferenceDataGatewayParts): ReferenceDataGateway {
  const clock = parts.clock ?? (() => new Date());
  const log = parts.log ?? (() => undefined);

  return {
    forUser(caller, requestIdentifier) {
      /** One log line, with how long the request has taken so far (P-05: a page is answered within 1,500 ms for 95%). */
      const note = (entry: ReferenceGatewayLogEntry): void => log({
        ...entry, ...(caller.requestStartedAt === undefined ? {} : { elapsedMilliseconds: Date.now() - caller.requestStartedAt }),
      });
      /** One flow.failed event. Failing to send it never changes the answer. */
      const reportFlowFailed = async (table: ReferenceTable, refusal: string): Promise<void> => {
        try {
          await parts.sendSecurityEvent(buildSecurityEvent({
            time: clock().toISOString(), source: "srih-hub", type: "flow.failed", user: caller.reference, scope: "hub", sensitivity: "general",
            record: { table: "reference_data", id: requestIdentifier }, result: "failed",
            detail: `flowId=${FLOW_ID};step=read;refusal=${refusal};door=reference-read;requestId=${requestIdentifier}`,
          }));
        } catch {
          note({ event: "reference.read", requestIdentifier, table, outcome: "event_send_failed" });
        }
      };

      const notAvailable = (table: ReferenceTable, outcome: string, reason: ReferenceReason): ReferenceAnswer => {
        note({ event: "reference.read", requestIdentifier, table, outcome });
        return { status: "not_available", reason };
      };

      /** What a failed call stands for: the fixed reason of the contract, never the target's words. */
      async function answerForFailure(table: ReferenceTable, failure: ConnectorFailureResult): Promise<ReferenceAnswer> {
        const { category, ruleId } = failure.error;
        if (category === "not_allowed" && ruleId === "OI-01") return notAvailable(table, "blocked", reasonOf("blocked_no_approved_data_class", parts.database.readiness()));
        if (category === "not_allowed" && ruleId === "NFR-ARC-02") return notAvailable(table, "blocked", reasonOf("blocked_location_not_recorded", parts.database.readiness()));
        if (category === "bad_data" && ruleId === "CURSOR-UNKNOWN") {
          note({ event: "reference.read", requestIdentifier, table, outcome: "cursor_unknown" });
          return { status: "incomplete", reason: reasonOf("cursor_unknown") };
        }
        if (category === "bad_data") {
          await reportFlowFailed(table, "database_bad_data");
          return notAvailable(table, "bad_data", reasonOf("database_bad_data"));
        }
        if (ruleId === "BREAKER-OPENED") await reportFlowFailed(table, "breaker_opened");
        return notAvailable(table, category, reasonOf("database_unavailable"));
      }

      /** The hub's own rule on each row, the one access log entry, and the answer. */
      async function answerForPage(table: ReferenceTable, page: ReferencePage): Promise<ReferenceAnswer> {
        const kept: ReferenceRow[] = [];
        for (const row of page.rows) {
          if (canSee(caller.access, row.scope, row.sensitivity)) kept.push(row);
          else caller.onRowRefused?.();
        }
        const fenced = kept.filter((row) => isRingFenced(row.scope, caller.ringFencedScopes)).length;
        if (fenced > 0 && !(await caller.logRingFenced(table, fenced))) {
          note({ event: "reference.read", requestIdentifier, table, outcome: "log_unavailable" });
          return { status: "log_unavailable" };
        }
        note({ event: "reference.read", requestIdentifier, table, outcome: "available", rowCount: kept.length });
        return { status: "available", rows: kept.map(rowOut), nextCursor: page.nextCursor };
      }

      async function answerOf(table: ReferenceTable, call: () => Promise<ConnectorResult<ReferencePage>>): Promise<ReferenceAnswer> {
        // Blocked is answered before anything else is asked, and nothing is sent.
        const readiness = parts.database.readiness();
        if (readiness.state === "blocked") {
          return notAvailable(table, "blocked", reasonOf(readiness.ruleId === "NFR-ARC-02" ? "blocked_location_not_recorded" : "blocked_no_approved_data_class", readiness));
        }
        const result = await call();
        return result.status === "failure" ? answerForFailure(table, result) : answerForPage(table, result.value);
      }

      const context = {
        identity: { kind: "signed-in" as const, reference: caller.reference },
        userToken: caller.token,
        requestContext: { requestIdentifier },
      };

      // The limits are worked out when the database is asked, so time already spent on this request is taken off (P-05).
      const limits = () => referenceCallLimits(caller.requestStartedAt);
      return {
        readPage: (table, after) => answerOf(table, () => parts.database.readReferencePage(context, { table, ...(after === undefined ? {} : { after }) }, limits())),
        runQuery: (request) => answerOf(TABLE_OF_QUERY[request.name], () => parts.database.runNamedQuery(context, request, limits())),
      };
    },
  };
}
