// F-025: what the relationship door tests share. It signs in a seeded user by role, calls the relationship doors on a
// started system and names the contract, so every test uses the same contract path and the same people.
// Test-only: nothing here is loaded by the hub or a mock.
import { randomUUID } from "node:crypto";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { dereference, loadContractFile, operationsOf, type Json } from "../helpers/openapi-refs";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

export const RELATIONSHIP_CONTRACT = "specs/025-priority-relationship-status-and/contracts/relationship-bff.openapi.yaml";
export const RELATIONSHIP_BASE = "/api/v1/relationships";

/** The first seeded user who holds a role (role ids are F-006's; a test names the role it needs). */
export function seededUserWithRole(role: string): string {
  const user = seededUsers().find((candidate) => candidate.roles.includes(role));
  if (!user) throw new Error(`No seeded user holds ${role}.`);
  return user.hubUserId;
}

export const tokenForRole = (system: StartedSystem, role: string): Promise<string> => system.tokenFor(seededUserWithRole(role));

/** One declared operation with its path filled with sample values, and the statuses its contract declares. */
export interface DeclaredOperation { method: string; path: string; name: string; takesBody: boolean; declared: string[] }

export function declaredOperations(): DeclaredOperation[] {
  const document = loadContractFile(RELATIONSHIP_CONTRACT);
  return operationsOf(document).map(({ method, path, operation }) => {
    const resolved = dereference(RELATIONSHIP_CONTRACT, operation) as Json;
    return {
      method,
      path: path.replace("{kind}", "people").replace(/\{[^}]+\}/g, () => randomUUID()),
      name: String(resolved.operationId),
      takesBody: resolved.requestBody !== undefined,
      declared: Object.keys((resolved.responses ?? {}) as Json),
    };
  });
}

/** Calls one declared operation with a fresh Idempotency-Key and a sample If-Match. */
export const callDeclared = (system: StartedSystem, token: string, operation: DeclaredOperation, extra: Record<string, string> = {}): Promise<DoorReply> =>
  callBackend(system, token, operation.method, operation.path, {
    ...(operation.takesBody ? { body: {} } : {}),
    headers: { "idempotency-key": randomUUID(), "if-match": "\"1\"", ...extra },
  });
