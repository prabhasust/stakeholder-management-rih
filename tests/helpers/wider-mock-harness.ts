// F-042: how a test calls one of the three wider-backend mocks (warehouse, database, reporting), the way its connector will:
// HTTPS, a person's mock token for that target's audience and a request id. The seed rows are read here as test INPUT; what a
// test expects always comes from the answer key (P10).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createWarehouseMock, type WarehouseMock } from "../../mocks/data-warehouse/server";
import { createDatabaseMock, type DatabaseMock } from "../../mocks/reference-database/server";
import { createReportingMock, type ReportingMock } from "../../mocks/reporting-tool/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import type { TargetName } from "../../mocks/shared/person-token";
import { createStandaloneWiderIdentity, type WiderIdentity } from "../../mocks/shared/wider-identity";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { sendToMock } from "./assistant-mock-harness";

/** What a call to a wider-backend mock needs, whether it runs alone or in the started system. */
export interface WiderTarget {
  url: string;
  certificatePem: string;
  runCredential: string;
  identity: WiderIdentity;
  target: TargetName;
}

export interface WiderCallOptions {
  /** The seeded hub user whose token is sent. */
  person?: string;
  token?: string;
  /** Default: the target's. `null` sends none. */
  runCredential?: string | null;
  requestId?: string | null;
  body?: unknown;
  headers?: Record<string, string>;
}

export interface WiderReply {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  text: string;
  // The tests read reply fields by path; each one is checked against the contract in its own test.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: any;
}

export async function callWider(target: WiderTarget, method: string, path: string, options: WiderCallOptions = {}): Promise<WiderReply> {
  const token = options.token ?? (options.person === undefined ? undefined : target.identity.tokenFor(options.person, target.target));
  const runCredential = options.runCredential === undefined ? target.runCredential : options.runCredential;
  const requestId = options.requestId === undefined ? randomUUID() : options.requestId;
  const reply = await sendToMock(target, method, path, {
    ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
    ...(runCredential === null ? {} : { "x-srih-mock-run": runCredential }),
    ...(requestId === null ? {} : { "x-ms-client-request-id": requestId }),
    ...options.headers,
  }, options.body);
  let json: unknown;
  try {
    json = JSON.parse(reply.text);
  } catch {
    json = undefined;
  }
  return { ...reply, json };
}

/** A seeded hub user who holds a hub role, by the persona key of the seeded users file. */
export function someSeededPerson(): string {
  const user = seededUsers().find((candidate) => candidate.roles.length > 0);
  if (!user) throw new Error("No seeded hub user holds a role.");
  return user.hubUserId;
}

/** A seeded hub user who holds no hub role, or undefined when the pack has none. */
export function personWithNoRole(): string | undefined {
  return seededUsers().find((candidate) => candidate.roles.length === 0)?.hubUserId;
}

export interface StartedWarehouseMock {
  mock: WarehouseMock;
  manager: MockRunManager;
  target: WiderTarget;
  runId: string;
  close(): Promise<void>;
}

export async function startWarehouseMock(options: { seedsFolder?: string; simulationNow?: Date; slowDelayMilliseconds?: number; retryAfterSeconds?: number } = {}): Promise<StartedWarehouseMock> {
  const manager = new MockRunManager();
  const identity = createStandaloneWiderIdentity();
  const mock = createWarehouseMock({ manager, identity, seedsFolder: options.seedsFolder, slowDelayMilliseconds: options.slowDelayMilliseconds, retryAfterSeconds: options.retryAfterSeconds });
  const run = mock.createRun(options.simulationNow);
  const listening = await mock.listen(0);
  return {
    mock, manager, runId: run.runId, close: listening.close,
    target: { url: listening.url, certificatePem: listening.certificatePem, runCredential: run.runCredential, identity, target: "warehouse" },
  };
}

export interface StartedDatabaseMock {
  mock: DatabaseMock;
  manager: MockRunManager;
  target: WiderTarget;
  runId: string;
  close(): Promise<void>;
}

export async function startDatabaseMock(options: { seedsFolder?: string; simulationNow?: Date; slowDelayMilliseconds?: number; mode?: string } = {}): Promise<StartedDatabaseMock> {
  const manager = new MockRunManager();
  const identity = createStandaloneWiderIdentity();
  const mock = createDatabaseMock({ manager, identity, seedsFolder: options.seedsFolder, slowDelayMilliseconds: options.slowDelayMilliseconds, mode: options.mode });
  const run = mock.createRun(options.simulationNow);
  const listening = await mock.listen(0);
  return {
    mock, manager, runId: run.runId, close: listening.close,
    target: { url: listening.url, certificatePem: listening.certificatePem, runCredential: run.runCredential, identity, target: "database" },
  };
}

export interface StartedReportingMock {
  mock: ReportingMock;
  manager: MockRunManager;
  target: WiderTarget;
  runId: string;
  close(): Promise<void>;
}

export async function startReportingMock(options: { seedsFolder?: string; slowDelayMilliseconds?: number } = {}): Promise<StartedReportingMock> {
  const manager = new MockRunManager();
  const identity = createStandaloneWiderIdentity();
  const mock = createReportingMock({ manager, identity, seedsFolder: options.seedsFolder, slowDelayMilliseconds: options.slowDelayMilliseconds });
  const run = mock.createRun();
  const listening = await mock.listen(0);
  return {
    mock, manager, runId: run.runId, close: listening.close,
    target: { url: listening.url, certificatePem: listening.certificatePem, runCredential: run.runCredential, identity, target: "reporting" },
  };
}

/** The seed records of one target as test input. */
export interface SeedRecordInput {
  itemId: string;
  dateOffset: number;
  // Seed forms are read by field name in each test and checked against the contract there.
  /* eslint-disable @typescript-eslint/no-explicit-any */
  realInterfaceForm: Record<string, any>;
  mockSeedForm: Record<string, any>;
  /* eslint-enable @typescript-eslint/no-explicit-any */
  /** The opinion value the hub record holds, or null; the interface form never carries it. */
  sentiment?: string | null;
}
export const seedRecordsOf = (seedName: string, folder = "data/synthetic/seeds"): SeedRecordInput[] =>
  (JSON.parse(readFileSync(`${folder}/${seedName}.json`, "utf8")) as { records: SeedRecordInput[] }).records
    .filter((record) => record.mockSeedForm.faultFixtureId === undefined);
