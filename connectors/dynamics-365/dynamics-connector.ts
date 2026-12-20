// CON-19's operations (FR-001, FR-010 to FR-014, FR-016; data-model §2). Every call checks, in this order: the caller is a
// signed-in user; the catalogue records an Australian location; the catalogue approves a data class. Only then does it
// ask Dynamics 365, as that user, for the mapped columns, and pass on the fields whose class is approved. The catalogue is
// read on every call, so a person's change to it is honoured on the next call.
import type { CatalogueEntry } from "../shared/catalogue-entry";
import { recordedLocationIsAustralia } from "../shared/catalogue-entry";
import type { DataverseReadClient, TransportReply } from "../shared/dataverse-read-client";
import {
  connectorFailure, failureForStatus, replyNotContract, asConnectorFailure, type DataverseConnectorFailure, type DataverseOperationRun,
  type DataverseResilience,
} from "../shared/dataverse-kit";
import { loadOpenApiContract, type OpenApiContract } from "../shared/openapi-contract";
import { createPayloadFreeDiagnostic, type ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import { ACCOUNT_SELECT, CONTACT_SELECT, mapAccountRow, mapContactRow, type MappedRow } from "./mapping";
import { createPageTokenStore } from "./page-token";
import {
  DYNAMICS_OPERATIONS, type DynamicsAccount, type DynamicsCallContext, type DynamicsContact, type DynamicsHealth, type DynamicsPage,
  type DynamicsPageRequest, type DynamicsPort,
} from "./port";
import type { DynamicsSettings } from "./settings";

const CONTRACT_PATH = "specs/039-dynamics-365-power-apps/contracts/dynamics-365-webapi.openapi.yaml";
const API = "/api/data/v9.2";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAXIMUM_USER_TOKEN_LENGTH = 8_192;

type DisabledOrBlockedReason = "location_not_approved" | "no_class_approved";

export interface DynamicsOperationParts {
  settings: DynamicsSettings;
  client: DataverseReadClient;
  resilience: DataverseResilience;
  /** The catalogue's entry for SYS-015 now, or the test-only view. Called on every call. */
  catalogueEntry: () => CatalogueEntry;
  diagnostics: (line: ConnectorDiagnostic) => void;
}

/** The two entity sets differ only in these. */
interface EntitySet {
  name: "accounts" | "contacts";
  select: string;
  idColumn: "accountid" | "contactid";
  pageSchema: "AccountPage" | "ContactPage";
  rowSchema: "Account" | "Contact";
  map(row: unknown, approved: readonly string[]): MappedRow<DynamicsAccount | DynamicsContact>;
}

const ACCOUNTS: EntitySet = { name: "accounts", select: ACCOUNT_SELECT, idColumn: "accountid", pageSchema: "AccountPage", rowSchema: "Account", map: mapAccountRow };
const CONTACTS: EntitySet = { name: "contacts", select: CONTACT_SELECT, idColumn: "contactid", pageSchema: "ContactPage", rowSchema: "Contact", map: mapContactRow };

const forbidden = (reason: DisabledOrBlockedReason) => connectorFailure("forbidden", { ruleId: reason, isFinal: true });

export function createDynamicsOperations(parts: DynamicsOperationParts): DynamicsPort {
  const { settings, client, resilience, catalogueEntry, diagnostics } = parts;
  const pageTokens = createPageTokenStore();
  let contract: OpenApiContract | undefined;
  const problemsWith = (schemaName: string, value: unknown) => (contract ??= loadOpenApiContract(CONTRACT_PATH)).validate(schemaName, value);

  /** What the catalogue allows now: the approved classes, or the reason nothing may be asked. */
  function approval(): { approved: readonly string[] } | { blocked: DisabledOrBlockedReason } {
    const entry = catalogueEntry();
    if (!recordedLocationIsAustralia(entry.residency)) return { blocked: "location_not_approved" };
    return entry.dataClasses.length === 0 ? { blocked: "no_class_approved" } : { approved: entry.dataClasses };
  }

  /** One attempt: the reply's status and its fit to the contract decide what comes back. */
  async function attempt(ctx: DynamicsCallContext, path: string, query: Record<string, string> | undefined, schemaName: string, pageSize?: number): Promise<TransportReply> {
    const reply = await client.send({ path, query, accessToken: ctx.userToken, requestIdentifier: ctx.requestContext.requestIdentifier, pageSize });
    if (reply.status !== 200) throw failureForStatus(reply.status, reply.headers["retry-after"]);
    if (problemsWith(schemaName, reply.body).length > 0) throw replyNotContract();
    return reply;
  }

  /** The payload-free trace of one call. */
  function report(operation: string, ctx: DynamicsCallContext, outcome: string, durationMilliseconds: number, retryCount: number, omittedFieldNames: string[] = []) {
    diagnostics(createPayloadFreeDiagnostic({
      target: "CON-19", operation, outcome, durationMilliseconds, retryCount, omittedFieldNames, requestIdentifier: ctx.requestContext.requestIdentifier,
    }));
  }

  /** The checks every data operation passes before any request, then the work, as one result. */
  async function resultOf<T>(
    operation: string, ctx: DynamicsCallContext,
    work: (run: DataverseOperationRun, approved: readonly string[]) => Promise<{ value: T; omittedFieldNames?: string[] }>,
  ): Promise<ConnectorResult<T>> {
    const startedAt = Date.now();
    const run = resilience.startOperation();
    let omitted: string[] = [];
    let result: ConnectorResult<T>;
    try {
      // The user's own token only: a service identity is refused, and no other identity is ever tried (FR-001).
      if (ctx.identity.kind !== "signed-in" || ctx.userToken.length < 1 || ctx.userToken.length > MAXIMUM_USER_TOKEN_LENGTH) throw connectorFailure("unauthorised", { isFinal: true });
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
    report(operation, ctx, result.status === "success" ? "success" : result.error.category, result.durationMilliseconds, result.retryCount, omitted);
    return result;
  }

  async function listPage<T>(
    operation: string, set: EntitySet, ctx: DynamicsCallContext, page: DynamicsPageRequest,
  ): Promise<ConnectorResult<DynamicsPage<T>>> {
    return resultOf(operation, ctx, async (run, approved) => {
      const owner = ctx.identity.reference;
      const size = page.pageSize ?? settings.pageSize;
      if (!Number.isInteger(size) || size < 1 || size > settings.pageSize) throw connectorFailure("bad_data", { ruleId: "page_size_not_allowed", isFinal: true });
      // A token that does not verify is refused before any request (T-PAGE-01).
      const resumed = page.pageToken === undefined ? undefined : pageTokens.redeem(page.pageToken, owner);
      if (page.pageToken !== undefined && resumed === undefined) throw connectorFailure("bad_data", { ruleId: "page_token_invalid", isFinal: true });
      const reply = await run.request(() => resumed
        ? attempt(ctx, resumed.nextPath, undefined, set.pageSchema, size)
        : attempt(ctx, `${API}/${set.name}`, { $select: set.select }, set.pageSchema, size));
      const body = reply.body as { value: Array<Record<string, unknown>>; "@odata.nextLink"?: string };
      const seen = new Set(resumed?.seenIds ?? []);
      const items: T[] = [];
      const omittedFieldNames = new Set<string>();
      for (const row of body.value) {
        const id = String(row[set.idColumn]);
        // An item a target repeats, on this page or an earlier one, is returned once (data-model §7).
        if (seen.has(id)) continue;
        seen.add(id);
        const mapped = set.map(row, decisionClasses(approved));
        mapped.omittedFieldNames.forEach((name) => omittedFieldNames.add(name));
        if (mapped.item !== undefined) items.push(mapped.item as T);
      }
      const link = body["@odata.nextLink"];
      const nextPageToken = link === undefined ? null : pageTokens.issue({ nextPath: client.sameOriginPath(link), owner, seenIds: seen });
      return { value: { items, nextPageToken, omittedFieldNames: [...omittedFieldNames] }, omittedFieldNames: [...omittedFieldNames] };
    });
  }

  async function readOne<T>(operation: string, set: EntitySet, ctx: DynamicsCallContext, id: string): Promise<ConnectorResult<T>> {
    return resultOf(operation, ctx, async (run, approved) => {
      if (!UUID.test(id)) throw connectorFailure("bad_data", { ruleId: "id_not_valid", isFinal: true });
      const reply = await run.request(() => attempt(ctx, `${API}/${set.name}(${id})`, { $select: set.select }, set.rowSchema));
      const mapped = set.map(reply.body, decisionClasses(approved));
      // A record with nothing left to pass on is held back, not shown as an empty one.
      if (mapped.item === undefined) throw forbidden("no_class_approved");
      return { value: mapped.item as T, omittedFieldNames: mapped.omittedFieldNames };
    });
  }

  async function health(ctx?: DynamicsCallContext): Promise<DynamicsHealth> {
    if ("blocked" in approval()) return { state: "unknown", mode: "disabled" };
    if (ctx === undefined || ctx.identity.kind !== "signed-in") return { state: "unknown", mode: settings.mode };
    const startedAt = Date.now();
    let state: DynamicsHealth["state"] = "available";
    let outcome = "success";
    try {
      await resilience.probe(() => attempt(ctx, `${API}/accounts`, { $select: ACCOUNT_SELECT, $top: "1" }, "AccountPage", 1));
    } catch (error) {
      outcome = asConnectorFailure(error).category;
      state = outcome === "timeout" || outcome === "unavailable" ? "unavailable" : "unknown";
    }
    report("health", ctx, outcome, Date.now() - startedAt, 0);
    return { state, mode: settings.mode };
  }

  return {
    listAccounts: (ctx, page) => listPage<DynamicsAccount>("listAccounts", ACCOUNTS, ctx, page),
    readAccount: (ctx, accountId) => readOne<DynamicsAccount>("readAccount", ACCOUNTS, ctx, accountId),
    listContacts: (ctx, page) => listPage<DynamicsContact>("listContacts", CONTACTS, ctx, page),
    readContact: (ctx, contactId) => readOne<DynamicsContact>("readContact", CONTACTS, ctx, contactId),
    health,
    capabilities: () => ({ operations: [...DYNAMICS_OPERATIONS], actsAs: "signed-in user" }),
  };
}

/** The approved classes as the mapping reads them. */
const decisionClasses = (approved: readonly string[]): readonly string[] => approved;
