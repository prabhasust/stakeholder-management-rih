// A test-only stand-in for the security monitoring mock (A-04): records `access.denied` with the request identifier and
// the door, which the SIM 5.2 event format does not carry yet (F-008 adds both). It is early warning, never evidence.
import type { DoorId } from "../../data/synthetic/simulation-cast";
import type { AccessDeniedQuery, SecurityEventReader } from "./siem-matcher";

export interface TestOnlySecurityEvent extends AccessDeniedQuery {
  type: "access.denied";
}

export class TestOnlySiem implements SecurityEventReader {
  public readonly events: TestOnlySecurityEvent[] = [];

  public record(query: { identityId: string; door: DoorId; requestIdentifier: string }): void {
    this.events.push({ type: "access.denied", ...query });
  }

  public hasAccessDenied(query: AccessDeniedQuery): boolean {
    return this.events.some((event) => event.identityId === query.identityId
      && event.door === query.door && event.requestIdentifier === query.requestIdentifier);
  }
}
