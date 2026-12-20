// What the F-041 tests of the started system share: calls to the SaaS routes, the seeded users, and the access events
// and log rows a refusal leaves. Synthetic data only.
import { randomUUID } from "node:crypto";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { buildAccessEvents } from "../../services/bff/src/access/security-events";
import type { AccessBackend } from "../support/access-backend";
import { storedSettingRows, writeSettingRow } from "../support/setting-rows";
import { seededUsersWithGroups } from "../support/seeded-access-settings";
import { sendRequest } from "./identity-mock-harness";
import type { StartedSystem } from "./started-system";

export const saasBffContract = loadOpenApiContract("specs/041-saas-product-connector/contracts/saas-bff.openapi.yaml");

export function administratorUser() {
  return seededUsersWithGroups().find((user) => user.roles.includes("hub_administrator"))!;
}

export function engagerUser() {
  return seededUsersWithGroups().find((user) => user.roles.includes("engager") && !user.roles.includes("hub_administrator"))!;
}

export function saasCalls(system: StartedSystem) {
  const call = (path: string, token: string | undefined, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) =>
    sendRequest(system.certificate, `${system.addresses.backend}${path}`, {
      method: init.method,
      headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...init.headers },
      body: init.body,
    });
  return {
    call,
    send: (token: string | undefined, sourceItemRef: string, options: { key?: string; requestId?: string } = {}) =>
      call("/api/v1/saas/send-requests", token, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "idempotency-key": options.key ?? randomUUID(),
          ...(options.requestId ? { "x-request-id": options.requestId } : {}),
        },
        body: JSON.stringify({ sourceItemRef }),
      }),
    changes: (token: string | undefined, query: string, headers: Record<string, string> = {}) =>
      call(`/api/v1/saas/changes?${query}`, token, { headers }),
  };
}

/** The offers the SaaS mock has received, in order. */
export const offersAtMock = (system: StartedSystem) =>
  system.saas.mock.receivedCalls(system.saas.runId).filter((call) => call.method === "POST");

/** The types of the security events sent for access decisions after the first `since` of them. */
export const accessEventTypes = (system: StartedSystem, since: number): string[] =>
  system.saas.accessEvents().slice(since).flatMap((facts) => buildAccessEvents(facts, new Date().toISOString()).map((built) => built.event.type));

/**
 * Runs the steps with hub_administrator taken off the administrator's groups, changed straight in the records mock so
 * no backend request makes the change. The mapping is put back afterwards.
 */
export async function withAdministratorRoleRemoved(system: StartedSystem, steps: () => Promise<void>): Promise<void> {
  const administrator = administratorUser();
  const { baseUrl, run } = system.recordsMock;
  const world = {
    records: {
      async call(userId: string, method: string, path: string, options: { body?: unknown; headers?: Record<string, string> } = {}) {
        const reply = await sendRequest(Buffer.from(system.recordsMock.certificatePem), `${baseUrl}${path}`, {
          method,
          headers: {
            authorization: `Bearer ${run.tokens[userId]}`, "x-ms-client-request-id": randomUUID(),
            "content-type": "application/json", ...options.headers,
          },
          body: options.body === undefined ? undefined : JSON.stringify(options.body),
        });
        return { status: reply.status, body: reply.status === 204 ? undefined : reply.json() };
      },
    },
  } as unknown as AccessBackend;

  const before = (await storedSettingRows(world, administrator))["identity.hubGroupRoles"].value;
  const mappings = JSON.parse(before) as Array<{ groupId: string; roles: string[] }>;
  const without = mappings.map((entry) => administrator.groupIds.includes(entry.groupId)
    ? { ...entry, roles: entry.roles.filter((role) => role !== "hub_administrator") }
    : entry);
  // The settings stay usable only while some group still gives the role.
  const spare = seededUsersWithGroups().flatMap((user) => user.groupIds).find((groupId) => !administrator.groupIds.includes(groupId))!;
  await writeSettingRow(world, administrator, "identity.hubGroupRoles", JSON.stringify([...without, { groupId: spare, roles: ["hub_administrator"] }]));
  try {
    await steps();
  } finally {
    await writeSettingRow(world, administrator, "identity.hubGroupRoles", before);
  }
}
