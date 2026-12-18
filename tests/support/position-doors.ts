// F-022 T035 onward: what the position door tests share. As tests/support/issue-doors.ts does for the issue doors, the doors are
// called in this process, as a seeded user, over the real records mock and the real access services (a started system stops at
// "seed GEN-034 has no review record", which a person writes). The routing, replies and problem statuses are the backend's own.
// Every expected value comes from the pack's answer key and layout (FR-029), never from the hub's code. Test-only.
import { randomUUID } from "node:crypto";
import type { LaidPosition, LaidVersion } from "../../data/synthetic/message-library-layout";
import { servePositionDoor } from "../../services/bff/src/api/position-door-registry";
import { positionRouteOf } from "../../services/bff/src/api/position-doors";
import { statusOf } from "../../services/bff/src/api/problem";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { allPages, messageLayout, userOf, type IssueReply, type IssueSystem, type Sent } from "./issue-doors";

export type PositionSystem = IssueSystem;
export type PositionReply = IssueReply;

/** One position door call as one seeded user. The path is the contract's, for example `/api/v1/positions/{id}`. */
export async function callPosition(system: PositionSystem, hubUserId: string, method: string, path: string, sent: Sent = {}): Promise<PositionReply> {
  const route = positionRouteOf(method, path);
  if (!route) throw new Error(`${method} ${path} is no position door.`);
  const user = userOf(hubUserId);
  const claims = { oid: user.hubUserId, groups: user.groupIds } as VerifiedClaims;
  const query = new URLSearchParams(Object.entries(sent.query ?? {}).flatMap(([name, value]) => (value === undefined ? [] : [[name, value]])));
  const headers = { idempotencyKey: sent.key === null ? undefined : sent.key ?? randomUUID(), ifMatch: sent.version };
  const outcome = await servePositionDoor(system.services, { claims, requestId: sent.requestId ?? randomUUID(), route, query, body: sent.body, headers });
  if (outcome.kind === "ok") return { status: outcome.status ?? 200, body: outcome.body };
  if (outcome.kind === "not_built") return { status: 501, body: undefined };
  const { kind, field, reason, discardPossible } = outcome.problem;
  return {
    status: kind === "conflict" ? 412 : statusOf(kind),
    body: { type: `urn:srih:problem:${kind}`, ...(field ? { field } : {}), ...(reason ? { reason } : {}), ...(discardPossible ? { discardPossible } : {}) },
  };
}

export const positionDoors = {
  list: (system: PositionSystem, user: string, query: Record<string, string | undefined> = {}) => callPosition(system, user, "GET", "/api/v1/positions", { query }),
  search: (system: PositionSystem, user: string, keyword: string, cursor?: string) =>
    callPosition(system, user, "POST", "/api/v1/positions/search", { body: { keyword, ...(cursor ? { cursor } : {}) }, key: null }),
  get: (system: PositionSystem, user: string, id: string) => callPosition(system, user, "GET", `/api/v1/positions/${id}`),
  // T040 onward: the write doors. `version` is the If-Match of the row the change is on; `key` null sends no Idempotency-Key.
  create: (system: PositionSystem, user: string, body: unknown, key?: string | null) => callPosition(system, user, "POST", "/api/v1/positions", { body, key }),
  update: (system: PositionSystem, user: string, id: string, version: string | undefined, body: unknown, key?: string) =>
    callPosition(system, user, "PATCH", `/api/v1/positions/${id}`, { body, version, key }),
  link: (system: PositionSystem, user: string, id: string, body: unknown, key?: string | null) => callPosition(system, user, "POST", `/api/v1/positions/${id}/links`, { body, key }),
  nameApprover: (system: PositionSystem, user: string, id: string, version: string | undefined, approver: unknown) =>
    callPosition(system, user, "PUT", `/api/v1/positions/${id}/approver`, { body: { approver }, version }),
  eligibleApprovers: (system: PositionSystem, user: string, id: string) => callPosition(system, user, "GET", `/api/v1/positions/${id}/eligible-approvers`),
  changeOwner: (system: PositionSystem, user: string, id: string, version: string | undefined, owner: unknown) =>
    callPosition(system, user, "PUT", `/api/v1/positions/${id}/owner`, { body: { owner }, version }),
  retire: (system: PositionSystem, user: string, id: string, version: string | undefined) => callPosition(system, user, "POST", `/api/v1/positions/${id}/retire`, { version }),
  newVersion: (system: PositionSystem, user: string, id: string, version: string | undefined, body?: unknown) =>
    callPosition(system, user, "POST", `/api/v1/positions/${id}/versions`, { body, version }),
  updateVersion: (system: PositionSystem, user: string, id: string, versionId: string, version: string | undefined, body: unknown) =>
    callPosition(system, user, "PATCH", `/api/v1/positions/${id}/versions/${versionId}`, { body, version }),
  submit: (system: PositionSystem, user: string, id: string, versionId: string, version: string | undefined) =>
    callPosition(system, user, "POST", `/api/v1/positions/${id}/versions/${versionId}/submit`, { version }),
  approve: (system: PositionSystem, user: string, id: string, versionId: string, version: string | undefined, submissionNumber: unknown, key?: string) =>
    callPosition(system, user, "POST", `/api/v1/positions/${id}/versions/${versionId}/approve`, { body: { submissionNumber }, version, key }),
  returnVersion: (system: PositionSystem, user: string, id: string, versionId: string, version: string | undefined, comment: unknown) =>
    callPosition(system, user, "POST", `/api/v1/positions/${id}/versions/${versionId}/return`, { body: { comment }, version }),
  returnToDraft: (system: PositionSystem, user: string, id: string, versionId: string, version: string | undefined, comment: unknown) =>
    callPosition(system, user, "POST", `/api/v1/positions/${id}/versions/${versionId}/return-to-draft`, { body: { comment }, version }),
  discardVersion: (system: PositionSystem, user: string, id: string, versionId: string, version: string | undefined) =>
    callPosition(system, user, "POST", `/api/v1/positions/${id}/versions/${versionId}/discard`, { version }),
  discardUnseen: (system: PositionSystem, user: string, id: string, version: string | undefined) =>
    callPosition(system, user, "POST", `/api/v1/positions/${id}/discard-open-draft`, { version }),
};

export { allPages };

/** The pack's positions, by case id. */
export function laidPosition(caseId: string): LaidPosition {
  const found = messageLayout().positions.find((position) => position.caseId === caseId);
  if (!found) throw new Error(`No position ${caseId} in the pack.`);
  return found;
}

export const planPositionIds = (): Set<string> => new Set(messageLayout().positions.map((position) => position.id));

/** A position's version of the pack, by id. */
export function laidVersion(position: LaidPosition, versionId: string): LaidVersion {
  const found = position.versions.find((version) => version.id === versionId);
  if (!found) throw new Error(`No version ${versionId} on ${position.caseId}.`);
  return found;
}
