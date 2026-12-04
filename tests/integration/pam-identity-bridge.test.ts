// T050, TS-F009-MCK-05 (FR-027, SIM-MCK-06, SIM-MCK-15): the privileged access mock tells the identity mock when an
// elevation changes the support group, mock to mock (Q7; R-06). An approval adds the administrator to the support
// group in the identity mock; the finish removes them; in `removal_fails` they stay a member; a reset of the identity
// run returns it to its seed. Every change is in the identity mock's request log.
// The identity mock runs on the small test seed (its second hub group plays the support group), so no pack review is
// needed; the PAM mock runs on its own mock server, as F-008's tests run it. Synthetic data only.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BackendRouter } from "../../mocks/shared/backend-router";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { mountPrivilegedAccessMock } from "../../mocks/sys-012-privileged-access";
import { bridgeSupportGroupToIdentity } from "../../scripts/pam-identity-bridge";
import { startIdentityMockForTest, type IdentityMockHarness } from "../helpers/identity-mock-harness";
import { miniAccountObjectId, OTHER_HUB_GROUP_ID } from "../helpers/mini-identity-seed";
import { startRun, type ConformanceRun } from "../support/conformance-harness";
import { targetFacts } from "../support/conformance-targets";
import { LISTED_ROLE } from "../support/elevation-fixtures";
import { startMockServer, type RunningMockServer } from "../support/start-mock-server";

const SUPPORT_GROUP_ID = OTHER_HUB_GROUP_ID;
const ADMINISTRATOR = miniAccountObjectId(1);
const APPROVER = "STAFF-APPROVER-01";

let identity: IdentityMockHarness;
let pamServer: RunningMockServer;
let pamRun: ConformanceRun;

async function pam(method: string, path: string, body?: unknown, key?: string): Promise<{ status: number; body: any }> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const headers: Record<string, string> = { authorization: `Bearer ${pamRun.bearer}` };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (key) headers["idempotency-key"] = key;
  const response = await fetch(`${pamRun.runAddress}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : undefined };
}

const identityState = () => identity.mock.stateFor("default");
const isMember = () => identityState().groupIdsOf(ADMINISTRATOR).includes(SUPPORT_GROUP_ID);
const bridgeLines = () => identityState().readRequestLog().filter((line) => line.operationId === "applyDirectoryChange");

/** One request by the administrator, approved by the client approver. Returns the tool's request id. */
async function approvedRequest(key: string): Promise<string> {
  const created = await pam("POST", "/pam/requests", { user: ADMINISTRATOR, role: LISTED_ROLE, reason: "Fix a failed overnight job", minutes: 60 }, key);
  expect(created.status).toBe(201);
  expect((await pam("POST", `/pam/requests/${created.body.id}/approve`, { approverId: APPROVER })).status).toBe(200);
  return created.body.id as string;
}

beforeEach(async () => {
  identity = await startIdentityMockForTest();
  const backendRouter = new BackendRouter();
  const manager = new MockRunManager();
  mountPrivilegedAccessMock(backendRouter, manager, { onSupportGroupChange: bridgeSupportGroupToIdentity(identityState) });
  pamServer = await startMockServer({ backendRouter, manager });
  pamRun = await startRun(targetFacts["privileged-access"], pamServer.baseUrl);
  expect((await pam("PUT", "/pam/groups", {
    approverGroupId: "placeholder-elevation-approvers", approverMembers: [APPROVER], supportGroupId: SUPPORT_GROUP_ID, supportMembers: [ADMINISTRATOR],
  })).status).toBe(204);
});

afterEach(async () => {
  await pamServer.stop();
  await identity.close();
});

describe("TS-F009-MCK-05 the PAM mock changes the support group in the identity mock", () => {
  it("approval → member; finish → not a member; each change logged by the identity mock", async () => {
    expect(isMember()).toBe(false);
    const id = await approvedRequest("bridge-key-0001");
    expect(isMember()).toBe(true);
    expect((await pam("POST", `/pam/requests/${id}/end`)).status).toBe(200);
    expect(isMember()).toBe(false);
    expect(bridgeLines().map((line) => line.outcome)).toEqual(["applied", "applied"]);
  });

  it("removal_fails → still a member after the finish, and no removal is sent", async () => {
    const id = await approvedRequest("bridge-key-0002");
    expect((await pam("PUT", "/pam/fault", { mode: "removal_fails" })).status).toBe(204);
    expect((await pam("POST", `/pam/requests/${id}/end`)).status).toBe(200);
    expect(isMember()).toBe(true);
    expect(bridgeLines()).toHaveLength(1);
  });

  it("a reset of the identity run returns the support group to its seed", async () => {
    await approvedRequest("bridge-key-0003");
    expect(isMember()).toBe(true);
    expect(identity.manager.reset("default", "MOCK-TEST-PERSONA")).toBe(true);
    expect(isMember()).toBe(false);
  });
});
