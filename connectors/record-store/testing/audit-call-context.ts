// F-014 CR-F014-01 B (DEC-F014-13, T-23): the only place an audit call context is made. Test support for CON-08's
// contract tests: `connectors/record-store/index.ts` does not export it, and no module reachable from
// `services/bff/src` or `apps/web/src` imports it (tests/security/audit-call-context.test.ts walks the imports).
// The token is the records mock's run-bound `records-audit` token; outside simulated mode CON-08 answers
// `unavailable` before any call, so there is no credential for a real store in F-014.
import type { RequestContext } from "../../shared/request-context";
import { AUDIT_MARK } from "../audit-call-mark";
import type { AuditCallContext } from "../port";

export function createAuditCallContext(reference: string, auditToken: string, requestContext: RequestContext): AuditCallContext {
  return { [AUDIT_MARK]: true, identity: { kind: "service", reference }, auditToken, requestContext };
}
