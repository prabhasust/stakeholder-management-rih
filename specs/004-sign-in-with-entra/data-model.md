# Data Model: Sign-in with Entra ID (F-004)

**Branch**: `sdd/F-004` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

**Source**: F-004 FR-001 to FR-036, Key Entities. F-004 adds **no** Dataverse table, persistent store or copy
of a business record (P20). Everything below is one of: a setting (environment profile), a token, an
in-memory value, a log line, or a synthetic seed and answer-key file in `data/synthetic/`.

Reused without change from F-002 (`specs/002-connector-framework-and-mock/data-model.md`): `ConnectorCall`,
`ConnectorResult`, `ConnectorError` (shared categories), `ConnectorMode` (`simulated`, `sandbox`, `live`),
`RequestIdentifier` (UUID v4), `MockRun` and its states, `MockRequestLog`, `FaultMode` (`none`, `down`,
`slow`, `throttled`, `bad_data`, `duplicate`). Reused from F-003: the seed record access metadata
(`scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers`, `dateOffset`, `rebasingRuleId`,
`simulatedMarking`, `dataClass`, `realInterfaceForm`, `mockSeedForm`) and `AnswerKeyRecord.seededBackends`.

## One spelling for every identifier

These values are used, spelled exactly so, in this file, `plan.md` and every file in `contracts/`.

| Concept | Values | Where |
|---|---|---|
| Sign-in outcome (FR-035) | `signed_in`, `not_signed_in`, `not_allowed` | Answer key, log, BFF problem `type` suffix |
| Outcome to shared category (F-002) | `not_signed_in` → `unauthorised` (HTTP 401); `not_allowed` → `forbidden` (HTTP 403) | BFF, CON-01, mocks |
| Account kind (FR-035) | `hub_user_active`, `no_hub_group`, `disabled_leaver`, `gov_sim_mailbox` | Seed, answer key |
| Refusal reason | `token_missing`, `token_malformed`, `token_signature_invalid`, `token_expired`, `token_wrong_audience`, `token_wrong_issuer`, `mock_token_refused`, `guest_account`, `no_hub_group`, `group_claim_missing` | BFF log (the problem body carries only the problem `type`, not the reason) |
| Backend outcome order (plan "Backend design") | request identifier → rate limit → header and token form → mock-token guard (unverified) → signature, issuer, audience, expiry → scope → guest → hub group | BFF |
| Simulated tenant key | `evo-sim`, `gov-sim` | Mock paths, seed, profile |
| Seed item kind | `user`, `group`, `membership` | Seed |
| Name screening status | `not_screened`, `test_list_only`, `real_list` | Seed |
| Log event type | `sign_in.succeeded`, `request.refused` | BFF log |
| Backend problem type | `urn:srih:problem:not_signed_in`, `…:not_allowed`, `…:bad_request`, `…:throttled`, `…:identity_unavailable` | `bff-auth.openapi.yaml` |
| Fault mode | `none`, `down`, `slow`, `throttled`, `bad_data`, `duplicate` (F-002) | Mock control |

Expected outcome by account kind (FR-035): `hub_user_active` → `signed_in`; `no_hub_group` → `not_allowed`;
`disabled_leaver` → `not_signed_in` (no token issued); `gov_sim_mailbox` → `not_signed_in`
(`token_wrong_issuer` at the backend, or refused at sign-in by the identity service). A guest account
(FR-037) is not an account kind: the seed holds none, and the refusal (`not_allowed`, `guest_account`) is
proved with a mock token issued with the `guestAccount` override.

## Entities

### EnvironmentProfile (setting; contract `contracts/environment-profile.schema.json`)

The one place client values live (NFR-ARC-10, baseline decision 6). Profile files sit in `environments/`,
which is human-owned; tests use synthetic fixture profiles under `tests/fixtures/environment-profiles/`.

| Field | Type | Rule | Source |
|---|---|---|---|
| `schemaVersion` | `1.0.0` | Later features add sections by a new schema version | NFR-ARC-10 |
| `profileId` | string | `^[a-z0-9-]{3,64}$` | Decision 6 |
| `mode` | `simulated` \| `sandbox` \| `live` | `live` refused in a simulation environment (F-002 `selectConnectorMode`); `simulated` refused when `environment` is `client` (the schema refuses it) | FR-015, FR-007, FR-023 |
| `environment` | `developer` \| `simulation` \| `sandbox` \| `client` | F-002 `ConnectorEnvironment` | FR-015 |
| `identity.tenantId` | string | The one trusted tenant | FR-005, Q7 |
| `identity.trustedIssuer` | https URL | Exactly one; a loopback address is refused unless `mode` is `simulated` | FR-005, FR-007 |
| `identity.metadataUrl` | https URL | OpenID configuration of the trusted issuer; the same loopback refusal | R-05 |
| `identity.webClientId` | string | Public client identifier of the web app (not a secret) | FR-002 |
| `identity.backendAudience` | string | The backend's audience, `api://<bff-app-id>` shape | BE-08 |
| `identity.backendScope` | string | `api://<bff-app-id>/access_as_user` | FR-012 |
| `identity.hubGroupIds` | string[] (1..50) | Group object identifiers that make an account a hub user | FR-034 |
| `identity.clockSkewSeconds` | integer 0..300 | Default 60 | R-02 |
| `identity.keyFetchTimeLimitSeconds` | integer 1..30 | Default 5; time limit for fetching the issuer's signing keys | FR-008 |
| `identity.keyRefetchCooldownSeconds` | integer 1..3600 | Default 30; the least time between key refetches caused by an unknown key identifier (T-28) | NFR-SEC-A12 |
| `backend.rateLimit` | `{requests, unit}` | Default 120 per minute per client address on `/api/*` (DG-23, plan-only control) | T-09 |
| `signIn.slowNoticeSeconds` | integer 1..30 | Default 3 | R-12 |
| `signIn.timeLimitSeconds` | integer 2..60 | Default 8; **the profile loader refuses a value not greater than `slowNoticeSeconds`** (JSON Schema cannot compare two fields; a loader test covers it) | R-12, Story 3 scenario 2 |
| `session.timeoutMinutes` | integer 1..1440 | UST default 60; an idle time-out from the last action; the mock's token lifetime equals it | FR-009, Q3, CHK015, CHK017 |
| `session.timeoutValueStatus` | `placeholder` \| `client_policy` | UST profile: `placeholder` | Q3 |
| `directoryConnector.graphBaseUrl` | https URL | CON-01 target address; a loopback address refused unless `mode` is `simulated` | FR-015 |
| `directoryConnector.tokenUrl` | https URL | Service token address; the same loopback refusal | FR-006 |
| `directoryConnector.clientId` | string | Service identity (not a secret) | FR-013 |
| `directoryConnector.credentialName` | string | Name in the vault or vault stand-in; never the value | FR-013 |
| `directoryConnector.callTimeLimitSeconds` | integer 1..60 | Default 5 | FR-014, R-11 |
| `directoryConnector.retryLimit` | integer 0..5 | Default 3 | FR-014 |
| `directoryConnector.backOffSeconds` | integer 1..30 | Default 1 | FR-014 |
| `directoryConnector.failurePeriodSeconds` | integer 1..3600 | Default 60; how long the circuit stays open after a call has failed all its retries (CHK003) | FR-014 |
| `directoryConnector.pageSize` | integer 1..999 | Default 100 | IA-13 |
| `directoryConnector.rateLimit` | `{requests, unit}` | Default 10 per second (DG-05) | F-002 `TargetLimits` |
| `directoryConnector.processingLocation` | `Australia` | Anything else refused. Known limit until DG-10: a value the profile declares, not checked against the catalogue (CHK042) | FR-016 |
| `directoryConnector.approvedDataClasses` | string[] | `["general-personal"]` from SYS-001 | FR-016 |
| `simulatedDataMarker` | boolean | `true` in every simulation environment (FE-30) | SIM-PRN-08 |

### SimulatedTenant (identity mock, in memory)

| Field | Values | Rule |
|---|---|---|
| `tenantKey` | `evo-sim`, `gov-sim` | The two tenants of the spec (SIM-TEN-02). Wrong-issuer tests use a Gov-Sim token, including one issued for an Evo-Sim account (R-09) |
| `tenantId` | UUID-shaped, derived from the fixed seed (R-14) | Never a real tenant identifier (SIM-PRN-01) |
| `issuer` | `https://127.0.0.1:<port>/runs/<runId>/<tenantKey>/v2.0` | One per tenant |
| `mailDomain` | `evo-sim.example`, `gov-sim.example` | The two simulation domains (SIM-DAT-02) |
| `signingKey` | RS256 key pair generated at start, key identifier `MOCK-KEY-<tenantKey>-<n>` | Memory only; never written (R-07) |

### DirectoryUser (seed record, `itemKind: user`)

Canonical form used by CON-01 and the seed's `mockSeedForm`; `realInterfaceForm` is the Microsoft Graph
`user` resource with the same values (SYN-CHK-16, FR-030).

| Canonical field | Graph field | Data class | Rule |
|---|---|---|---|
| `objectId` | `id` | general-personal | UUID-shaped, deterministic (R-14) |
| `tenantKey` | (none; seed only) | general | `evo-sim` or `gov-sim` |
| `userPrincipalName` | `userPrincipalName` | general-personal | `<given>.<family>@<mailDomain>`; unique across both tenants, as Entra ID requires (generator check, plan step 3) |
| `mail` | `mail` | general-personal | Same as UPN; simulation domains only |
| `displayName` | `displayName` | general-personal | From the invented name list |
| `givenName`, `surname` | `givenName`, `surname` | general-personal | From the invented name list |
| `jobTitle` | `jobTitle` | general-personal | The verbatim SIM 6.2 persona cell, or the verbatim SYN 5.3 character cell for a storyline account (the 45 Evo-Sim accounts; a Gov-Sim account's title is a position from F-048's cast plan, because no baseline table names one); read from the baseline tables by `directory-labels.ts`, never written by the coding agent (FR-033) |
| `accountEnabled` | `accountEnabled` | general-personal | `false` only for the `disabled_leaver` |
| `accountKind` | (none; seed and answer key only) | general | One of the four account kinds |
| `personaKey` | (none) | general | SIM 6.2 persona, or `null` for the six storyline accounts |
| `storylineRole` | (none) | general | SYN 5.3 role or `null` |
| `joinedOffsetDays`, `leftOffsetDays` | (none) | general | Offsets from T: new starter `joinedOffsetDays: -30`; major projects lead `leftOffsetDays: -45` (FR-036, FR-027) |

### DirectoryGroup (seed record, `itemKind: group`)

| Canonical field | Graph field | Data class | Rule |
|---|---|---|---|
| `objectId` | `id` | general | Deterministic |
| `displayName` | `displayName` | general | `SIM ` (the simulated-data marker) plus the verbatim text of a baseline table cell: the SIM 6.2 "Persona" cell for a hub group, the SYN 5.3 "Character" cell "Others" for the non-hub group. Read by `directory-labels.ts`; never written by the coding agent (FR-033) |
| `hubGroup` | (none; seed configuration only) | general | Which groups the UST profile lists in `identity.hubGroupIds` |

**Proposal (P-08)**: one hub group per SIM 6.2 persona line (11 hub groups, named `SIM ` plus the persona
cell, for example `SIM Engager`), plus one non-hub group, `SIM Others` (from the SYN 5.3 character "Others"),
that every Evo-Sim account holds: 12 groups. Each of the 39 persona accounts holds the hub group of its own
persona line and `SIM Others`. The no-hub-group account is the connections manager (one of the six
storyline accounts, so every persona keeps an account that can sign in) and holds `SIM Others` only; the
other five storyline accounts hold the hub group `SIM Engager`. Mapping groups to roles and scopes is F-006.
Product owner confirms with P-05 at G3 (DG-06).

### GroupMembership (seed record, `itemKind: membership`)

| Field | Graph shape | Data class | Rule |
|---|---|---|---|
| `groupObjectId` | `GET /groups/{id}/members` | general-personal | Must name a seeded group |
| `memberObjectId` | member `id` | general-personal | Must name a seeded user in the same tenant |

### IdentitySeed (file `data/synthetic/seeds/sys-001.json`; contract `contracts/identity-seed.schema.json`)

| Field | Rule | Source |
|---|---|---|
| `seedName` | `sys-001` | F-002 loader |
| `packId`, `packVersion` | Pack version `2.1.0` after this feature (the next minor above the 2.0.0 the pack held; built so, pr feedback #2); mock refuses another version | FR-028 |
| `generationId` | Identifies the generation-log entry that made this seed; the seed loader finds the review record through it | FR-033 |
| `targetSysId`, `targetConId` | `SYS-001`, `CON-01` | FR-031 |
| `marker` | `SIMULATED DATA` | FR-032 |
| `tenants` | The two simulated tenants (no keys) | FR-005 |
| `nameScreening` | `{status, listKind, checkedOn}`; `not_screened`: the seed's names come from F-048's lists, screened against a test list only, but the directory step does not screen its own combined names (pr feedback #3, implementation-notes.md) | FR-032, decision 5 |
| `records` | Users, groups, memberships, each with the F-003 access metadata | FR-026 |

Counts (SC-004): 45 `user` records in `evo-sim` (`no_hub_group` at least 1 and proposed as exactly 1,
the connections manager, P-08; exactly 1 `disabled_leaver`; every other account `hub_user_active`, which is
43 when there is exactly one `no_hub_group` account) and 25 in `gov-sim` (`gov_sim_mailbox`). The fault fixtures (one duplicate,
one malformed item) are inside `records`, marked `itemKind: fault_fixture`, because the pack's rule R9 puts them in every seed; the access plant is there too, marked `access_plant`. No `faults.yaml` is written (FR-029; pr feedback #2).

**Access metadata for directory items (Proposal P-02 from the spec)**: `permittedViewers` holds the two personas the
F-048 access-plant rule requires for an ordinary item (built so; the CON-01 identity and the user are not listed, pr feedback #2); `scope` is `directory:evo-sim` or `directory:gov-sim`;
`sensitivity` is `general`; `responsiblePersonId` is the synthetic-data maintainer persona.

### AccessToken (claims; issued by Entra ID or the identity mock)

| Claim | Rule in the backend |
|---|---|
| `iss` | Equals `identity.trustedIssuer` |
| `aud` | Equals `identity.backendAudience` |
| `exp`, `nbf` | Checked with `clockSkewSeconds` |
| `oid`, `tid` | `tid` equals `identity.tenantId` |
| `groups` | At least one in `hubGroupIds`, else `not_allowed` |
| `scp` | Contains `access_as_user` |
| `acct` | `1` (guest) → `not_allowed`, reason `guest_account`; absent or `0` → member (FR-037). The claim is an optional claim on the app registration (DG-15) |
| `name`, `preferred_username` | Returned to the user in `/api/me`; never logged |
| `simulated` | Mock tokens only; read **unverified**, before the signature check; refused when `mode` is not `simulated` |
| header `kid` | `MOCK-KEY-…` for mock tokens; read **unverified**, before the signature check; refused when `mode` is not `simulated` |

### SignedInUser (response of `GET /api/me`; contract `contracts/bff-auth.openapi.yaml`)

`objectId`, `tenantId`, `displayName`, `userPrincipalName`, `groupIds`, `hubGroupIds`, `simulated`. Built
from the validated token only. Never stored.

### AuthLogEntry (backend log line; class `security`)

`time`, `eventType`, `outcome`, `reason` (refusals only), `requestId`, `objectId` (only when a validated
token supplied one; P-06, DG-03), `mode`. No name, UPN, email or token (FR-011, SC-27). It records only
requests that reach the backend. A sign-in the identity service refuses is recorded by the identity
service's own sign-in log, and in simulated mode by the identity mock's request log (`operationId`,
`outcome`, error code, request identifier; never the account name), CHK020.

### IdentityAnswerKeyEntry (file `data/synthetic/answer-key/identity-answer-key.json`; contract `contracts/identity-answer-key.schema.json`)

| Field | Rule |
|---|---|
| `itemId` | A seed record `itemId` |
| `accountKind` | For `user` items |
| `seededBackends` | `["SYS-001"]` |
| `expectedOutcome` | From the account-kind table above |
| `connectorTests` | `[{testId, expectedResult}]`, `testId` from the test list below |

Test identifiers (FR-031): `IT-102-sign-in`, `FR-005-not-signed-in`, `FR-034-not-allowed`,
`FR-037-guest-account`, `FR-035-account-kind`, `IT-124-identity-down`, `CON-01-contract-list-users`, `CON-01-contract-list-groups`,
`CON-01-contract-list-members`, `CON-01-fault-down`, `CON-01-fault-slow`, `CON-01-fault-throttled`,
`CON-01-fault-bad_data`, `CON-01-fault-duplicate`, `CON-01-data-class-filter`, `CON-01-request-identifier`,
`IT-115-parity`. The answer key is never loaded into the hub (FR-031); the existing
`tests/unit/answer-key-isolation.test.ts` is extended to this file.

### InventedNameList (input supplied by a person; contract `contracts/invented-names.schema.json`)

`listVersion`, `suppliedByRole` (a role, not a name), `suppliedOn`, `givenNames` (at least 70),
`familyNames` (at least 70). Blocking input O-03 / Q10.

### DirectoryGenerationLog (file `data/synthetic/directory/generation-log.json`)

One entry per generation and regeneration (FR-033): `generationId` (`GEN-` and a number), `generatedOn`, `packVersion`,
`configHash`, `nameListHash`, `recordCount`, `seedSha256` (the hash of the seed file, added in pr feedback #2), `checksFailed` (check identifiers), `regenerationOf`
(previous `generationId` or `null`), `baselineHashes` (the hashes of the two baseline files the labels were
read from), `review` (`{recordPath, recordSha256, outcome}`). No name is ever written to the log (CHK005).
`recordPath` is `governance/approvals/004-sign-in-with-entra/directory-review-<generationId>.yaml`. While
the record is missing, `recordSha256` is `null` and `outcome` is `pending`; when a person has added the
record, `npm run generate` reads it and writes its hash and its `outcome` (`approved` or `rejected`). The
approval record is written by the reviewing person and holds `generationId`, `outcome`, `seedSha256` (the
hash of the seed that was reviewed), the reviewer's name and the date; the seed loader
(`mocks/shared/seed-review-check.ts`) refuses a seed unless the record exists, its hash equals
`recordSha256`, `outcome` is `approved` and `seedSha256` equals the seed's hash. No record is edited by hand;
a failed check is fixed in the generator or its configuration and the step is run again.

## State transitions

**Web app session** (FR-003, FR-009, Story 1):
`signed_out → signing_in → signed_in → (timed_out | signed_out)`; `signing_in → sign_in_failed` on cancel,
refusal, fault or time limit; `sign_in_failed → signing_in` only when the user starts again. A
`signed_in` session becomes `signed_in` only after `GET /api/me` returns 200; a 401 or 403 from it ends in
`sign_in_failed` with the plain-English message for `not_signed_in` or `not_allowed`, and the MSAL cache is
cleared.

**Account at T** (FR-036): `disabled_leaver` is `accountEnabled: false` from T−45; the new starter is
`accountEnabled: true` from T−30. Changes while the mock runs are F-009.

**CON-01 circuit** (F-002; FR-014, CHK003): `closed → open` after a call fails once all retries are used;
`open → closed` after `failurePeriodSeconds`. While open, CON-01 makes no call and returns `unavailable`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `specs/002-connector-framework-and-mock/data-model.md` | G3-approved | `9a238cc8e872` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | G3-approved | `db5734ae0c5a` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
