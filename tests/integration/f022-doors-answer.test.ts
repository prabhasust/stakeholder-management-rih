// F-022 T063 (T-START-01 in process; FR-026, IT-109, SC-012): each of the 25 operations of the contract is a door that answers. Called as a seeded user over the
// real records mock with a random id, an empty body and an If-Match of "1" (the way the door inventory of F-013 calls every served door): none answers 501, and each
// status is one the contract declares for it. What this does not show is the HTTP routing of the started backend (`server.ts`); that is
// tests/system/f022-started-system.test.ts, which needs a started system and is not run (GEN-034).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { issueRouteOf } from "../../services/bff/src/api/issue-doors";
import { positionRouteOf } from "../../services/bff/src/api/position-doors";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callIssue, messageLayout, startIssueSystem, type IssueSystem } from "../support/issue-doors";
import { callPosition } from "../support/position-doors";

const CONTRACT = "specs/022-issues-positions-and-message/contracts/issues-positions-bff.openapi.yaml";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

describe("T-START-01 every operation of the issues and positions contract answers", () => {
  it("fr_026 the 25 operations are doors: none is 501 and each status is declared", async () => {
    const document = loadContractFile(CONTRACT);
    const operations = operationsOf(document);
    expect(operations).toHaveLength(25);
    const findings: string[] = [];
    for (const { method, path, operation } of operations) {
      const resolved = dereference(CONTRACT, operation) as Json;
      const declared = Object.keys((resolved.responses ?? {}) as Json);
      const filled = path.replace(/\{[^}]+\}/g, () => randomUUID());
      const takesBody = resolved.requestBody !== undefined;
      const sent = { ...(takesBody ? { body: {} } : {}), version: "1" };
      const reply = issueRouteOf(method, filled) !== undefined
        ? await callIssue(system, messageLayout().userIds.owner, method, filled, sent)
        : await callPosition(system, messageLayout().userIds.owner, method, filled, sent);
      const name = `${method} ${path} (${String(resolved.operationId)})`;
      if (reply.status === 501) findings.push(`${name} → 501 not built`);
      else if (!declared.includes(String(reply.status)) && !declared.includes("default")) findings.push(`${name} → ${reply.status} not declared (${declared.join(", ")})`);
    }
    expect(findings).toEqual([]);
  });
});
