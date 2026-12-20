# Record door conventions (F-013 FR-030, FR-031; Story 6)

**Ready for review.** The one agreed form for every record door the backend-for-frontend offers. A record door is an
operation that returns or changes records. Each rule names the merged definition it reuses (constitution P3); F-013
defines only RDC-06 and RDC-11 for the first time. A change to a reused definition goes through a change request on
its owning feature's contract (FR-031).

The convention check (`tests/contract/record-door-conventions.test.ts`, TS-22) reads every OpenAPI file listed in
`scripts/local-system/served-contracts.ts` as served by the backend, finds each operation whose path starts
`/api/v1/records` or that carries `x-srih-door-kind`, and fails naming the operation and the rule. SC-010: 0 findings.
This includes F-006's merged scope-change door (`changeRecordScopeAndSensitivity`), which gains
`x-srih-door-kind: write` by CR-F013-02 part A and is checked against RDC-01, RDC-03 to RDC-10 and RDC-12 (G3 item 1).
Spectral is not installed (F-008 OD-4); the check is a Vitest test over the parsed YAML (`yaml` 2.8.0, existing).

| Rule | Every record door… | Reused definition (owner) | Checked by |
|---|---|---|---|
| RDC-01 | declares `x-srih-door-kind: read` or `write` | F-013 (this file) | presence and value |
| RDC-02 | that lists records pages with `cursor` (opaque, `maxLength` ≤ 2048, carrying no query text) and `pageSize` with `maximum` ≤ 100 | F-005 port `pageSize` 1 to 100; F-013 R-09 | both parameters present, `maximum` ≤ 100 |
| RDC-03 | states a limit for every input: `maxLength`/`pattern`/`enum`/`format` on strings, `minimum`/`maximum` on numbers, `maxItems` on arrays, `maxProperties` on objects | API-05, API-06 | every parameter and request-body property |
| RDC-04 | that is `write` takes the `Idempotency-Key` header (uuid, 24-hour window, decide before replay) | F-006 `components/parameters/IdempotencyKey`; constitution P7 | parameter present and referenced, not copied |
| RDC-05 | takes the `X-Request-Id` parameter and returns the `X-Request-Id` header on every response | F-006 `RequestId`; F-004 `request-id.ts` | parameter and header on every response |
| RDC-06 | names filterable and sortable fields only from the table's list in `services/bff/src/records/record-door-fields.ts` | F-013 (first definition) | test reads the list; contract text points to it |
| RDC-07 | gives every error as `application/problem+json` with F-006's `Problem` schema (type on the one shared list, plain-words title, status, detail, `requestId` as the correlation identifier, optional `field`), with no internal detail | F-006 `Problem`, whose type list gains `identity_unavailable` and `outcome_unknown` by CR-F013-02 part B (G3 items 3 and 5) | every 4xx/5xx response references the shared schema; every type the backend sends is in its enum |
| RDC-08 | gives one reply for a record the user may not see and one that does not exist (404 `not_found`) | F-006 AM-04; FS-ACC-04 | single-record doors declare 404 and no 403 for a hidden record |
| RDC-09 | declares `401` (`not_signed_in`), `403` (`not_allowed`), `429` (`throttled`, `Retry-After`) and `503` | F-004, F-006 | responses present |
| RDC-10 | declares `security: HubUserToken` (F-006's scheme by reference) | F-006 | present |
| RDC-11 | that is `read` and returns records is registered with the access probe (`x-srih-access-probe: <door id>`) | F-013 (first definition); F-043 `DoorRegistry` ids | present and a valid F-043 door id |
| RDC-12 | sets `additionalProperties: false` on every request and response object | API-07 | every object schema |
| RDC-13 | that returns records runs F-006's read sequence and writes the access-log entry it requires, failing closed with `log_unavailable` | F-006 `access-model-port.md` §3; G2 condition 1 | code review (E06) and TS-15, not the YAML check |
| RDC-14 | Every served read door (each `get`, and each `post` not declared `x-srih-door-kind: write`) declares `x-srih-role-lens`: `required`, `served-by:<operationId>`, `not-a-list` with a reason, or `no-six-type-records`. A `required` door takes `internalRole` and `externalRole`, or `lens` in a body, and applies the lens before any cut, page or count | F-015 CR-F015-02 A (`specs/015-role-lens`); ADR-F015-06 | `tests/system/role-lens-coverage.test.ts` (TS-14) |

## The web app side

- The records client (`apps/web/src/shared/records/records-client.ts`) sends a new `X-Request-Id` per request and,
  on every write, one `Idempotency-Key` per user action that every retry of that action reuses (FR-024).
- It turns each problem type into one plain-words message per context (read or save), with no code, status number
  or identifier (FR-034, DEC-F013-06): `apps/web/src/shared/records/problem-messages.ts`.

| Problem type | Read context (list, record, search) | Save context (form) |
|---|---|---|
| `bad_request` (field named) | "Something in this request could not be used. Try again." | Message beside the named field: what to change (FR-022) |
| `not_signed_in` | F-004's sign-in message | F-004's sign-in message; "Your change was not saved." |
| `not_allowed` | "You don't have access to this." | "You can't make this change. Nothing was changed." |
| `not_found` | "We can't find that record. It may have been removed, or the address may be wrong." + link to Home (FR-020) | same |
| `conflict` | — | "Someone changed this first. Nothing was changed." + **Reload** (FR-026) |
| `throttled` | "The hub is busy right now. Try again in a minute." | "The hub is busy right now. Your change was not saved. Try again in a minute." (Story 4 scenario 4) |
| `unavailable` | "Something went wrong getting these records. Try again." + **Try again** | "The hub could not save this change. Nothing was changed. Try again." |
| `outcome_unknown` (its own type by CR-F013-02 part B; the client recognises it by type, never by title text, G3 item 5; TS-38) | — | "The hub could not confirm the change." and "Open the record again to see whether it changed before you try again." (Story 4 scenario 5) |
| `log_unavailable` | "The hub could not record this request, so nothing is shown. Try again later." | "The hub could not record this change. Nothing was changed. Try again later." |
| `identity_unavailable` | F-004's message | F-004's message |
| no answer (network) | "The hub is not available right now. Try again in a few minutes." | "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes." (Story 4 scenario 6) |

Words marked as the spec's are quoted from `spec.md`; the others are **Proposal** wording for the product owner to
confirm (A-04 style, settings the client may change).
