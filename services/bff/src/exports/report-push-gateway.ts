// The BFF report push gateway (FR-009 to FR-012; contracts/wider-backend-ports.md section 5, sequence S3). It pushes one report as
// the signed-in person, always as a full snapshot: readiness, the report's audience, F-006's export path for each table, the
// two refusals (AUDIENCE-ACCESS, EXPORT-PARTIAL), then CON-26. It adds no HTTP route (a push is started in process), holds no row
// between calls, caches nothing and keeps no queue. Its logs carry ids, counts and categories only. The audience rule lives here
// and in the access model, never in the connector (CF-04).
import type { ReportStatus, ReportingPort } from "../../../../connectors/reporting-tool/port";
import { createFailureResult, type ConnectorFailureResult, type ConnectorResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import type { RefusedRow } from "../../../../connectors/shared/wider-backend";
import { canSee, type UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { buildSecurityEvent } from "../../../../packages/security-domain/src/events/security-event";
import type { SecurityEvent } from "../../../../packages/security-domain/src/ports/records";
import { logExport, readSnapshotForExport, type ExportRead } from "../access/access-exports";
import { createAccessRequest, userAccess, type AccessControlledRecordsDependencies, type AccessRequest } from "../access/access-request";
import { logRefusal } from "../access/refusal-log";
import { factsOf, hiddenFieldsOf, opinionFieldsOf, storeTableOf } from "../access/record-facts";
import type { GatewayUser } from "../documents/documents-gateway";
import { loadReportAudiences, REPORT_AUDIENCES_PATH, type ReportAudienceEntry } from "./report-audiences";

export interface PushOutcome {
  reportId: string;
  datasetId: string;
  pushId: string;
  sentRowCount: number;
  refusedRows: RefusedRow[];
}

/** One line of the gateway's log: ids, counts and categories. Never a row or a field value. */
export interface PushGatewayLogEntry {
  event: "report.push";
  requestIdentifier: string;
  reportId: string;
  pushId: string;
  /** `pushed`, or the rule id or category the push was refused with. */
  outcome: string;
  sentRowCount?: number;
  notExportableInAudienceCount?: number;
}

export interface ReportPushGatewayParts {
  access: AccessControlledRecordsDependencies;
  reporting: ReportingPort;
  /** Sends one F-008 security event (the outbox in the hub; a recorder in tests). */
  sendSecurityEvent: (event: SecurityEvent) => void | Promise<void>;
  log?: (entry: PushGatewayLogEntry) => void;
  clock?: () => Date;
  /** The report audiences setting file. A test points it at another file. */
  audiencesPath?: string;
}

export interface UserReportPushes {
  pushReport(input: { reportId: string; pushId: string }): Promise<ConnectorResult<PushOutcome>>;
  readReportStatus(reportId: string): Promise<ConnectorResult<ReportStatus>>;
}

export interface ReportPushGateway {
  forUser(user: GatewayUser, requestIdentifier: string): UserReportPushes;
}

const FLOW_ID = "report-push";
const PUSH_ID = /^PUSH-[A-Za-z0-9-]{1,60}$/;
const REPORT_ID = /^RPT-[A-Z0-9-]{1,40}$/;

const failure = (operation: string, category: SharedErrorCategory, details: { fieldName?: string; ruleId?: string; retryAfterMilliseconds?: number } = {}): ConnectorFailureResult =>
  createFailureResult({ operation, category, durationMilliseconds: 0, retryCount: 0, ...details });

/** What the audience itself may see: its scopes, each at its highest level, with the one role every report's audience is judged as. */
function audienceAccessOf(report: ReportAudienceEntry): UserAccess {
  return {
    hubUserId: `audience-${report.reportId}`, roles: ["executive"], scopes: report.audience.scopes,
    clearance: Object.fromEntries(report.audience.scopes.map((scope) => [scope, report.audience.highestSensitivity])),
    holdsColumnProfile: false, hubWideClearance: "general", hiddenFields: [],
  };
}

export function createReportPushGateway(parts: ReportPushGatewayParts): ReportPushGateway {
  const clock = parts.clock ?? (() => new Date());
  const log = parts.log ?? (() => undefined);

  return {
    forUser(user, requestIdentifier) {
      const context = () => ({ identity: { kind: "signed-in" as const, reference: user.reference }, userToken: user.token, requestContext: { requestIdentifier } });

      /** One flow.failed event, once. A failure to send it never changes the push's answer. */
      const reportFlowFailed = async (pushId: string, refusal?: string): Promise<void> => {
        try {
          await parts.sendSecurityEvent(buildSecurityEvent({
            time: clock().toISOString(), source: "srih-hub", type: "flow.failed", user: user.reference, scope: "hub", sensitivity: "general",
            record: { table: "report_push", id: pushId }, result: "failed",
            detail: `flowId=${FLOW_ID};step=push${refusal ? `;refusal=${refusal}` : ""}`,
          }));
        } catch {
          log({ event: "report.push", requestIdentifier, reportId: "", pushId, outcome: "event_send_failed" });
        }
      };

      /** The one refusal entry of a push that is refused before any call, written with the service identity. */
      const logRefused = (request: AccessRequest, table: TableName): Promise<boolean> =>
        logRefusal(parts.access, { objectId: user.reference, requestId: requestIdentifier, action: "export", receipt: "action", recordTable: storeTableOf(table) });

      return {
        async pushReport(input) {
          const operation = "pushReport";
          const readiness = parts.reporting.readiness();
          if (readiness.state === "blocked") return failure(operation, "not_allowed", { ruleId: readiness.ruleId });
          if (!user.recordsToken || !user.token) return failure(operation, "unauthorised");
          if (typeof input.pushId !== "string" || !PUSH_ID.test(input.pushId)) return failure(operation, "bad_data", { fieldName: "pushId" });
          if (typeof input.reportId !== "string" || !REPORT_ID.test(input.reportId)) return failure(operation, "bad_data", { fieldName: "reportId" });

          // The setting is read again for every push; a missing or invalid file refuses every push (fail closed).
          const setting = loadReportAudiences(parts.audiencesPath ?? REPORT_AUDIENCES_PATH);
          if (setting.status !== "ok") return failure(operation, "not_allowed");
          const report = setting.reports.find((candidate) => candidate.reportId === input.reportId);
          if (!report) return failure(operation, "not_found");

          const request = createAccessRequest(parts.access, {
            objectId: user.reference, tokenGroups: user.confirmedGroups, requestId: requestIdentifier,
            signedInUser: { reference: user.reference, token: user.recordsToken },
          });
          const access = await userAccess(request);
          const ringFencedScopes = request.settings?.["access.ringFencedScopes"];
          if (ringFencedScopes === undefined) return failure(operation, "not_allowed");

          // 1. May this person see the whole audience? If not: one refusal entry, no call (US3-7).
          const audience = report.audience;
          if (!audience.scopes.every((scope) => canSee(access, scope, audience.highestSensitivity))) {
            log({ event: "report.push", requestIdentifier, reportId: report.reportId, pushId: input.pushId, outcome: "AUDIENCE-ACCESS" });
            if (!(await logRefused(request, report.tables[0]))) return failure(operation, "log_unavailable");
            return failure(operation, "not_allowed", { ruleId: "AUDIENCE-ACCESS" });
          }

          // 2. The whole snapshot of each table, as the person. One failed page ends the push; nothing is sent.
          const reads = {} as Record<"commitment" | "risk", ExportRead>;
          for (const table of report.tables) {
            const read = await readSnapshotForExport(request, table, audience);
            if (read.status === "failure") return failure(operation, read.error.category, { ruleId: read.error.ruleId, retryAfterMilliseconds: read.error.retryAfterMilliseconds });
            reads[table] = read.value;
          }

          // 3. A narrower export right never replaces the report (PF3, N2): any record inside the audience it removes refuses the push.
          const notExportableInAudienceCount = report.tables.reduce((total, table) => total + reads[table].notExportableInAudienceCount, 0);
          if (notExportableInAudienceCount > 0) {
            log({ event: "report.push", requestIdentifier, reportId: report.reportId, pushId: input.pushId, outcome: "EXPORT-PARTIAL", notExportableInAudienceCount });
            if (!(await logRefused(request, report.tables[0]))) return failure(operation, "log_unavailable");
            return failure(operation, "not_allowed", { ruleId: "EXPORT-PARTIAL" });
          }

          // 4. The records in the audience and visible to the person: both must be able to see each one (A-07).
          const audienceAccess = audienceAccessOf(report);
          const inAudience = report.tables.flatMap((table) => reads[table].records.filter(({ record }) => {
            const facts = factsOf(table, record);
            return facts.scope !== undefined && audience.scopes.includes(facts.scope as never) && canSee(audienceAccess, facts.scope, facts.sensitivity);
          }));
          const tablesWithUnreadableOpinion = (["commitment", "risk"] as const).filter((table) => opinionFieldsOf(table).some((field) => hiddenFieldsOf(access, table).includes(field)));

          // 5. The push, even when it is empty. `beforeSend` writes one export entry per table with the whole push's row count, first.
          const sent = await parts.reporting.pushRows(context(), {
            datasetId: report.datasetId, pushId: input.pushId, records: inAudience.map(({ table, record }) => ({ table, record })),
            rules: { ringFencedScopes, tablesWithUnreadableOpinion },
            beforeSend: async (rows) => {
              const ids = new Set(rows.map((row) => row.rowId));
              for (const table of report.tables) {
                const own = inAudience.filter((entry) => entry.table === table && ids.has(entry.record.id)).map(({ record }) => record);
                if (!(await logExport(request, table, own, rows.length))) return false;
              }
              return true;
            },
          });
          if (sent.status === "failure") {
            log({ event: "report.push", requestIdentifier, reportId: report.reportId, pushId: input.pushId, outcome: sent.error.ruleId ?? sent.error.category });
            if (sent.error.category === "bad_data" || sent.error.ruleId === "BREAKER-OPENED") await reportFlowFailed(input.pushId, sent.error.ruleId);
            return failure(operation, sent.error.category, { ruleId: sent.error.ruleId, fieldName: sent.error.fieldName, retryAfterMilliseconds: sent.error.retryAfterMilliseconds });
          }
          log({ event: "report.push", requestIdentifier, reportId: report.reportId, pushId: input.pushId, outcome: "pushed", sentRowCount: sent.value.sentRowCount });
          return {
            status: "success", operation, durationMilliseconds: 0, retryCount: 0,
            value: { reportId: report.reportId, datasetId: report.datasetId, pushId: input.pushId, sentRowCount: sent.value.sentRowCount, refusedRows: sent.value.refusedRows },
          };
        },

        async readReportStatus(reportId) {
          const operation = "readReportStatus";
          const readiness = parts.reporting.readiness();
          if (readiness.state === "blocked") return failure(operation, "not_allowed", { ruleId: readiness.ruleId });
          if (!user.token) return failure(operation, "unauthorised");
          const setting = loadReportAudiences(parts.audiencesPath ?? REPORT_AUDIENCES_PATH);
          if (setting.status !== "ok") return failure(operation, "not_allowed");
          if (!setting.reports.some((candidate) => candidate.reportId === reportId)) return failure(operation, "not_found");
          return parts.reporting.readReportStatus(context(), reportId);
        },
      };
    },
  };
}
