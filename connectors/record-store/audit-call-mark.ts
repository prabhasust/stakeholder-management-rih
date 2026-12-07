// F-014 CR-F014-01 B (DEC-F014-13, T-23): the private mark of the audit call context. Only
// `connectors/record-store/testing/audit-call-context.ts` sets it, and `port.ts` reads it. No file under
// `services/` or `apps/` imports this module (tests/security/audit-call-context.test.ts checks), so no user route
// can make a context that reads the history's earlier and new values.
export const AUDIT_MARK: unique symbol = Symbol("record-store-audit-call");
