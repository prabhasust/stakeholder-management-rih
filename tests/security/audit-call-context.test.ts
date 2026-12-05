// T003 part B negative, TS-44 store part (FR-012, FR-021, FR-025; DEC-F014-13; T-21, T-23; CR-F014-01 B, RS-19).
// The change history's earlier and new values are class `security`. They are given only to the audit call context,
// which no user route can get: a user's or any persona's history read carries no `changes`, `records-audit` may make
// the history read and nothing else, its token is run-bound, a cast is not accepted, the context's maker is never
// reachable from the backend or the web app, and outside simulated mode the audited read makes no store call.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createDirectorySyncCallContext, createServiceCallContext, isAuditCallContext, type AuditCallContext, type CallContext,
} from "../../connectors/record-store/port";
import { listSeededUsers } from "../../mocks/shared/persona";
import { API } from "../support/records-mock-client";
import {
  LEAD, requestContextWith, seededExternalPerson, startRegisterStoreHarness, type RegisterStoreHarness,
} from "../support/register-store-harness";
import { expectedViewers } from "../support/records-fixtures";

const AUDIT_ENTRY_POINT = "connectors/record-store/testing/audit-call-context.ts";
const AUDIT_MARK_MODULE = "connectors/record-store/audit-call-mark.ts";
const ROOTS_A_USER_ROUTE_RUNS_FROM = ["services/bff/src", "apps/web/src"];

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const person = seededExternalPerson();
const personId = person.mockSeedForm.contactid as string;

/** Makes one audited change on the seeded person, so its history holds an entry with values. */
async function changeResponsiblePerson(): Promise<void> {
  const read = await harness.connector.readRecord(harness.as(LEAD), "person", personId, ["responsiblePerson"]);
  if (read.status !== "success") throw new Error("could not read the seeded person");
  const someoneElse = listSeededUsers().find((user) => user.personaId !== read.value.responsiblePerson)?.personaId as string;
  const changed = await harness.connector.updateRecord(harness.as(LEAD), "person", personId, read.value.version, { responsiblePerson: someoneElse });
  if (changed.status !== "success") throw new Error("could not change the seeded person");
}

describe("TS-44 no user and no persona gets the history values", () => {
  it("fr_012 a user's history read through CON-08 has action, user and time and no changes property", async () => {
    await changeResponsiblePerson();
    const history = await harness.connector.readChangeHistory(harness.as(LEAD), "person", personId);
    expect(history.status).toBe("success");
    if (history.status !== "success") return;
    expect(history.value.length).toBeGreaterThan(0);
    for (const entry of history.value) expect(Object.keys(entry).sort()).toEqual(["action", "at", "by"]);
  });

  it("fr_012 the records mock gives no changedata to any seeded persona on a record it may read", async () => {
    await changeResponsiblePerson();
    const viewers = new Set(expectedViewers(person));
    const personas = listSeededUsers().filter((user) => viewers.has(user.personaId));
    expect(personas.length).toBeGreaterThan(0);
    for (const user of personas) {
      const reply = await harness.running.call(user.personaId, "GET", `${API}/audits?$filter=_objectid_value eq ${personId}&$select=auditid,action,createdon,_userid_value,_objectid_value,changedata`);
      expect(reply.status, user.personaId).toBe(200);
      for (const entry of reply.body.value) expect(entry.changedata, user.personaId).toBeUndefined();
    }
  });

  it("fr_012 records-audit gets the values on the same read", async () => {
    await changeResponsiblePerson();
    const reply = await harness.running.call(undefined, "GET", `${API}/audits?$filter=_objectid_value eq ${personId}&$select=auditid,action,createdon,_userid_value,_objectid_value,changedata`, {
      credential: harness.running.run.auditToken,
    });
    expect(reply.status).toBe(200);
    expect(reply.body.value.some((entry: { changedata?: string }) => typeof entry.changedata === "string")).toBe(true);
  });
});

describe("TS-44 records-audit may make the history read and nothing else", () => {
  const otherCalls: Array<[string, string, object | undefined]> = [
    ["GET", `${API}/contacts(${personId})?$select=contactid`, undefined],
    ["GET", `${API}/contacts?$select=contactid`, undefined],
    ["POST", "/api/search/v2.0/query", { search: "a", entities: JSON.stringify(["contact"]) }],
    ["PATCH", `${API}/contacts(${personId})`, { jobtitle: "Never saved" }],
    ["POST", `${API}/$batch`, { requests: [] }],
  ];

  it.each(otherCalls)("t_23 %s %s is refused 403 and nothing changes", async (method, path, body) => {
    const before = harness.running.mock.readRow(harness.running.run.runId, "contacts", personId);
    const reply = await harness.running.call(undefined, method, path, { credential: harness.running.run.auditToken, body });
    expect(reply.status).toBe(403);
    expect(harness.running.mock.readRow(harness.running.run.runId, "contacts", personId)).toEqual(before);
  });

  it("t_23 a static mock token that the run did not issue cannot present records-audit", async () => {
    const reply = await harness.running.call(undefined, "GET", `${API}/audits?$filter=_objectid_value eq ${personId}&$select=auditid,changedata`, {
      credential: "MOCK-TOKEN-records-audit",
    });
    expect(reply.status).toBe(401);
    expect(JSON.stringify(reply.body)).not.toContain("changedata");
  });

  it("t_23 a user route presenting the directory sync's or the service's token gets no values either", async () => {
    for (const credential of [harness.running.run.directorySyncToken, harness.running.run.serviceToken]) {
      const reply = await harness.running.call(undefined, "GET", `${API}/audits?$filter=_objectid_value eq ${personId}&$select=auditid,changedata`, { credential });
      expect(reply.status).toBe(403);
    }
  });
});

describe("TS-44 only a context made by createAuditCallContext is an audit call context", () => {
  it("t_23 a user's, the service's and the directory sync's contexts are not, and a cast gets no changes", async () => {
    await changeResponsiblePerson();
    const user: CallContext = harness.as(LEAD);
    const service = createServiceCallContext("records-service", harness.running.run.serviceToken, requestContextWith());
    const directorySync = createDirectorySyncCallContext("records-directory-sync", harness.running.run.directorySyncToken, requestContextWith());
    for (const context of [user, service, directorySync]) expect(isAuditCallContext(context)).toBe(false);

    // A cast carries the audit identity and token but not the private mark.
    const cast = { identity: { kind: "service", reference: "records-audit" }, auditToken: harness.running.run.auditToken, requestContext: requestContextWith() } as unknown as AuditCallContext;
    expect(isAuditCallContext(cast)).toBe(false);
    const history = await harness.connector.readChangeHistory(cast, "person", personId);
    expect(history.status === "success" && history.value.some((entry) => "changes" in entry)).toBe(false);
    expect(isAuditCallContext(harness.audit())).toBe(true);

    // Compile-time half (run by `npm run type-check`): none of these is accepted where an AuditCallContext is asked for.
    // @ts-expect-error a user's CallContext is not an AuditCallContext
    const fromUser: AuditCallContext = user;
    // @ts-expect-error a ServiceCallContext is not an AuditCallContext
    const fromService: AuditCallContext = service;
    // @ts-expect-error a DirectorySyncCallContext is not an AuditCallContext
    const fromDirectorySync: AuditCallContext = directorySync;
    expect([fromUser, fromService, fromDirectorySync].every((context) => !isAuditCallContext(context))).toBe(true);
  });
});

describe("TS-44 the audit call context is never reachable from a user route (transitive import scan)", () => {
  const IMPORT = /(?:import|export)\s[^'"]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)|require\(\s*["']([^"']+)["']\s*\)/g;

  function sourceFilesUnder(folder: string): string[] {
    if (!existsSync(folder)) return [];
    return readdirSync(folder).flatMap((name) => {
      const path = join(folder, name);
      if (statSync(path).isDirectory()) return name === "node_modules" ? [] : sourceFilesUnder(path);
      return /\.(ts|tsx)$/.test(name) ? [path] : [];
    });
  }

  /** The repository file an import names, or nothing for a package import. */
  function resolveImport(fromFile: string, specifier: string): string | undefined {
    if (!specifier.startsWith(".")) return undefined;
    const base = resolve(dirname(fromFile), specifier);
    const candidates = [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx"), base.replace(/\.js$/, ".ts")];
    const found = candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
    return found ? relative(process.cwd(), found) : undefined;
  }

  /** Every repository module reachable by imports from the given files, the files themselves included. */
  function reachableFrom(files: string[]): Set<string> {
    const seen = new Set<string>();
    const waiting = [...files];
    while (waiting.length > 0) {
      const file = waiting.pop() as string;
      if (seen.has(file)) continue;
      seen.add(file);
      const text = readFileSync(file, "utf8");
      for (const match of text.matchAll(IMPORT)) {
        const target = resolveImport(file, match[1] ?? match[2] ?? match[3]);
        if (target && !seen.has(target)) waiting.push(target);
      }
    }
    return seen;
  }

  const userRouteFiles = ROOTS_A_USER_ROUTE_RUNS_FROM.flatMap(sourceFilesUnder);

  it("t_23 the scan reads the backend and the web app and follows imports into the connectors", () => {
    expect(userRouteFiles.length).toBeGreaterThan(50);
    expect([...reachableFrom(userRouteFiles)].some((file) => file.startsWith("connectors/record-store/"))).toBe(true);
  });

  it("t_23 no module reachable from services/bff/src or apps/web/src is the test-support entry point", () => {
    expect(existsSync(AUDIT_ENTRY_POINT)).toBe(true);
    expect([...reachableFrom(userRouteFiles)]).not.toContain(AUDIT_ENTRY_POINT);
  });

  it("t_23 no file under services/bff/src or apps/web/src imports the audit mark itself", () => {
    const importers = userRouteFiles.filter((file) => /audit-call-mark/.test(readFileSync(file, "utf8")));
    expect(importers).toEqual([]);
    expect(existsSync(AUDIT_MARK_MODULE)).toBe(true);
  });

  it("t_23 connectors/record-store/index.ts does not export createAuditCallContext", () => {
    expect(readFileSync("connectors/record-store/index.ts", "utf8")).not.toMatch(/createAuditCallContext|testing\/audit-call-context/);
    expect(readFileSync("connectors/record-store/port.ts", "utf8")).not.toMatch(/export function createAuditCallContext/);
  });
});

describe("TS-44 outside simulated mode the audited read makes no store call", () => {
  it("t_23 a sandbox connector answers unavailable and sends nothing", async () => {
    const sandbox = await startRegisterStoreHarness({}, { mode: "sandbox" });
    try {
      const history = await sandbox.connector.readChangeHistory(sandbox.audit(), "person", personId);
      expect(history.status === "failure" && history.error.category).toBe("unavailable");
      expect(sandbox.running.manager.status(sandbox.running.run.runId)?.requestLog ?? []).toHaveLength(0);
    } finally {
      await sandbox.close();
    }
  });
});
