// CON-21's operations (FR-007, FR-008, FR-010 to FR-014, FR-016, FR-018; data-model §2). Every call checks, in this order:
// the catalogue records an Australian location; the catalogue approves a data class. Only then does it take its own
// service token and read the mapped columns with GET, and hand on each submission once. The catalogue is read on every
// call, so a person's change to it is honoured on the next call. A user's token is never used (ADR-F039-02).
import { randomUUID } from "node:crypto";
import type { CatalogueEntry } from "../shared/catalogue-entry";
import { recordedLocationIsAustralia } from "../shared/catalogue-entry";
import type { DataverseReadClient, TransportReply } from "../shared/dataverse-read-client";
import {
  asConnectorFailure, connectorFailure, failureForStatus, replyNotContract, type DataverseConnectorFailure, type DataverseOperationRun,
  type DataverseResilience,
} from "../shared/dataverse-kit";
import { loadOpenApiContract, type OpenApiContract } from "../shared/openapi-contract";
import { createPayloadFreeDiagnostic, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import type { SharedErrorCategory } from "../shared/types";
import { createReadAccumulator } from "./exactly-once";
import { mapSubmissionRow, SUBMISSION_ORDER, SUBMISSION_SELECT } from "./mapping";
import {
  PORTAL_OPERATIONS, type HandedOnSubmissions, type PortalCallContext, type PortalHealth, type PortalSubmission, type PortalSubmissionsPort,
  type SubmissionReadResult,
} from "./port";
import type { ServiceTokenSource } from "./service-token";
import type { PortalSettings } from "./settings";

const CONTRACT_PATH = "specs/039-dynamics-365-power-apps/contracts/power-pages-submissions.openapi.yaml";
const API = "/api/data/v9.2";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type BlockedReason = "location_not_approved" | "no_class_approved";

export interface PortalOperationParts {
  settings: PortalSettings;
  client: DataverseReadClient;
  resilience: DataverseResilience;
  /** CON-21's own token. Called for each attempt; the source keeps it until just before it ends. */
  tokenSource: ServiceTokenSource;
  /** The catalogue's entry for SYS-019 now, or the test-only view. Called on every call. */
  catalogueEntry: () => CatalogueEntry;
  diagnostics: (line: ConnectorDiagnostic) => void;
}

const forbidden = (reason: BlockedReason) => connectorFailure("forbidden", { ruleId: reason, isFinal: true });

export function createPortalOperations(parts: PortalOperationParts): PortalSubmissionsPort {
  const { settings, client, resilience, tokenSource, catalogueEntry, diagnostics } = parts;
  let contract: OpenApiContract | undefined;
  const problemsWith = (schemaName: string, value: unknown) => (contract ??= loadOpenApiContract(CONTRACT_PATH)).validate(schemaName, value);
  const entitySetPath = `${API}/${settings.submissionEntitySet}`;

  /** What the catalogue allows now: the approved classes, or the reason nothing may be asked. */
  function approval(): { approved: readonly string[] } | { blocked: BlockedReason } {
    const entry = catalogueEntry();
    if (!recordedLocationIsAustralia(entry.residency)) return { blocked: "location_not_approved" };
    return entry.dataClasses.length === 0 ? { blocked: "no_class_approved" } : { approved: entry.dataClasses };
  }

  /** One attempt, under CON-21's own token. The status decides what the reply means; the body is checked by the caller. */
  async function attempt(requestIdentifier: string, path: string, query: Record<string, string> | undefined, pageSize?: number): Promise<TransportReply> {
    const accessToken = await tokenSource();
    const reply = await client.send({ path, query, accessToken, requestIdentifier, pageSize });
    if (reply.status !== 200) throw failureForStatus(reply.status, reply.headers["retry-after"]);
    return reply;
  }

  /** A page is an object with a `value` array; each row is judged apart, so one bad item does not lose the page. */
  function pageOf(body: unknown): { rows: unknown[]; nextLink?: string } {
    const page = body as { value?: unknown; "@odata.nextLink"?: unknown } | null | undefined;
    if (!Array.isArray(page?.value) || (page["@odata.nextLink"] !== undefined && typeof page["@odata.nextLink"] !== "string")) throw replyNotContract();
    return { rows: page.value, nextLink: page["@odata.nextLink"] as string | undefined };
  }

  function report(operation: string, ctx: PortalCallContext | undefined, requestIdentifier: string, outcome: string, startedAt: number, retryCount: number, omittedFieldNames: string[] = []) {
    diagnostics(createPayloadFreeDiagnostic({
      target: "CON-21", operation, outcome, durationMilliseconds: Date.now() - startedAt, retryCount, omittedFieldNames, requestIdentifier,
      correlationIdentifier: ctx?.requestContext.correlationIdentifier,
    }));
  }

  /** The checks every data operation passes before any request, then the work, as one result. */
  async function resultOf<T>(
    operation: string, ctx: PortalCallContext,
    work: (run: DataverseOperationRun, approved: readonly string[]) => Promise<{ value: T; omittedFieldNames?: string[] }>,
  ): Promise<ConnectorResult<T>> {
    const startedAt = Date.now();
    const run = resilience.startOperation();
    let omitted: string[] = [];
    let result: ConnectorResult<T>;
    try {
      const decision = approval();
      if ("blocked" in decision) throw forbidden(decision.blocked);
      const done = await work(run, decision.approved);
      omitted = done.omittedFieldNames ?? [];
      result = createSuccessResult({ operation, value: done.value, durationMilliseconds: Date.now() - startedAt, retryCount: run.retries() });
    } catch (error) {
      const failure: DataverseConnectorFailure = asConnectorFailure(error);
      const failed = createFailureResult({
        operation, category: failure.category, retryAfterMilliseconds: failure.retryAfterMilliseconds, ruleId: failure.ruleId,
        durationMilliseconds: Date.now() - startedAt, retryCount: run.retries(),
      });
      // F-002 marks every `unavailable` as worth another try; a final one must not be.
      result = failure.isFinal ? { ...failed, error: { ...failed.error, retryable: false } } : failed;
    }
    report(operation, ctx, ctx.requestContext.requestIdentifier, result.status === "success" ? "success" : result.error.category, startedAt, result.retryCount, omitted);
    return result;
  }

  async function readNewSubmissions(ctx: PortalCallContext, handedOn: HandedOnSubmissions): Promise<ConnectorResult<SubmissionReadResult>> {
    return resultOf("readNewSubmissions", ctx, async (run, approved) => {
      const requestIdentifier = ctx.requestContext.requestIdentifier;
      const accumulator = createReadAccumulator(handedOn, approved, (row) => problemsWith("Submission", row).length);
      let path = entitySetPath;
      let query: Record<string, string> | undefined = { $select: SUBMISSION_SELECT, $orderby: SUBMISSION_ORDER };
      for (let pages = 1; ; pages += 1) {
        let next: string | undefined;
        try {
          if (pages > settings.maxPages) throw connectorFailure("bad_data", { ruleId: "too_many_pages", isFinal: true });
          const thisPath = path;
          const thisQuery = query;
          const reply = await run.request(() => attempt(requestIdentifier, thisPath, thisQuery));
          const page = pageOf(reply.body);
          accumulator.addPage(page.rows);
          next = page.nextLink === undefined ? undefined : client.sameOriginPath(page.nextLink);
        } catch (error) {
          // The first page failing is the failure itself. After that, what was read is kept and handed on, and the next
          // read gives the rest (research R-09).
          if (pages === 1) throw error;
          const cause: SharedErrorCategory = asConnectorFailure(error).category;
          return { value: accumulator.finish(cause), omittedFieldNames: accumulator.omittedFieldNames() };
        }
        if (next === undefined) return { value: accumulator.finish(null), omittedFieldNames: accumulator.omittedFieldNames() };
        path = next;
        query = undefined;
      }
    });
  }

  async function readSubmission(ctx: PortalCallContext, submissionId: string): Promise<ConnectorResult<PortalSubmission>> {
    return resultOf("readSubmission", ctx, async (run, approved) => {
      if (!UUID.test(submissionId)) throw connectorFailure("bad_data", { ruleId: "id_not_valid", isFinal: true });
      const reply = await run.request(async () => {
        const answer = await attempt(ctx.requestContext.requestIdentifier, `${entitySetPath}(${submissionId})`, { $select: SUBMISSION_SELECT });
        if (problemsWith("Submission", answer.body).length > 0) throw replyNotContract();
        return answer;
      });
      const mapped = mapSubmissionRow(reply.body, approved);
      // A submission with nothing left to pass on is held back, not shown as an empty one.
      if (mapped.item === undefined) throw forbidden("no_class_approved");
      return { value: mapped.item, omittedFieldNames: mapped.omittedFieldNames };
    });
  }

  async function health(ctx?: PortalCallContext): Promise<PortalHealth> {
    if ("blocked" in approval()) return { state: "unknown", mode: "disabled" };
    const requestIdentifier = ctx?.requestContext.requestIdentifier ?? randomUUID();
    const startedAt = Date.now();
    let state: PortalHealth["state"] = "available";
    let outcome = "success";
    try {
      await resilience.probe(() => attempt(requestIdentifier, entitySetPath, { $select: SUBMISSION_SELECT, $orderby: SUBMISSION_ORDER }, 1));
    } catch (error) {
      outcome = asConnectorFailure(error).category;
      state = outcome === "timeout" || outcome === "unavailable" ? "unavailable" : "unknown";
    }
    report("health", ctx, requestIdentifier, outcome, startedAt, 0);
    return { state, mode: settings.mode };
  }

  return {
    readNewSubmissions,
    readSubmission,
    health,
    capabilities: () => ({ operations: [...PORTAL_OPERATIONS], actsAs: "service" }),
  };
}
