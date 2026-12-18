// F-022 T027 (FR-009, BRU-10, NFR-DAT-06, NFR-SEC-D03; T-ISS-07): nothing about an issue is ever deleted. No delete door exists in the
// issue contract; a delete sent straight to the store is refused for every role and every service identity, and the record
// remains. The roles are the seeded users', and the identities are read from the records mock's run (the tokens it issues
// to the access log writer, the impact count and the other service callers), never typed here; the test fails when it finds none.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { issueRouteOf } from "../../services/bff/src/api/issue-doors";
import { API } from "../support/records-mock-client";
import { laidIssue, startIssueSystem, type IssueSystem } from "../support/issue-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"];
const issueId = () => laidIssue("ML-101").id;
const path = () => `${API}/srih_issues(${issueId()})`;

/** The service tokens of the run: every property of the mock's run whose name ends in Token, as the mock issues them. */
function serviceIdentities(): Array<[string, string]> {
  const run = system.harness.running.run as unknown as Record<string, unknown>;
  return Object.entries(run).filter(([name, value]) => name.endsWith("Token") && typeof value === "string").map(([name, value]) => [name, value as string]);
}

async function stillThere(): Promise<boolean> {
  const read = await system.harness.running.call(laidIssue("ML-101").ownerId, "GET", `${path()}?$select=srih_title`);
  return read.status === 200;
}

describe("T-ISS-07 no delete door (FR-009)", () => {
  it("fr_009 no delete method is a route of the issue contract, and the contract file names none", () => {
    const file = parse(readFileSync("specs/022-issues-positions-and-message/contracts/issues-positions-bff.openapi.yaml", "utf8")) as { paths: Record<string, Record<string, unknown>> };
    const issuePaths = Object.entries(file.paths).filter(([route]) => route.startsWith("/api/v1/issues"));
    expect(issuePaths.length).toBeGreaterThan(3);
    for (const [route, methods] of issuePaths) expect(Object.keys(methods), route).not.toContain("delete");
    for (const route of ["/api/v1/issues", `/api/v1/issues/${issueId()}`, `/api/v1/issues/${issueId()}/links`, "/api/v1/issues/search", "/api/v1/issues/prefill"]) {
      for (const method of ["DELETE", "PUT"]) expect(issueRouteOf(method, route), `${method} ${route}`).toBeUndefined();
    }
  });

  it("fr_009 a delete sent to the store by each role is refused and the issue remains", async () => {
    let cases = 0;
    for (const role of ROLES) {
      const user = seededUsers().find((candidate) => candidate.roles.includes(role));
      expect(user, `a seeded user with the role ${role}`).toBeDefined();
      const reply = await system.harness.running.call(user!.hubUserId, "DELETE", path());
      cases += 1;
      expect(reply.status, role).toBeGreaterThanOrEqual(400);
      expect(await stillThere(), `${role}: the issue remains`).toBe(true);
    }
    expect(cases).toBe(ROLES.length);
  });

  it("nfr_dat_06 a delete sent with each service identity's token is refused and the issue remains", async () => {
    const identities = serviceIdentities();
    expect(identities.length, "the identities the mock issues").toBeGreaterThan(0);
    for (const [name, credential] of identities) {
      const reply = await system.harness.running.call(undefined, "DELETE", path(), { credential });
      expect(reply.status, name).toBeGreaterThanOrEqual(400);
      expect(await stillThere(), `${name}: the issue remains`).toBe(true);
    }
  });
});
