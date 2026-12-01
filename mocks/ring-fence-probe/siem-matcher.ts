// The logging check (FR-024, SIM 5.2): a refusal at a read door counts only if the security monitoring mock holds the
// matching `access.denied` event, with the same identity, door and request identifier.
import type { DoorId } from "../../data/synthetic/simulation-cast";

export interface AccessDeniedQuery {
  identityId: string;
  door: DoorId;
  requestIdentifier: string;
}

/** Reads security events. F-008's security monitoring mock supplies the real one; F-043 supplies a test-only stand-in. */
export interface SecurityEventReader {
  hasAccessDenied(query: AccessDeniedQuery): Promise<boolean> | boolean;
}

export async function matchAccessDenied(reader: SecurityEventReader, query: AccessDeniedQuery): Promise<boolean> {
  return Boolean(await reader.hasAccessDenied(query));
}
