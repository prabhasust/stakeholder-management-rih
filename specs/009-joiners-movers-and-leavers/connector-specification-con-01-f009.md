# Connector specification delta — CON-01 Entra ID directory (D11), F-009

**Base**: `specs/004-sign-in-with-entra/connector-specification-con-01.md` (`741308140701`). It names F-009's scheduled
read as a caller (line 27) and leaves nested groups to F-009 (line 69). This file states only what F-009 adds. The
F-004 file is not edited; a task copies these rows into it after G3.

| Section | Change |
|---|---|
| §3 Operations | **Add** `listGroupMemberAccounts(groupObjectId)`: `GET {graphBaseUrl}/v1.0/groups/{id}/members?$select=id,accountEnabled&$top=999`, all pages by `@odata.nextLink` (same-origin rule). Returns `{objectId, accountEnabled}` for user members. Other member types are counted in `skippedMemberCount`. All or nothing. **Add** `getUserAccount(userObjectId)`: `GET {graphBaseUrl}/v1.0/users/{id}?$select=id,accountEnabled`, returning `{objectId, accountEnabled}`; 404 → `not_found`. Called only for a user in the previous membership record who is absent from every pick-up group in this run, so a disabled leaver is kept and refused 401 (data-model §1; plan feedback 1 item 6). |
| §3 Callers | The directory pick-up in the backend (`services/bff/src/directory-access/`), as the service, on a schedule and on demand (F-009 FR-012, FR-013) |
| Nested groups (line 69) | **Decided** (product owner as architect, plan feedback 1, 2026-12-04; DEC-F009-05 option (a)): not expanded. `members` returns direct members only. A pick-up group must hold its users directly. A nested group member is skipped and counted. The client's identity team is told in the run book. Real tokens carry transitive groups, so a user reaching a hub group only through nesting is **not confirmed** and is refused (fail closed). The client's identity team is told |
| §4 Data classes | `general-personal` only (SYS-001). `refusedGroupIds` (F-008 `supportGroupId`) refused before any request: Q7, IA-16 |
| §5 Permission | `Directory.Read.All` (application), already approved for the UST environment. **No new scope.** Register owner adds F-009 to `used_by` (P-04, a person) |
| §6 Limits | Own `callTimeLimitSeconds` (default 20), `retryLimit` (default 3) from `directoryPickup`. Retried categories: **`timeout`, `unavailable`, `throttled` only** (a time-out, 429, 503, 504) |
| §7 Faults | `down` (503) → `unavailable`, retried; `slow` (10 s) → succeeds within the limit; `throttled` (429, `Retry-After`) → retried after at least `Retry-After`; `bad_data` (502) → `bad_data`, **reported, not retried**; `duplicate` → one member kept, `duplicateCount` +1. Same for `getUserAccount` |
| §8 Modes | Unchanged: simulated (identity mock), sandbox (Evo-Sim, run by a person), live refused |
| §10 Tests | Contract TS-F009-CON-01 (both reads); faults TS-F009-CON-02; disabled account kept TS-F009-CONF-09; Q7 TS-F009-CON-03; no write TS-F009-CON-04; parity IT-115 in sandbox by a person |
| §12 Certification | Unchanged; unticked; not live in this build |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/connector-specification-con-01.md` | F-004 | `741308140701` |
| `connectors/entra-directory/directory-connector.ts` | F-004 | `f035aa6682e5` |
| `governance/standards/graph-permission-register.yaml` | v2.7.0 | `d3ee08d550c9` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `967b17b44fea` |
