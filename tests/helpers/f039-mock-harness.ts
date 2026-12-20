// F-039: how a test calls the Dynamics 365 mock (SYS-015) the way CON-19 will: HTTPS, the user's mock token, a request
// id and the OData version header. The contract check is written apart from the mock and the connector, so it is an
// independent reading of the contract with undeclared properties refused (T-CTR-01, T-CTR-02).
import { randomUUID } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { parse } from "yaml";
import { SigningKeys } from "../../mocks/identity/signing-keys";
import { createDynamicsMock, type DynamicsMock, type DynamicsMockOptions } from "../../mocks/dynamics-365/server";
import { DYNAMICS_AUDIENCE, type DynamicsIdentity } from "../../mocks/dynamics-365/tokens";
import { createPortalMock, type PortalMock, type PortalMockOptions } from "../../mocks/power-pages/server";
import { PORTAL_AUDIENCE, PORTAL_READER_CLIENT_ID } from "../../mocks/power-pages/tokens";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { sendToMock, type MockReply } from "./assistant-mock-harness";

export const DYNAMICS_CONTRACT = "specs/039-dynamics-365-power-apps/contracts/dynamics-365-webapi.openapi.yaml";
export const PORTAL_CONTRACT = "specs/039-dynamics-365-power-apps/contracts/power-pages-submissions.openapi.yaml";
export const ACCOUNT_SELECT = "accountid,name,websiteurl,address1_city";
export const CONTACT_SELECT = "contactid,fullname,jobtitle,emailaddress1,telephone1,_parentcustomerid_value";
export const ACCOUNTS_PATH = `/api/data/v9.2/accounts?$select=${ACCOUNT_SELECT}`;
export const CONTACTS_PATH = `/api/data/v9.2/contacts?$select=${CONTACT_SELECT}`;
const HUB_TENANT = "evo-sim" as const;
const SEED_FILE = "sys-015.json";

/** The made-up identity of a test: its own keys, signing user tokens, application tokens and tokens of a stranger. */
export interface StandaloneIdentity extends DynamicsIdentity {
  userToken(hubUserId: string, audience?: string, lifetimeSeconds?: number): string;
  appToken(clientId: string, audience?: string): string;
  /** A token signed by keys the mock does not trust, otherwise like a user token. */
  foreignToken(hubUserId: string): string;
}

export function createStandaloneIdentity(): StandaloneIdentity {
  const keys = new SigningKeys();
  const strangerKeys = new SigningKeys();
  const tenantId = randomUUID();
  const issuer = `https://127.0.0.1/runs/standalone-${randomUUID()}/${HUB_TENANT}/v2.0`;
  const now = () => Math.floor(Date.now() / 1000);
  const claimsFor = (extra: Record<string, unknown>) => ({
    iss: issuer, aud: DYNAMICS_AUDIENCE, tid: tenantId, ver: "2.0", simulated: true, iat: now(), nbf: now(), exp: now() + 3600, ...extra,
  });
  return {
    trust: () => ({ issuer, tenantId, publicKeys: keys.publicKeys(HUB_TENANT) }),
    userToken: (hubUserId, audience = DYNAMICS_AUDIENCE, lifetimeSeconds = 3600) => keys.sign(HUB_TENANT, claimsFor({
      aud: audience, oid: hubUserId, sub: hubUserId, scp: "user_impersonation",
      // A negative lifetime is a token that has already expired, but is still well formed.
      exp: now() + lifetimeSeconds, iat: Math.min(now(), now() + lifetimeSeconds - 60), nbf: Math.min(now(), now() + lifetimeSeconds - 60),
    })),
    appToken: (clientId, audience = DYNAMICS_AUDIENCE) => keys.sign(HUB_TENANT, claimsFor({ aud: audience, oid: clientId, sub: clientId, appid: clientId, idtyp: "app" })),
    foreignToken: (hubUserId) => strangerKeys.sign(HUB_TENANT, claimsFor({ oid: hubUserId, sub: hubUserId })),
  };
}

/** A token that looks like a real one: three parts, a key id that is not a mock key, no mock marker. */
export function realLookingToken(): string {
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${part({ alg: "RS256", typ: "JWT", kid: "2ZQpJ3UpbjAYXYGaXEJl8lV0TOI" })}.${part({ iss: "https://sts.windows.net/x/", oid: "x" })}.c2lnbmF0dXJl`;
}

/** What a call to the Dynamics 365 mock needs. */
export interface DynamicsTarget {
  url: string;
  certificatePem: string;
}

export interface CallOptions {
  token?: string;
  requestId?: string | null;
  odataVersion?: string | null;
  prefer?: string;
}

export interface DynamicsReply extends MockReply {
  json: Record<string, unknown> & { value?: Array<Record<string, unknown>>; error?: { code: string; message: string } };
}

/** One call, a GET unless said otherwise. `path` may be a whole link given in `@odata.nextLink`. */
export async function callDynamics(target: DynamicsTarget, path: string, options: CallOptions = {}, method = "GET"): Promise<DynamicsReply> {
  const requestId = options.requestId === undefined ? randomUUID() : options.requestId;
  const odataVersion = options.odataVersion === undefined ? "4.0" : options.odataVersion;
  const relative = path.startsWith("https://") ? path.slice(target.url.length) : path;
  const reply = await sendToMock(target, method, relative, {
    ...(options.token === undefined ? {} : { authorization: `Bearer ${options.token}` }),
    ...(requestId === null ? {} : { "x-ms-client-request-id": requestId }),
    ...(odataVersion === null ? {} : { "odata-version": odataVersion }),
    ...(options.prefer === undefined ? {} : { prefer: options.prefer }),
  });
  let json: unknown;
  try {
    json = JSON.parse(reply.text);
  } catch {
    json = undefined;
  }
  return { ...reply, json: json as DynamicsReply["json"] };
}

/** Every record of a list the viewer may see, following `@odata.nextLink` to the end. */
export async function readEveryPage(target: DynamicsTarget, firstPath: string, options: CallOptions): Promise<Array<Record<string, unknown>>> {
  const found: Array<Record<string, unknown>> = [];
  let next: string | undefined = firstPath;
  for (let pages = 0; next !== undefined && pages < 100; pages += 1) {
    const reply: DynamicsReply = await callDynamics(target, next, options);
    if (reply.status !== 200) throw new Error(`A page gave ${reply.status}`);
    found.push(...(reply.json.value ?? []));
    next = reply.json["@odata.nextLink"] as string | undefined;
  }
  return found;
}

// ----- the contract check -----

type Schema = Record<string, unknown>;
const checks = new Map<string, (value: unknown) => string[]>();

/** A copy of a schema in which every object that lists its properties allows no other property. */
function closed(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(closed);
  if (!schema || typeof schema !== "object") return schema;
  const copy: Schema = Object.fromEntries(Object.entries(schema as Schema).map(([key, value]) => [key, closed(value)]));
  if (copy.properties) copy.additionalProperties = false;
  return copy;
}

/** Why `value` does not fit `#/components/schemas/<name>` of a contract file; empty when it fits. */
export function contractProblems(contractPath: string, name: string, value: unknown): string[] {
  const key = `${contractPath}#${name}`;
  let check = checks.get(key);
  if (!check) {
    const document = parse(readFileSync(contractPath, "utf8")) as { components: { schemas: Record<string, Schema> } };
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    ajv.addSchema({ $id: "contract", components: { schemas: closed(document.components.schemas) } });
    const validate = ajv.getSchema(`contract#/components/schemas/${name}`)!;
    check = (candidate) => (validate(candidate) ? [] : (validate.errors ?? []).map((error) => `${error.instancePath || "/"} ${error.message ?? ""}`));
    checks.set(key, check);
  }
  return check(value);
}

// ----- the mock on its own -----

export interface RunningDynamicsMock extends DynamicsTarget {
  mock: DynamicsMock;
  manager: MockRunManager;
  identity: StandaloneIdentity;
  runId: string;
  close(): Promise<void>;
}

/** Starts the Dynamics 365 mock alone on a free port, with a stand-in identity of its own and one run. */
export async function startDynamicsMockAlone(options: Partial<DynamicsMockOptions> & { identity?: StandaloneIdentity } = {}): Promise<RunningDynamicsMock> {
  const manager = options.manager ?? new MockRunManager();
  const identity = options.identity ?? createStandaloneIdentity();
  const mock = createDynamicsMock({ ...options, manager, identity });
  const { runId } = mock.createRun();
  const listening = await mock.listen(0);
  return { mock, manager, identity, runId, url: listening.url, certificatePem: listening.certificatePem, close: listening.close };
}

/** The seeds folder with `sys-015.json` copied and changed by `edit`: the real seed is never touched. */
export function seedsFolderWithEdit(edit: (seed: { packVersion?: string; records: Array<Record<string, unknown>> }) => void, seedFile = SEED_FILE): string {
  const folder = mkdtempSync(join(tmpdir(), "f039-seeds-"));
  cpSync("data/synthetic/seeds", folder, { recursive: true });
  const path = join(folder, seedFile);
  const seed = JSON.parse(readFileSync(path, "utf8")) as { packVersion?: string; records: Array<Record<string, unknown>> };
  edit(seed);
  writeFileSync(path, JSON.stringify(seed));
  return folder;
}

// ----- the portal site mock on its own -----

export const SUBMISSIONS_PATH = "/api/data/v9.2/srih_consultationsubmissions";
export const SUBMISSION_SELECT = "srih_consultationsubmissionid,srih_consultationreference,srih_submittername,srih_submissiontext,createdon";
export const SUBMISSION_ORDER = "createdon asc,srih_consultationsubmissionid asc";
export const LIST_SUBMISSIONS = `${SUBMISSIONS_PATH}?$select=${SUBMISSION_SELECT}&$orderby=${SUBMISSION_ORDER}`;

export interface RunningPortalMock extends DynamicsTarget {
  mock: PortalMock;
  manager: MockRunManager;
  identity: StandaloneIdentity;
  runId: string;
  /** CON-21's own token: the app token of its client for the portal audience. */
  readerToken(): string;
  close(): Promise<void>;
}

/** Starts the portal site mock alone on a free port, with a stand-in identity of its own and one run. */
export async function startPortalMockAlone(options: Partial<PortalMockOptions> & { identity?: StandaloneIdentity; simulationNow?: Date } = {}): Promise<RunningPortalMock> {
  const manager = options.manager ?? new MockRunManager();
  const identity = options.identity ?? createStandaloneIdentity();
  const mock = createPortalMock({ ...options, manager, identity });
  const { runId } = mock.createRun({ simulationNow: options.simulationNow });
  const listening = await mock.listen(0);
  return {
    mock, manager, identity, runId, url: listening.url, certificatePem: listening.certificatePem, close: listening.close,
    readerToken: () => identity.appToken(PORTAL_READER_CLIENT_ID, PORTAL_AUDIENCE),
  };
}
