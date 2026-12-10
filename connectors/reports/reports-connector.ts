// CON-10, the reports connector (connector specification §3 to §7; contracts/reports-port.md; FR-013, FR-029 to
// FR-034). Three reads, each made with the signed-in viewer's own token and never with any other identity.
// It keeps no row and no reply: every call asks the reporting service again.
// One read goes: refuse a caller who is not a user -> data-class filter -> the call, behind the breaker and the user's
// request limit and with one retry (resilience.ts) -> vendor failure or contract check -> one payload-free diagnostic.
import { filterDataClasses } from "../shared/data-class-filter";
import { createPayloadFreeDiagnostic, createRequestContext, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { parseRetryAfter } from "../shared/retry";
import type { SharedErrorCategory } from "../shared/types";
import { createResilience } from "./resilience";
import type { MapOutcome, ReportRow, ReportsMapping, ReportTable } from "./mapping";
import {
  refusalForCaller, reportsCapabilities, type RefreshStatus, type ReportDetails, type ReportsHealth, type ReportsOperation,
  type ReportsPort, type ReportsUserCaller, type ViewerRows,
} from "./port";
import { queryBodyFor, type PowerBiAttempt, type PowerBiClient, type PowerBiResponse } from "./powerbi-client";
import type { ReportsSettings } from "./settings";
import { vendorFailureOf } from "./vendor-errors";

const TARGET = "SYS-008";

/** The diagnostic of one call: F-002's payload-free fields, the table asked for and how many rows came back. */
export type ReportsDiagnostic = ConnectorDiagnostic & { table: ReportTable | null; rowCount: number };

export interface ReportsConnectorParts {
  settings: ReportsSettings;
  mapping: ReportsMapping;
  client: PowerBiClient;
  /** The names of the extra headers the client sends, so the data-class filter sees them too. */
  extraHeaderNames: readonly string[];
  /** How reachability is checked, chosen by the factory for the mode. */
  healthCheck: { path: string; healthyStatus: number };
  onDiagnostic?: (diagnostic: ReportsDiagnostic) => void;
  /** The time the breaker and the request limit read; the computer's clock unless a test gives another. */
  clock?: () => number;
}

/** What differs between the three reads. */
interface Read<T> {
  operation: ReportsOperation;
  table: ReportTable | null;
  /** The ids and fixed values this call sends besides the request id and the extra headers. */
  outgoingFields: Record<string, unknown>;
  send(attempt: PowerBiAttempt): Promise<PowerBiResponse>;
  /** Checks the reply body against the contract and gives the hub's value. */
  interpret(body: unknown): MapOutcome<T>;
}

export class ReportsConnector implements ReportsPort {
  private readonly send: ReturnType<typeof createResilience>;

  public constructor(private readonly parts: ReportsConnectorParts) {
    this.send = createResilience(parts.settings, parts.clock);
  }

  public capabilities(): ConnectorResult<readonly string[]> {
    return reportsCapabilities();
  }

  public getReportDetails(caller: ReportsUserCaller): Promise<ConnectorResult<ReportDetails>> {
    const { settings, client, mapping } = this.parts;
    return this.read(caller, {
      operation: "getReportDetails",
      table: null,
      outgoingFields: { groupId: settings.workspaceId, reportId: settings.reportId },
      send: (attempt) => client.getReport(attempt),
      interpret: (body) => mapping.mapReport(body),
    });
  }

  public getViewerRows(caller: ReportsUserCaller, table: ReportTable): Promise<ConnectorResult<ViewerRows>> {
    const { client } = this.parts;
    const query = queryBodyFor(table);
    return this.read(caller, {
      operation: "getViewerRows",
      table,
      outgoingFields: { ...this.datasetFields(), "queries[].query": query.queries[0].query, "serializerSettings.includeNulls": true },
      send: (attempt) => client.executeQuery(attempt, table),
      interpret: (body) => this.rowsFrom(table, body),
    });
  }

  public getRefreshStatus(caller: ReportsUserCaller): Promise<ConnectorResult<RefreshStatus>> {
    const { client, mapping } = this.parts;
    return this.read(caller, {
      operation: "getRefreshStatus",
      table: null,
      outgoingFields: { ...this.datasetFields(), $top: 1 },
      send: (attempt) => client.getRefreshHistory(attempt),
      interpret: (body) => mapping.mapRefreshStatus(body),
    });
  }

  public async health(): Promise<ConnectorResult<ReportsHealth>> {
    const startedAt = Date.now();
    const { path, healthyStatus } = this.parts.healthCheck;
    const response = await this.parts.client.checkReachable(path);
    const reachable = response.kind === "reply" && response.status === healthyStatus;
    const result = createSuccessResult<ReportsHealth>({ operation: "health", value: { reachable }, durationMilliseconds: Date.now() - startedAt });
    this.report(result, createRequestContext().requestIdentifier, null, 0);
    return result;
  }

  private datasetFields() {
    return { groupId: this.parts.settings.workspaceId, datasetId: this.parts.settings.datasetId };
  }

  private async read<T>(caller: ReportsUserCaller, read: Read<T>): Promise<ConnectorResult<T>> {
    const refusal = refusalForCaller(read.operation, caller);
    if (refusal) return refusal;

    const startedAt = Date.now();
    let retryCount = 0;
    const failure = (category: SharedErrorCategory, details: { fieldName?: string; omittedFieldNames?: string[]; retryAfterMilliseconds?: number; ruleId?: string } = {}) =>
      createFailureResult({ operation: read.operation, category, durationMilliseconds: Date.now() - startedAt, retryCount, ...details });

    /** The result of a response the service gave: its failure, or the checked value. */
    const resultOf = (response: PowerBiResponse): ConnectorResult<T> => {
      const vendorFailure = vendorFailureOf(response);
      if (vendorFailure) {
        const retryAfterMilliseconds = vendorFailure.retryAfter === undefined ? undefined : parseRetryAfter(vendorFailure.retryAfter, 0);
        return failure(vendorFailure.category, { retryAfterMilliseconds });
      }
      // `vendorFailureOf` gives a failure for everything but a 200 reply.
      const mapped = read.interpret(JSON.parse((response as { body: string }).body));
      return mapped.status === "ok"
        ? createSuccessResult({ operation: read.operation, value: mapped.value, durationMilliseconds: Date.now() - startedAt, retryCount })
        : failure("bad_data", { fieldName: mapped.fieldName });
    };

    let result: ConnectorResult<T>;
    try {
      const omittedFieldNames = this.fieldsNotAllowedOut(read.outgoingFields);
      if (omittedFieldNames.length > 0) {
        result = failure("forbidden", { omittedFieldNames });
      } else {
        const sent = await this.send(caller.hubUserId, () => read.send({ userToken: caller.token, requestIdentifier: caller.requestId }));
        retryCount = sent.retryCount;
        if (sent.kind === "breaker_open") result = failure("unavailable", { ruleId: "breaker_open" });
        else if (sent.kind === "limited") result = failure("throttled", { retryAfterMilliseconds: sent.waitMilliseconds });
        else result = resultOf(sent.response);
      }
    } catch {
      // A body that is not JSON, or anything unexpected: bad data, and no text from it is passed on.
      result = failure("bad_data");
    }
    const rowCount = result.status === "success" && read.table !== null ? (result.value as ViewerRows).rows.length : 0;
    this.report(result, caller.requestId, read.table, rowCount);
    return result;
  }

  /** The table's rows under the hub's names; a row sent twice is kept once (FR-030). */
  private rowsFrom(table: ReportTable, body: unknown): MapOutcome<ViewerRows> {
    const { mapping, settings } = this.parts;
    const reply = mapping.mapQueryReply(body);
    if (reply.status !== "ok") return reply;
    // Over the limit the whole reply is refused: a cut reply would give wrong figures.
    if (reply.value.length > settings.maxRows) return { status: "bad_data", fieldName: table };

    const columns = mapping.columnsOf(table);
    const distinct = new Map<string, ReportRow>();
    for (const vendorRow of reply.value) {
      const row = mapping.mapRow(table, vendorRow);
      if (row.status !== "ok") return row;
      distinct.set(JSON.stringify(columns.map((column) => row.value[column])), row.value);
    }
    return { status: "ok", value: { table, rows: [...distinct.values()] } };
  }

  /**
   * F-002's filter runs before every send (connector specification §5). Each field's class comes from the contract.
   * A field it would drop, or a location that is not Australia, stops the whole call.
   */
  private fieldsNotAllowedOut(outgoingFields: Record<string, unknown>): string[] {
    const { settings, mapping, extraHeaderNames } = this.parts;
    const filtered = filterDataClasses({
      value: {
        ...outgoingFields,
        "x-ms-client-request-id": "request id",
        ...Object.fromEntries(extraHeaderNames.map((name) => [name, "header"])),
      },
      approvedDataClasses: { ...mapping.outgoingDataClasses },
      targetApprovedDataClasses: [...settings.approvedDataClasses],
      processingLocation: settings.processingLocation === "Australia" ? "Australia" : undefined,
    });
    return filtered.omittedFieldNames;
  }

  /** One diagnostic per call: names and numbers only, never a row, a token or a vendor message. */
  private report(result: ConnectorResult<unknown>, requestIdentifier: string, table: ReportTable | null, rowCount: number): void {
    this.parts.onDiagnostic?.({
      ...createPayloadFreeDiagnostic({
        target: TARGET, operation: result.operation, outcome: result.status === "success" ? "success" : result.error.category,
        durationMilliseconds: result.durationMilliseconds, retryCount: result.retryCount,
        omittedFieldNames: result.status === "failure" ? result.error.omittedFieldNames : [],
        requestIdentifier,
      }),
      table,
      rowCount,
    });
  }
}
