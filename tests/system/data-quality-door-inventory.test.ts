// F-031 T021 (TS-37; FR-010, FR-021, NFR-SEC-02): the data quality and digest doors are served when the system is started.
// - The contract has 9 operations (6 reads, 3 writes) under /api/v1/data-quality, /api/v1/digest and /api/v1/me/digest-choice, and
//   the contract is one of the served contracts.
// - Each operation is routed: it answers a status the contract declares, or 501 while it is on the not-built list
//   (tests/support/data-quality-doors.ts). A built door must not stay on that list, so the list only shrinks.
// - With no valid token each is 401.
// The closing check (T110) asserts the list is empty.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callDeclared, DATA_QUALITY_CONTRACT, DATA_QUALITY_DOORS_NOT_BUILT, declaredOperations, tokenForRole } from "../support/data-quality-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const isProblemBody = (reply: DoorReply) => /json/.test(String(reply.headers["content-type"] ?? ""));
const isRouteMissing = (reply: DoorReply) => reply.status === 404 && !isProblemBody(reply);

describe("TS-37 the data quality doors' inventory (FR-010)", () => {
  it("fr_010 the contract is one of the served contracts", () => {
    expect(SERVED_CONTRACTS.some((contract) => contract.path === DATA_QUALITY_CONTRACT && contract.servedBy === "backend")).toBe(true);
  });

  it("fr_010 the not-built list names only operations of the contract", () => {
    const names = declaredOperations().map((operation) => operation.name);
    for (const listed of DATA_QUALITY_DOORS_NOT_BUILT) expect(names, listed).toContain(listed);
  });

  it("fr_010 the 9 operations (6 reads, 3 writes) are the only ones", () => {
    const operations = declaredOperations();
    expect(operations).toHaveLength(9);
    expect(operations.filter((operation) => operation.method === "GET")).toHaveLength(6);
  });

  it("fr_010 each operation answers a status the contract declares; a 501 only for a door on the not-built list", async () => {
    const token = await tokenForRole(system, "data_steward");
    const findings: string[] = [];
    for (const operation of declaredOperations()) {
      const reply = await callDeclared(system, token, operation);
      const listed = DATA_QUALITY_DOORS_NOT_BUILT.includes(operation.name);
      if (reply.status === 501) {
        if (!listed) findings.push(`${operation.name} → 501 but not on the not-built list`);
      } else if (listed) findings.push(`${operation.name} → ${reply.status}: built, so remove it from the not-built list`);
      else if (isRouteMissing(reply)) findings.push(`${operation.name} → no route`);
      else if (reply.status === 503) findings.push(`${operation.name} → 503`);
      else if (!operation.declared.includes(String(reply.status))) findings.push(`${operation.name} → ${reply.status} not declared`);
    }
    expect(findings).toEqual([]);
  }, 120_000);

  it("fr_010 with no valid token every operation is 401", async () => {
    for (const operation of declaredOperations()) {
      expect((await callDeclared(system, "not-a-token", operation)).status, operation.name).toBe(401);
    }
  });
});
