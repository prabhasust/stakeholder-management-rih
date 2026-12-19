// The BFF warehouse load gateway (FR-001 to FR-004, FR-019; contracts/wider-backend-ports.md section 5, sequence S1). It runs
// one load as the signed-in person: readiness, F-006's export path for each table, CON-24, the status read and the
// reconciliation. It adds no HTTP route (a load is started in process), holds no row between calls, caches nothing and
// keeps no queue. Its logs carry ids, counts, hashes and categories only.
import type { WarehousePort, LoadStatus } from "../../../../connectors/data-warehouse/port";
import { createFailureResult, type ConnectorFailureResult, type ConnectorResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import { LOAD_ID_PATTERN, type RefusedRow } from "../../../../connectors/shared/wider-backend";
import type { TableName } from "../../../../packages/canonical-model/types";
import { buildSecurityEvent } from "../../../../packages/security-domain/src/events/security-event";
import type { SecurityEvent } from "../../../../packages/security-domain/src/ports/records";
import { logExport, readChangesForExport, type ExportRead } from "../access/access-exports";
import { createAccessRequest, type AccessControlledRecordsDependencies } from "../access/access-request";
import { hiddenFieldsOf, opinionFieldsOf } from "../access/record-facts";
import type { GatewayUser } from "../documents/documents-gateway";

/** The tables a load carries, in the order they are read and logged. */
export const LOAD_TABLES = ["interaction", "commitment", "risk"] as const satisfies readonly TableName[];
type LoadTable = (typeof LOAD_TABLES)[number];

/** One change token per table (data-model section 2). A table with none is read from the start. */
export type ChangePoint = Partial<Record<LoadTable, string>>;

export interface Reconciliation {
  outcome: "reconciled" | "reconciliation_failed" | "nothing_to_send";
  reportedRowCount?: number;
  reportedChecksum?: string;
}

export interface LoadOutcome {
  loadId: string;
  sentRowCount: number;
  sentChecksum: string;
  refusedRows: RefusedRow[];
  removedCount: number;
  notReadableCount: number;
  notExportableCount: number;
  reconciliation: Reconciliation;
  /** Absent when the reconciliation failed, so the next run reads the same changes again. */
  nextChangePoint?: ChangePoint;
}

/** One line of the gateway's log: ids, counts, hashes and categories. Never a row or a field value. */
export interface LoadGatewayLogEntry {
  event: "warehouse.load.reconciliation" | "warehouse.load";
  requestIdentifier: string;
  loadId: string;
  outcome: string;
  sentRowCount?: number;
  sentChecksum?: string;
  reportedRowCount?: number;
  reportedChecksum?: string;
}

export interface WarehouseLoadGatewayParts {
  access: AccessControlledRecordsDependencies;
  warehouse: WarehousePort;
  /** Sends one F-008 security event (the outbox in the hub; a recorder in tests). */
  sendSecurityEvent: (event: SecurityEvent) => void | Promise<void>;
  log?: (entry: LoadGatewayLogEntry) => void;
  clock?: () => Date;
}

export interface UserWarehouseLoads {
  runLoad(input: { loadId: string; changePoint?: ChangePoint }): Promise<ConnectorResult<LoadOutcome>>;
}

export interface WarehouseLoadGateway {
  forUser(user: GatewayUser, requestIdentifier: string): UserWarehouseLoads;
}

const FLOW_ID = "warehouse-load";
const OPERATION = "runLoad";

const failure = (category: SharedErrorCategory, details: { fieldName?: string; ruleId?: string; retryAfterMilliseconds?: number } = {}): ConnectorFailureResult =>
  createFailureResult({ operation: OPERATION, category, durationMilliseconds: 0, retryCount: 0, ...details });

export function createWarehouseLoadGateway(parts: WarehouseLoadGatewayParts): WarehouseLoadGateway {
  const clock = parts.clock ?? (() => new Date());
  const log = parts.log ?? (() => undefined);

  return {
    forUser(user, requestIdentifier) {
      /** One flow.failed event, once. A failure to send it is never allowed to change the load's answer. */
      const reportFlowFailed = async (loadId: string, step: "reconcile" | "load", refusal?: string): Promise<void> => {
        try {
          await parts.sendSecurityEvent(buildSecurityEvent({
            time: clock().toISOString(), source: "srih-hub", type: "flow.failed", user: user.reference, scope: "hub", sensitivity: "general",
            record: { table: "warehouse_load", id: loadId }, result: "failed",
            detail: `flowId=${FLOW_ID};step=${step}${refusal ? `;refusal=${refusal}` : ""}`,
          }));
        } catch {
          log({ event: "warehouse.load", requestIdentifier, loadId, outcome: "event_send_failed" });
        }
      };

      return {
        async runLoad(input) {
          // 1. Readiness: blocked, nothing is read.
          const readiness = parts.warehouse.readiness();
          if (readiness.state === "blocked") return failure("not_allowed", { ruleId: readiness.ruleId });
          // The record store is asked with the person's own record store token; the warehouse token is never used for it.
          if (!user.recordsToken || !user.token) return failure("unauthorised");
          if (typeof input.loadId !== "string" || !LOAD_ID_PATTERN.test(input.loadId)) return failure("bad_data", { fieldName: "loadId" });

          // 2 and 3. F-006's export path, table by table: the role step for `export`, the change feed, each record read as the person.
          const request = createAccessRequest(parts.access, {
            objectId: user.reference, tokenGroups: user.confirmedGroups, requestId: requestIdentifier,
            signedInUser: { reference: user.reference, token: user.recordsToken },
          });
          const reads = {} as Record<LoadTable, ExportRead>;
          for (const table of LOAD_TABLES) {
            const read = await readChangesForExport(request, table, input.changePoint?.[table]);
            if (read.status === "failure") return failure(read.error.category, { ruleId: read.error.ruleId, retryAfterMilliseconds: read.error.retryAfterMilliseconds });
            reads[table] = read.value;
          }
          const records = LOAD_TABLES.flatMap((table) => reads[table].records);
          const sum = (pick: (read: ExportRead) => number) => LOAD_TABLES.reduce((total, table) => total + pick(reads[table]), 0);
          const notExportableCount = sum((read) => read.notExportableCount);
          // Nothing exportable, and the export right is why: the refusal is the answer (it was logged by the access path).
          if (records.length === 0 && notExportableCount > 0) return failure("not_allowed");

          const access = request.user;
          const ringFencedScopes = request.settings?.["access.ringFencedScopes"];
          // Settings the access path could not read, or no access: nothing is sent (fail closed).
          if (access === undefined || ringFencedScopes === undefined) return failure("not_allowed");
          const tablesWithUnreadableOpinion = LOAD_TABLES.filter((table) => opinionFieldsOf(table).some((field) => hiddenFieldsOf(access, table).includes(field)));

          // 4. The load. `beforeSend` writes one export entry per table with the whole load's row count, before the request.
          const loadTime = clock().toISOString();
          const sent = await parts.warehouse.load(
            { identity: { kind: "signed-in", reference: user.reference }, userToken: user.token, requestContext: { requestIdentifier } },
            {
              loadId: input.loadId, loadTime, records: records.map(({ table, record }) => ({ table, record })),
              rules: { ringFencedScopes, tablesWithUnreadableOpinion },
              beforeSend: async (rows) => {
                const ids = new Set(rows.map((row) => row.sourceRecordId));
                for (const table of LOAD_TABLES) {
                  const own = reads[table].records.filter(({ record }) => ids.has(record.id)).map(({ record }) => record);
                  if (own.length === 0 && reads[table].refusedRest === undefined) continue;
                  if (!(await logExport(request, table, own, rows.length, reads[table].refusedRest))) return false;
                }
                return true;
              },
            },
          );
          if (sent.status === "failure") {
            if (sent.error.ruleId === "BREAKER-OPENED") await reportFlowFailed(input.loadId, "load", "BREAKER-OPENED");
            return failure(sent.error.category, { ruleId: sent.error.ruleId, fieldName: sent.error.fieldName, retryAfterMilliseconds: sent.error.retryAfterMilliseconds });
          }

          const base = {
            loadId: input.loadId, sentRowCount: sent.value.sentRowCount, sentChecksum: sent.value.sentChecksum, refusedRows: sent.value.refusedRows,
            removedCount: sum((read) => read.removedCount), notReadableCount: sum((read) => read.notReadableCount), notExportableCount,
          };
          const nextChangePoint: ChangePoint = Object.fromEntries(LOAD_TABLES.flatMap((table) => (reads[table].nextChangeToken === undefined ? [] : [[table, reads[table].nextChangeToken]])));

          // Nothing was sent: no request was made, so there is nothing to reconcile, and the changes read are done with.
          if (sent.value.sentRowCount === 0) {
            log({ event: "warehouse.load", requestIdentifier, loadId: input.loadId, outcome: "nothing_to_send", sentRowCount: 0 });
            return ok({ ...base, reconciliation: { outcome: "nothing_to_send" }, nextChangePoint });
          }

          // 5. Reconcile: the target's count and checksum against the hub's own (DS-14). A failed status read fails the load.
          const status = await parts.warehouse.readLoadStatus(
            { identity: { kind: "signed-in", reference: user.reference }, userToken: user.token, requestContext: { requestIdentifier } }, input.loadId,
          );
          if (status.status === "failure") {
            await reportFlowFailed(input.loadId, "reconcile");
            return failure(status.error.category, { ruleId: status.error.ruleId, retryAfterMilliseconds: status.error.retryAfterMilliseconds });
          }
          const reconciled = matches(status.value, base.sentRowCount, base.sentChecksum);
          const reconciliation: Reconciliation = {
            outcome: reconciled ? "reconciled" : "reconciliation_failed", reportedRowCount: status.value.rowCount, reportedChecksum: status.value.checksum,
          };
          // 6. The reconciliation line, then the event on a failure.
          log({
            event: "warehouse.load.reconciliation", requestIdentifier, loadId: input.loadId, outcome: reconciliation.outcome,
            sentRowCount: base.sentRowCount, sentChecksum: base.sentChecksum, reportedRowCount: status.value.rowCount, reportedChecksum: status.value.checksum,
          });
          if (!reconciled) {
            await reportFlowFailed(input.loadId, "reconcile");
            return ok({ ...base, reconciliation });
          }
          return ok({ ...base, reconciliation, nextChangePoint });
        },
      };
    },
  };
}

/** `reconciled` only when the target holds the rows the hub sent, every value included (data-model section 3.1). */
const matches = (status: LoadStatus, sentRowCount: number, sentChecksum: string): boolean =>
  status.status === "complete" && status.rowCount === sentRowCount && status.checksum === sentChecksum;

const ok = (value: LoadOutcome): ConnectorResult<LoadOutcome> => ({ status: "success", operation: OPERATION, value, durationMilliseconds: 0, retryCount: 0 });
