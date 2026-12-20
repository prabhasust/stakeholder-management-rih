# Data model (Phase 1): Dynamics 365, Power Apps and Power Pages connectors (F-039)

**Ready for review.** Proposal for G3, written 2026-12-18. Every identifier below (operation, outcome, reason, state, setting, rule id, item kind) is spelled the same way in `plan.md`, `contracts/`, the connector and mock specifications, and `docs/architecture/architecture.md` §34. **Source** items cite the spec. Everything else is a **Proposal** with its decision id from `plan.md` "Decisions and waivers".

## 1. Outcomes, reasons and states (one list, reused)

| Name | Values | Defined by | Reused or new |
|---|---|---|---|
| Error category | `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate` (the spec's nine: not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate) | `connectors/shared/result.ts` `SHARED_ERROR_CATEGORIES` (F-002) | Reused. No connector in F-039 raises any other category (FR-010, T-ERR-01) |
| Disabled reason | `live_refused`, `location_not_approved`, `setting_missing` | CON-23 `disabledReason` (F-041) | Reused. Spelling copied; the type is redeclared per connector (connectors are independent) |
| Held-back reason | `no_class_approved`, `location_not_approved` | BFF `LogReason` (F-041) | Reused |
| Connector health | `state`: `available`, `unavailable`, `unknown`; `mode`: `simulated`, `sandbox`, `live`, `disabled` | CON-23 `SaasHealth` (F-041) | Reused |
| Caller application | `web-app`, `power-app`, `unknown` | `services/bff/src/auth/caller-application.ts` | **New** (ADR-F039-03) |
| BFF log reasons added | `action_not_offered`, `caller_not_allowed_on_route` | `services/bff/src/logging/auth-log.ts` | **New** (CR-F039-03) |
| Door value | `backend-for-frontend` | `services/bff/src/access/refusal-log.ts` `BFF_DOOR` | Reused. The app-action routes are BFF routes, so no new door value is added (P3) |
| Mock fault mode | `none`, `down`, `slow`, `throttled`, `bad_data`, `duplicate` | `mocks/shared/fault-modes.ts` (F-002) | Reused |

## 2. The catalogue entry and location rule (FR-013; ADR-F039-04)

`connectors/shared/catalogue-entry.ts` (**new shared module**; CR-F039-01):

| Export | Meaning |
|---|---|
| `CATALOGUE_PATH` | `governance/semantics/integration-catalogue.yaml`. Moved from `connectors/saas-product/settings.ts`, which re-exports it |
| `readCatalogueEntry(systemId, cataloguePath?)` → `{ dataClasses: string[]; residency: string \| undefined }` | Read on **every** call that would carry data. No entry means `{ dataClasses: [], residency: undefined }` |
| `recordedLocationIsAustralia(residency)` → `boolean` | `true` only for `Australia`, `Australia geography`, `australiaeast`, `australiasoutheast`, `australiacentral`, `australiacentral2`. `false` for no value, an empty value, any text containing `<` or `>` (a placeholder), or anything else (DEC-F039-02) |

**Order of checks** for every CON-19 and CON-21 operation that would read data, and for every CON-20 reply. The same order applies in every mode (DEC-F039-02):

1. Mode: `live` → disabled, `live_refused` (F-002 `selectConnectorMode`).
2. Settings present → otherwise disabled, `setting_missing`.
3. `recordedLocationIsAustralia(entry.residency)` → otherwise disabled, `location_not_approved`. **Today, SYS-015 and SYS-019 stop here.**
4. `entry.dataClasses` non-empty → otherwise `forbidden`, `no_class_approved`, with no call (CON-19, CON-21), or a reply with every field held back (CON-20). **Today, SYS-024 stops here.**
5. Per field, F-002 `filterDataClasses` with the field's class (§3) against `entry.dataClasses`. A field whose class is unknown is dropped (P7). `restricted` and `opinion` are dropped whatever the catalogue says (FR-013).

A disabled connector answers every data operation `forbidden` with its disabled reason. It answers `health()` with `{ state: "unknown", mode: "disabled" }` and makes **no** network call. That is the "enabling is refused" of FR-013. The refusal is decided at the first operation, not only at start-up, because the catalogue is read on every call.

**Test-only catalogue view** (DEC-F039-03): the factory option `testOnlyCatalogueEntry: { dataClasses, residency }` replaces steps 3 and 4. It is accepted only when `mode === "simulated"` and `NODE_ENV === "test"`, and it is never read from settings or the environment.

## 3. Field mapping (one place per connector; FR-003, FR-015)

### 3.1 CON-19 `connectors/dynamics-365/mapping.ts`

| Hub field (port) | Dynamics 365 column [Confirm] | Data class | Passed on? |
|---|---|---|---|
| `DynamicsAccount.accountId` | `accountid` | `general` | When `general` is approved |
| `DynamicsAccount.organisationName` | `name` | `public` | When `public` is approved |
| `DynamicsAccount.website` | `websiteurl` | `public` | When `public` is approved |
| `DynamicsAccount.city` | `address1_city` | `general` | When `general` is approved |
| `DynamicsContact.contactId` | `contactid` | `general` | When `general` is approved |
| `DynamicsContact.fullName` | `fullname` | `general-personal` | When `general-personal` is approved |
| `DynamicsContact.positionTitle` | `jobtitle` | `general-personal` | As above. Returned exactly as Dynamics 365 holds it, even when out of date (FR-018) |
| `DynamicsContact.workEmail` | `emailaddress1` | `general-personal` | As above |
| `DynamicsContact.workPhone` | `telephone1` | `general-personal` | As above |
| `DynamicsContact.accountId` | `_parentcustomerid_value` | `general` | When `general` is approved |

Every other column is **not** in `$select` and is not mapped: for example `mobilephone`, `telephone2`, `address1_*` on a contact, `birthdate`, `governmentid` and `annualincome`. A column that arrives anyway (Story 1 sc. 4, the planted test reply) is dropped and named in the diagnostic's `omittedFieldNames` (T-MAP-02). The connector never passes on a value that matches no mapped column.

### 3.2 CON-21 `connectors/power-pages/mapping.ts`

| Hub field (port) | Site table column [Confirm] (`CON21_SUBMISSION_ENTITY_SET`) | Data class | Passed on? |
|---|---|---|---|
| `PortalSubmission.submissionId` | `srih_consultationsubmissionid` | `general` | When `general` is approved |
| `PortalSubmission.consultationReference` | `srih_consultationreference` | `public` | When `public` is approved |
| `PortalSubmission.submitterName` | `srih_submittername` | `general-personal` | When `general-personal` is approved (privacy PA-04) |
| `PortalSubmission.text` | `srih_submissiontext` | `general` | When `general` is approved |
| `PortalSubmission.submittedAt` | `createdon` | `general` | When `general` is approved |

The submitter's email address, phone and any other column are not selected and not mapped.

### 3.3 CON-20 reply filter `connectors/power-apps/reply-filter.ts`

The filter receives records that the reused web-app handler has **already** decided and masked for the caller (role, scope, sensitivity, hidden fields: F-006 `access-reads.ts`). It also receives a field-to-class map, which the BFF builds from the canonical model's `x-data-class` (`packages/canonical-model/schemas.ts` `mergedProperties`). It then applies these rules (FR-006, Q8, DEC-F039-10):

| Rule | What it removes | Source |
|---|---|---|
| PAR-01 | A whole record whose `sensitivity` is `restricted`, or whose `scope` is in the current `access.ringFencedScopes` setting (today `["retail-facing"]`), even when the caller is cleared | FR-006: "`restricted` covers any record at the top sensitivity level or in a ring-fenced scope" |
| PAR-02 | Every field whose class is `restricted` or `opinion` | FR-006, FR-013 |
| PAR-03 | Every field the web app masked for this caller (`maskedFields`) | FR-006 (hidden-field rules) |
| PAR-04 | Every field whose class is not known | P7 (fail closed) |
| PAR-05 | Every field whose class is not in SYS-024's `data_classes` (today all, so nothing is left). Steps 3 and 4 of §2 apply | FR-013 |
| PAR-06 | A record with no field left is not returned. A record that is left out is not counted anywhere | Leak check "counts" (D14) |

The settings and the catalogue are read on every call, never cached (P7: decided against the current settings).

## 4. Port types (in-process; `contracts/connector-ports.md`)

| Type | Fields (all read only) |
|---|---|
| `DynamicsAccount` | §3.1 |
| `DynamicsContact` | §3.1 |
| `DynamicsPage<T>` | `items: T[]` (≤ 50), `nextPageToken: string \| null` (opaque, wraps `@odata.nextLink`), `omittedFieldNames: string[]` |
| `PortalSubmission` | §3.2 |
| `SubmissionReadResult` | `handedOn: PortalSubmission[]`, `rejected: { submissionId: string; category: "bad_data" }[]`, `duplicatesSkipped: number`, `interruptedBy: SharedErrorCategory \| null` |
| `AppActionId` | `list-stakeholders`, `read-person`, `read-organisation`, `list-organisation-people` (DEC-F039-06) |
| `AppActionReply` | `action: AppActionId`, `items: Record<string, unknown>[]` (≤ 50), `nextCursor: string \| null`, `heldBack: "no_class_approved" \| "location_not_approved" \| null` |

## 5. Offered Power App actions (FR-004, FR-005; Q3; DEC-F039-06)

| `AppActionId` | Reuses web-app operation (F-014 `register-bff.openapi.yaml`) | Hub action and role check | Query parameters accepted |
|---|---|---|---|
| `list-stakeholders` | `listStakeholders` `GET /api/v1/register/stakeholders` | `view`, through the same handler (F-006 `decideAction`) | `kind`, `pageSize` (1 to 50), `cursor` |
| `read-person` | `getPersonRecord` `GET /api/v1/register/people/{id}` | `view` | `id` (UUID) |
| `read-organisation` | `getOrganisationRecord` `GET /api/v1/register/organisations/{id}` | `view` | `id` (UUID) |
| `list-organisation-people` | `listOrganisationPeople` `GET /api/v1/register/organisations/{id}/people` | `view` | `id` (UUID), `pageSize` (1 to 50), `cursor` |

The list is a constant in `connectors/power-apps/offered-actions.ts`, not a setting, so no setting can widen it. Any other action id is refused `403 not_allowed` with reason `action_not_offered`. Any method other than GET on `/api/v1/app-actions/*` matches no route and gets `404`. Nothing is created, changed or deleted (FR-004).

## 6. Handed-on submissions (FR-008, FR-018; DEC-F039-05, DEC-F039-07)

| Item | Value |
|---|---|
| Port | `HandedOnSubmissions { has(submissionId): boolean; addAll(submissionIds: string[]): void; count(): number }` |
| Adapter in this build | In memory, inside the background service process (`services/background/src/jobs/portal-submission-read.ts` holds it). Lost on restart. A hosted store is an open decision before any hosted run (DEC-F039-07) |
| Content | Submission identifiers only (`general`). No text, name or time |
| Job | `portal-submission-read` (F-012 `Job`). **No schedule**. Started by the `test-runner` trigger or the job-control route. Each run calls `readNewSubmissions` once, keeps the counts in its run result, and keeps no submission content |

## 7. Settings (read by each connector's `settings.ts` and nothing else)

All values are test-only **Proposals** (DEC-F039-11), copied from CON-23's simulated values (Q7 of F-041). Values for the real systems are set by a person before sandbox.

| Setting | CON-19 | CON-21 | Simulated default |
|---|---|---|---|
| Mode | `CON19_MODE` | `CON21_MODE` | `simulated` |
| Address | `CON19_BASE_URL` | `CON21_BASE_URL` | `https://127.0.0.1:3464` / `https://127.0.0.1:3465` (loopback only in simulated mode) |
| Attempt time limit | `CON19_ATTEMPT_TIMEOUT_MILLISECONDS` | `CON21_ATTEMPT_TIMEOUT_MILLISECONDS` | 2,000 (below the 10-second slow mode) |
| Call budget | `CON19_TOTAL_BUDGET_MILLISECONDS` | `CON21_TOTAL_BUDGET_MILLISECONDS` | 9,000 |
| Retries after the first attempt | `CON19_RETRY_LIMIT` | `CON21_RETRY_LIMIT` | 2 |
| Back-off base | `CON19_BACK_OFF_MILLISECONDS` | `CON21_BACK_OFF_MILLISECONDS` | 200 (F-002 `calculateRetryDelay`) |
| Breaker | `CON19_BREAKER_FAILURES`, `CON19_BREAKER_OPEN_MILLISECONDS` | `CON21_…` same | 5 failures, 30,000 ms |
| Request limit | `CON19_RATE_LIMIT` | `CON21_RATE_LIMIT` | 10 per second (F-002 `createRequestRateLimiter`, which needs no data class) |
| Page size | `CON19_PAGE_SIZE` | `CON21_PAGE_SIZE` | 50 |
| Pages per call (cap) | `CON19_MAX_PAGES` | `CON21_MAX_PAGES` | 20 |
| Service token | — (user token only) | `CON21_TOKEN_URL`, `CON21_CLIENT_ID`, `CON21_CREDENTIAL_NAME` | identity mock `client_credentials`, client `srih-sim-portal-reader`, credential read by name from the `SecretStore` |
| Table | — | `CON21_SUBMISSION_ENTITY_SET` | `srih_consultationsubmissions` |

CON-20 (BFF and `connectors/power-apps/settings.ts`):

| Setting | Meaning | Simulated default |
|---|---|---|
| `CON20_MODE` | `simulated` / `sandbox` / `live` (live refused) | `simulated` |
| `CON20_POWER_APP_CLIENT_IDS` | Client application ids whose user tokens are the `power-app` caller. Empty means no Power App is trusted, and every app-action call is refused `403 not_allowed` | the identity mock's `srih-sim-power-app` |

Retried: an attempt time-out, 429, 502, 503 and 504 (IA-09). Not retried: 400, 401, 403, 404, 500, a malformed reply, a refused connection. A `Retry-After` longer than the time left in the budget gives `throttled` at once. The breaker counts only `timeout`, `unavailable` and `throttled` (as DEC-F040-11).

## 8. Seed items and pack kinds (FR-028 to FR-031; CR-F039-04)

New pack item kinds, routed by new rules in `data/synthetic/config/seed-routing.json` (R17 to R20). Each item carries `scope`, `sensitivity`, `responsiblePersonId`, `permittedViewers` (in the pack, the two mock personas `MOCK-READONLY-PERSONA` and `MOCK-TEST-PERSONA`, as every ordinary pack item does; **pr-feedback-2 point 1**), `dateOffsetDays` (→ `dateOffset`), `realInterfaceForm`, `mockSeedForm` and `simulatedMarking: true` (SYN-SEED-02). The profile is `contracts/f039-seed.schema.json`. **Seed derivation (pr-feedback-4 point 2):** the seed record's `permittedViewers` is copied from the pack item (the two personas), so a seed record carries the same scope, sensitivity and viewers as its item (`seed-routing` FR-007). Who the mocks let read the record is a second field, `seedViewers`, which `seedViewersOf` in `data/synthetic/f039-items.ts` sets: F-003 `computePermittedViewers` for the item's scope and sensitivity, or the CON-21 service identity alone for a `portal-submission`. The mocks read `seedViewers` only, so no one's access is widened or narrowed; the seed gains one field and its personas.

| Kind | Seed | Count (Local) | Built from (FR-029) | Access fields |
|---|---|---|---|---|
| `dynamics-account` | `sys-015` | 10: one per organisation with `isStakeholderOrganisation: true` (not ORG-ACT, not ORG-EVO). **Observed** 10 in `organisations/organisations.json` | The organisation's name and city | `network`, `general`. Viewers: everyone `computePermittedViewers` gives |
| `dynamics-contact` | `sys-015` | 40: one per `personKind: "government"` in `persons/cast-plan.json`. **Observed** 40 | Name, position title, work email and work phone from the cast. `accountId` is their organisation's account | `network`, `general`, except the 2 access plants |
| — of which out-of-date title | | exactly 2 (rule DSB-03: the first two contacts in cast order whose organisation has another government person get that person's position title, an existing title, so no new text is written) | | `titleOutOfDate: true` and the hub's current title in the answer key |
| — of which access plants | | exactly 2 (rule DSB-04) | | `network`, `sensitive`. Not seen by a seeded user with `network` scope and `general` clearance (U1, picked by the generator and named in the answer key); seen by SEED-USER-001 (`network`, `sensitive`) (U2). No `restricted` or ring-fenced item (FR-029) |
| `power-app-call` | `sys-024` | 20 (rule PCB-01: 5 per offered action; at least 4 by a user whose role does not grant `view`, for example SEED-USER-006 `support_admin`; the rest by SEED-USER-001 to 005). One `read-person` call names a person with a canary plant (Story 2 sc. 4) | The six seeded-user aliases; ids of existing register items | `hub-wide`, `general`; `responsiblePersonId` = the calling user |
| `portal-submission` | `sys-019` | 30 (rule PSB-01: one each from the first 30 government people in cast order, to the existing open consultation PACK-ITEM-730001) | Text from six fixed procedural templates (rule PSB-02, for example "Asks for the closing date of the consultation to be confirmed"). No decision, price, date or position stated as fact (SYN-SAF-03, SYN-SAF-04) | `hub-wide`, `general`. Viewer: the CON-21 service identity only (`SERVICE-CON-21`) |
| Fault fixtures | each seed | exactly 2 per seed (`FAULT-SYS-0nn-DUPLICATE`, `-MALFORMED`), **existing**, now with real-interface forms of the new kinds | F-003 `createFaultFixtures` | Left out of every count (FR-031) |

No restricted or opinion item is added. The canary plants of Story 2 sc. 4 are **existing** F-003 plants, and the data-class filter plants are fixtures inside the tests (FR-034). No new name is invented: every person comes from the screened cast (Manifest decision 5).

## 9. Answer-key entries (SYN-KEY-06; FR-032; DEC-F039-09)

One entry per new item and per fixture, added by `data/synthetic/f039-answer-key.ts`. Its shape is in `contracts/f039-seed.schema.json` `$defs.AnswerKeyEntry`:

| Field | Meaning |
|---|---|
| `itemId`, `seededBackends` (`["SYS-015"]` etc.) | As F-003 `ConnectorAnswerKeyEntry` |
| `catalogueVersion` | The catalogue version the key was built against (`2.7.0` today) |
| `asCatalogued` | Expected results with the catalogue as it stands. Today: CON-19 `{ "T-IT69": "forbidden:location_not_approved" }`, CON-21 `{ "T-IT117": "forbidden:location_not_approved" }`, CON-20 `{ "T-IT116": "allowed:held_back" \| "refused:not_allowed" }` |
| `withTestOnlyCatalogueView` | Expected results under the test-only view (P-01's classes, `Australia`): `visibleTo: [user aliases]`, `notVisibleTo`, `titleOutOfDate`, `handedOnOnce: true`, `appCallOutcome: "success" \| "refused"`, `returnedFields: [names]`, `leftOut: ["restricted", "opinion"]` |
| `faultTests` | Per fault mode applicable to the backend: the outcome (for example `{ "duplicate": "handed_on_once" }`) |

The answer key is never loaded into the hub (FR-032): a test-only path, checked by dependency-cruiser `product-code-never-imports-mocks` and T-KEY-03.

## 10. Mock state and rules

| Mock | Folder, port | State | Rules |
|---|---|---|---|
| Dynamics 365 mock | `mocks/dynamics-365/`, HTTPS `127.0.0.1:3464` | accounts and contacts from `sys-015`, per run | DYN-01 token from the identity mock, user (`idtyp` user) only; a real, app or missing token gets 401. DYN-02 only items whose `seedViewers` holds the caller. A hidden item's read is 404, the same as a missing one. DYN-03 `$select` limited to the copied columns, otherwise 400. DYN-04 server paging (`Prefer: odata.maxpagesize` ≤ 100, `@odata.nextLink`). DYN-05 any other entity set or method gives 404 or 405 in the OData error format. DYN-06 records every call: method, path, query, caller oid, `x-ms-client-request-id`, field names received |
| Portal site mock | `mocks/power-pages/`, HTTPS `127.0.0.1:3465` | submissions from `sys-019` | PRT-01 app token of client `srih-sim-portal-reader` only. PRT-02 list and read only; any write method gives 405. PRT-03 paging and `$filter=createdon ge`. PRT-04 the duplicate fault returns one submission twice across pages. PRT-05 the request log has no reply, message or write |
| App client mock | `mocks/power-apps-client/`, HTTPS `127.0.0.1:3466` | the 20 scripted calls from `sys-024`; the outcomes received | APC-01 tokens for each named user, with `clientApp: "power-app"`, from the identity mock (F-004 contract 1.2.0). APC-02 runs the script against the BFF on request. APC-03 records each reply's status and the **field names and classes** received, never values. APC-04 bad data sends one malformed call (unknown parameter); duplicate sends one call twice |

All three use F-002's `MockRunManager`, `loadMockSeed` (which refuses another pack version), `MockRequestLog`, `createMockRunStatus`, reset and fault switching. They import the OData helpers of `mocks/record-store/odata-query.ts` and `reply.ts` (reused).

## 11. Diagnostics (payload-free; F-002 `createPayloadFreeDiagnostic`)

Each call records target, operation, outcome, duration, retry count, `omittedFieldNames`, request id and correlation id, and nothing else. On refusal it also records `connector_disabled` with its reason (the CON-23 event name, reused). No value of any field is logged.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/spec.md` | G2 2026-12-05 | `8e0acd978bf1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `connectors/saas-product/settings.ts`, `index.ts` (Observed) | F-041 merged | see git `bb75d09e` |
| `connectors/shared/data-class-filter.ts`, `result.ts`, `mode.ts` (Observed) | F-002 | see git `bb75d09e` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` (Observed) | F-014 | see git `bb75d09e` |
| `data/synthetic/organisations/organisations.json`, `persons/cast-plan.json`, `seeded-user-aliases.ts`, `access-settings-seed.ts` (Observed) | Pack 2.31.0 | see git `bb75d09e` |
