// F-027: how a test calls the reports mock (SYS-008), the way CON-10 will: HTTPS, the viewer's mock token, the run
// credential and a request id. The same helpers work for the mock started alone and for the one in the started system.
// The contract check here is written apart from the mock and the connector, so it is an independent reading of the
// vendor contract with undeclared properties refused (T-CTR-03).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { REPORTS_SEED_IDS } from "../../data/synthetic/reports-seed";
import { createReportsMock, type ReportsMock, type ReportsMockOptions } from "../../mocks/reports/server";
import { createStandaloneIdentity, type ReportsIdentity } from "../../mocks/reports/tokens";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { sendToMock, type MockReply } from "./assistant-mock-harness";

export const VENDOR_CONTRACT = "specs/027-dashboards-and-role-based/contracts/reports-powerbi.openapi.yaml";

const GROUP_PATH = `/v1.0/myorg/groups/${REPORTS_SEED_IDS.groupId}`;
export const REPORT_PATH = `${GROUP_PATH}/reports/${REPORTS_SEED_IDS.reportId}`;
export const QUERIES_PATH = `${GROUP_PATH}/datasets/${REPORTS_SEED_IDS.datasetId}/executeQueries`;
export const REFRESHES_PATH = `${GROUP_PATH}/datasets/${REPORTS_SEED_IDS.datasetId}/refreshes?$top=1`;

/** What a call to a reports mock needs, whether it runs alone or in the started system. */
export interface ReportsTarget {
  url: string;
  certificatePem: string;
  runCredential: string;
  tokenFor(hubUserId: string): string;
}

export interface CallOptions {
  /** The viewer whose token is sent; no token when neither this nor `token` is given. */
  viewer?: string;
  token?: string;
  /** Default: the target's. `null` sends none. */
  runCredential?: string | null;
  requestId?: string | null;
  body?: unknown;
}

/** The parts of a reply body the tests read; which of them are there depends on the route. */
export interface ReportsReplyBody {
  results: Array<{ tables: Array<{ rows: Array<Record<string, string | number | null>> }> }>;
  value: Array<{ status: string; endTime: string }>;
  requests: unknown[];
  rowRules: unknown[];
  [field: string]: unknown;
}

export interface ReportsReply extends MockReply {
  json: ReportsReplyBody;
}

export async function callReports(target: ReportsTarget, method: string, path: string, options: CallOptions = {}): Promise<ReportsReply> {
  const token = options.token ?? (options.viewer === undefined ? undefined : target.tokenFor(options.viewer));
  const runCredential = options.runCredential === undefined ? target.runCredential : options.runCredential;
  const requestId = options.requestId === undefined ? randomUUID() : options.requestId;
  const reply = await sendToMock(target, method, path, {
    ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
    ...(runCredential === null ? {} : { "x-srih-mock-run": runCredential }),
    ...(requestId === null ? {} : { "x-ms-client-request-id": requestId }),
  }, options.body);
  let json: unknown;
  try {
    json = JSON.parse(reply.text);
  } catch {
    json = undefined;
  }
  return { ...reply, json: json as ReportsReplyBody };
}

export const queryBody = (table: string) => ({ queries: [{ query: `EVALUATE '${table}'` }], serializerSettings: { includeNulls: true } });

export function queryRows(target: ReportsTarget, table: string, options: CallOptions): Promise<ReportsReply> {
  return callReports(target, "POST", QUERIES_PATH, { ...options, body: queryBody(table) });
}

/** The rows of an executeQueries reply. */
export const rowsOf = (reply: ReportsReply): Array<Record<string, string | number | null>> => reply.json.results[0].tables[0].rows;

// ----- the contract check -----

type Schema = Record<string, unknown>;
let contract: { components: Record<string, Schema> } | undefined;
const checks = new Map<string, (value: unknown) => string[]>();

/** A copy of a schema in which every object that lists its properties allows no other property. */
function closed(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(closed);
  if (!schema || typeof schema !== "object") return schema;
  const copy: Schema = Object.fromEntries(Object.entries(schema as Schema).map(([key, value]) => [key, closed(value)]));
  if (copy.properties) copy.additionalProperties = false;
  return copy;
}

/**
 * The two vendor fields mock-specification.md "Routes" says the mock also sends on a report; the contract accepts and
 * the hub drops them. Every other undeclared property is refused.
 */
function withVendorReportFields(components: Record<string, Schema>): void {
  const report = (components.schemas.Report as { properties: Schema }).properties;
  report.webUrl = { type: "string" };
  report.embedUrl = { type: "string" };
}

/** Why `value` does not fit `#/components/<section>/<name>` of the vendor contract; empty when it fits. */
export function contractProblems(section: "schemas" | "x-dataset", name: string, value: unknown): string[] {
  const key = `${section}/${name}`;
  let check = checks.get(key);
  if (!check) {
    if (!contract) {
      const document = parse(readFileSync(VENDOR_CONTRACT, "utf8")) as { components: Record<string, Schema> };
      contract = { components: closed(document.components) as Record<string, Schema> };
      // `closed` treats a map of schemas by name as a plain object, so the maps themselves are left open.
      withVendorReportFields(contract.components);
    }
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    ajv.addSchema({ $id: "contract", components: contract.components });
    const validate = ajv.getSchema(`contract#/components/${key}`)!;
    check = (candidate) => (validate(candidate) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message ?? ""}`));
    checks.set(key, check);
  }
  return check(value);
}

// ----- the mock on its own -----

export interface RunningReportsMock extends ReportsTarget {
  mock: ReportsMock;
  manager: MockRunManager;
  identity: ReportsIdentity;
  runId: string;
  close(): Promise<void>;
}

/** Starts the reports mock alone on a free port, with a stand-in identity of its own and one run. */
export async function startReportsMockAlone(options: Partial<ReportsMockOptions> & { simulationNow?: Date } = {}): Promise<RunningReportsMock> {
  const manager = options.manager ?? new MockRunManager();
  const identity = options.identity ?? createStandaloneIdentity();
  const mock = createReportsMock({ ...options, manager, identity });
  const { runId, runCredential } = mock.createRun(options.simulationNow);
  const listening = await mock.listen(0);
  return {
    mock, manager, identity, runId, runCredential, url: listening.url, certificatePem: listening.certificatePem, close: listening.close,
    tokenFor: (hubUserId) => identity.issueToken(hubUserId),
  };
}
