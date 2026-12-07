# Connector specification — CON-01 Entra directory (D11)

Approved copy for G3. `connectors/entra-directory/README.md` links here. The certification checklist (§12) is
ticked by a person before CON-01 may be set to `live`; no live use happens in this build (decision 2).

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Entra directory connector (`connectors/entra-directory/`) |
| Connector ID | `CON-01` |
| Target system | `SYS-001` Microsoft Entra ID (Microsoft Graph v1.0 directory reads) |
| Wave | 1 |
| Mock service | Identity mock, [mock-specification-identity.md](./mock-specification-identity.md) |
| Acts as | The service, read-only. Reason: directory changes are picked up on a schedule with no user present (SIM 3.2, SIM-CON-06). Permission: `Directory.Read.All`, ADR-003 / DG-02 (decided) |
| Owner | Tech lead (code); security lead (permission) |
| Requirement IDs | FR-006, FR-013 to FR-019, FR-031; NFR-INT-03, NFR-INT-05, NFR-INT-08, NFR-SEC-A06, NFR-SEC-A11 |
| Live in release | Catalogue release F; none in this build |
| Approvals for the target | Microsoft 365 baseline (NFR-INT-01); application permission needs ADR-003, security lead, client approval |

## 2. Pattern and port

- Pattern: BFF + connector (IA-01; application-only permission rules out a direct call).
- Port: `DirectoryConnector` in `connectors/entra-directory/index.ts` — `listUsers(context)`,
  `listGroups(context)`, `listGroupMembers(groupObjectId, context)`; each returns the F-002 `ConnectorResult`
  of canonical items (data-model.md).
- Called by: tests in F-004; the scheduled directory read in F-009. Never by the backend on a user's request.

## 3. Operations

| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| `listUsers` | read | `GET {graphBaseUrl}/users?$select=id,displayName,givenName,surname,userPrincipalName,mail,jobTitle,accountEnabled&$top={pageSize}` | sync, paged | yes |
| `listGroups` | read | `GET {graphBaseUrl}/groups?$select=id,displayName&$top={pageSize}` | sync, paged | yes |
| `listGroupMembers` | read | `GET {graphBaseUrl}/groups/{id}/members?$select=id,displayName&$top={pageSize}` | sync, paged | yes |
| (service token) | read | `POST {tokenUrl}` `grant_type=client_credentials`, scope `https://graph.microsoft.com/.default` | sync | yes |

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/connector-specification-con-01-f009.md`, §3 Operations and §3 Callers):
> **Add** `listGroupMemberAccounts(groupObjectId)`: `GET {graphBaseUrl}/v1.0/groups/{id}/members?$select=id,accountEnabled&$top=999`, all pages by `@odata.nextLink` (same-origin rule). Returns `{objectId, accountEnabled}` for user members. Other member types are counted in `skippedMemberCount`. All or nothing. **Add** `getUserAccount(userObjectId)`: `GET {graphBaseUrl}/v1.0/users/{id}?$select=id,accountEnabled`, returning `{objectId, accountEnabled}`; 404 → `not_found`. Called only for a user in the previous membership record who is absent from every pick-up group in this run, so a disabled leaver is kept and refused 401.
> Callers: the directory pick-up in the backend (`services/bff/src/directory-access/`), as the service, on a schedule and on demand (F-009 FR-012, FR-013).

> **Added by F-014** (source: `specs/014-stakeholder-register-and-organisation/architecture/CR-F014-02-directory-connector-phone-and-unit.md`, DEC-F014-02):
> `listUsers` and `getUserAccount` take an optional `{ workContact: true }`. With it, `$select` also names `businessPhones` and `department` (`listUsers`: the eight fields plus the two; `getUserAccount`: `id,accountEnabled,businessPhones,department`), and each user or account carries `workPhone` (the first of `businessPhones`, or null) and `unit` (`department`, or null). Both fields are class `general-personal`. A `businessPhones` that is not a list of text is `bad_data`. Without the option each call sends and returns exactly what it did before (F-009 P-03 unchanged).
> Caller: the internal-people sync in the backend (`services/bff/src/directory-access/internal-people-sync.ts`, ADR-F014-03), as the service. **No new scope**: `Directory.Read.All` already reads both fields; the register owner adds "internal people, F-014 FR-023" to its reason (OI-F014-02, a person).

## 4. Authentication and permissions

| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| CON-01 service identity (`directoryConnector.clientId`) | application | `Directory.Read.All` (one read-only permission, FR-012; decided, ADR-003 option C). The narrower pair `User.Read.All` + `GroupMember.Read.All` is a change to make before any client deployment | Proposed in ADR-003; **not yet in the register** (O-01). No code names the scope until the register marks it approved. The identity mock's read role is named `Directory.Read.All` |
| Credential (decided, CHK022) | Simulated mode: the mock's stand-in secret, read by name through `SecretStore` (`LocalVaultStandIn`). Sandbox mode: a certificate held by the person running it. Hosted: a managed identity or federated credential through a Key Vault adapter (F-011). No long-lived secret outside simulated mode | — | — |

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/connector-specification-con-01-f009.md`, §5 Permission):
> `Directory.Read.All` (application), already approved for the UST environment. **No new scope.** Register owner adds F-009 to `used_by` (P-04, a person).

## 5. Data

| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| `groupObjectId` (path of `listGroupMembers`) | general-personal | Yes | Names the group to read |
| `$select` field names | general | Yes | Field names only, no values |
| `requestIdentifier` (`client-request-id`) | security | Yes | Tracing (FR-017, IA-15) |
| Any other field | — | Dropped by `data-class-filter` and logged as omitted | FR-016, SIM-MCK-10 |

- Data classes the target may receive: `general-personal` (SYS-001); field names (`general`) and the request
  identifier (`security`) are metadata, not record values. **Assumption**, its own decision for the security
  lead (DG-25): metadata classes are allowed to any approved target. If it is not accepted, the request
  identifier cannot be sent and the second segment of FR-017 fails.
- Processing location: `directoryConnector.processingLocation` must be `Australia` (FR-016); anything else
  refuses enabling the connector. The catalogue residency for SYS-001 is a placeholder (O-02/DG-10).

## 6. Limits and behaviour

| Item | Value | Source |
|---|---|---|
| Rate limit | 10 requests per second (setting) | Proposal; dated check against Microsoft Graph throttling guidance, DG-05 |
| Time-out | 5 s per call (setting) | Plan default, R-11 |
| Retries and back-off | `retryLimit` 3; wait before retry *n* is `backOffSeconds` × 2^*n* (F-002 `calculateRetryDelay`), so with the default `backOffSeconds` 1 the waits are 2, 4, 8 s, plus jitter; `Retry-After` honoured (greater of the two) | IA-09; F-002 `retry.ts` |
| Circuit breaker | Opens when a call has failed all its retries; stays open for 60 s (`failurePeriodSeconds`, setting), during which CON-01 makes no call and returns `unavailable` (FR-014, CHK003) | IA-10; F-002 `circuit-breaker.ts` |
| Members that are not users | A member whose `@odata.type` is not `#microsoft.graph.user` (a nested group or service principal) is skipped and counted in diagnostics; the listing is not `bad_data`. Direct members only: nested groups are not expanded (F-009 decides if they must be) | Real Graph returns mixed pages; parity with sandbox (IT-115) |
| Freshness | Not cached; each call reads the directory | QP-18; no cache (IA-12) |

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/connector-specification-con-01-f009.md`, "Nested groups" and §6 Limits):
> Nested groups **decided** (product owner as architect, plan feedback 1, 2026-12-04; DEC-F009-05 option (a)): not expanded. `members` returns direct members only. A pick-up group must hold its users directly. A nested group member is skipped and counted. Real tokens carry transitive groups, so a user reaching a hub group only through nesting is **not confirmed** and is refused (fail closed). The client's identity team is told in the run book.
> Limits for the pick-up's two reads: own `callTimeLimitSeconds` (default 20) and `retryLimit` (default 3) from `directoryPickup`. Retried categories: **`timeout`, `unavailable`, `throttled` only** (a time-out, 429, 503, 504).

## 7. Errors

| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 401 `InvalidAuthenticationToken` | `unauthorised` | Get a new service token once; then fail, not retried |
| 403 `Authorization_RequestDenied` | `forbidden` | Fail; not retried |
| 404 `Request_ResourceNotFound` | `not_found` | Fail for that group; not retried |
| 409 | `conflict` | Fail; not retried |
| 429 `TooManyRequests` + `Retry-After` | `throttled` | Wait, retry within the limit |
| 503 `ServiceUnavailable`, other 5xx | `unavailable` | Retry, then circuit |
| No reply within the time limit | `timeout` | Retry, then circuit |
| Body fails the contract schema | `bad_data` | Fail; no partial list; reported |
| Same `id` twice in one listing | `duplicate` | Keep one item; count reported in diagnostics |

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/connector-specification-con-01-f009.md`, §4 Data classes and §7 Faults):
> Data classes: `general-personal` only (SYS-001). `refusedGroupIds` (F-008 `supportGroupId`) refused before any request: Q7, IA-16.
> Faults of the two F-009 reads: `down` (503) → `unavailable`, retried; `slow` (10 s) → succeeds within the limit; `throttled` (429, `Retry-After`) → retried after at least `Retry-After`; `bad_data` (502) → `bad_data`, **reported, not retried**; `duplicate` → one member kept, `duplicateCount` +1. Same for `getUserAccount`.

## 8. Modes

| Mode | Address (setting name) | Data | Available? |
|---|---|---|---|
| simulated | `directoryConnector.graphBaseUrl` = `https://127.0.0.1:4011/runs/{runId}/graph/v1.0` | synthetic | Yes (this build) |
| sandbox | `directoryConnector.graphBaseUrl` = `https://graph.microsoft.com/v1.0` against Evo-Sim | synthetic | Run by a person |
| live | same as sandbox, client tenant | real | Client environments only; refused here by F-002 `selectConnectorMode` |

## 9. Tests

| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity): three operations, paging, field mapping, a mixed member page | `tests/contract/con-01-contract.test.ts`, against the real-shape Graph schemas of `identity-mock.openapi.yaml` (the mock-only patterns are asserted in the mock's own tests) | Same file, person-run (IT-115) |
| Fault: down / slow / throttled / bad data / duplicate | `tests/integration/con-01-faults.test.ts` | Throttling and errors by local proxy (SIM-DIR-02), person-run |
| Classification filter | `tests/unit/con-01-data-class.test.ts` | n/a |
| No item lost on failure | In the fault tests: a failed listing returns no partial list, a retried listing returns every seeded item once | Person-run |
| The request identifier in the request context given to CON-01 reaches CON-01's diagnostics and the target's log (FR-017 segment 2; the web-app-to-backend segment is in `tests/integration/request-id.test.ts`; the full chain is F-005's) | `tests/integration/con-01-request-id.test.ts` | Graph `client-request-id` seen in the sign-in and audit logs, person-run |
| Mode refusal (live in a simulation environment), location refusal | `tests/unit/con-01-modes.test.ts` | n/a |

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/connector-specification-con-01-f009.md`, §8 Modes and §10 Tests):
> Modes unchanged: simulated (identity mock), sandbox (Evo-Sim, run by a person), live refused.
> Tests: contract TS-F009-CON-01 (both reads); faults TS-F009-CON-02; disabled account kept TS-F009-CONF-09; Q7 TS-F009-CON-03; no write TS-F009-CON-04; parity IT-115 in sandbox by a person.

## 10. What the simulation cannot prove (SIM-PRN-09)

Real Graph throttling thresholds; real permission consent and least-privilege behaviour; directory
replication delay; group-claim overage; Conditional Access on the service identity; tenant residency.

## 11. Operations

Down: the circuit is open and diagnostics show `unavailable` with the request identifier. Meanwhile the hub
keeps signing users in (sign-in does not use CON-01). Replay: a listing is read-only and idempotent; the next
scheduled run (F-009) reads again.

## 12. Certification checklist

Unticked in this build; ticked by a person before any live use (NFR-INT-12, F-036).

> **Added by F-009** (source: `specs/009-joiners-movers-and-leavers/connector-specification-con-01-f009.md`, §12 Certification): unchanged; unticked; not live in this build.

- [ ] Catalogue entry complete, with owner, data classes and residency
- [ ] Approvals for the target system recorded
- [ ] Contract approved and lint clean
- [ ] Mapping spec reviewed by the data owner
- [ ] Parity tests pass in simulated and sandbox
- [ ] All five fault modes tested; no item lost
- [ ] Permissions least privilege and in the register
- [ ] Classification filter tested
- [ ] Telemetry visible end to end with the correlation ID
- [ ] Rate-limit headroom shown
- [ ] Threat model updated; security lead has reviewed
- [ ] Run book complete

Certified by: ____  Date: ____

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D11-connector-specification.md` | 2.7.0 | Template |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
