# Threat model (D04) — F-013 Record screens framework

**Ready for review.** STRIDE per element and LINDDUN for the new data flows. Drafted by the agent; the security lead
reviews (E03). Every threat has a control and a test with a pass and a fail criterion; test ids are in
`test-strategy.md`. Mocks give early warning only; evidence for access rules comes from real services (NFR-INT-11).

## Elements and trust boundaries

| Id | Element | Boundary crossed |
|---|---|---|
| E1 | Web app building blocks (browser) | user's browser → backend (TLS, bearer token) |
| E2 | Three read doors in the backend | backend → F-006 access decision → CON-08 as the signed-in user |
| E3 | Records mock (via CON-08), changed by CR-F013-01 | backend → mock (loopback TLS, mock token) |
| E4 | Start command and shared test helper | developer workstation; parts on loopback |
| E5 | Test-only proving door (DEC-F013-01) | test process → backend (simulated only) |
| E6 | F-008 elevation routes newly mounted (DEC-F013-03) | browser → backend |
| E7 | Pack generator and framework answer key | repository files; never loaded into the hub |

## STRIDE

| Id | Element | Threat (STRIDE) | Control | Test | Pass | Fail |
|---|---|---|---|---|---|---|
| T-01 | E2 | **I**: a list, record or search reply carries a record outside the user's scope or clearance | F-006 role step, store read as the user, second check `canSee` on every row (ADR-F013-02) | TS-10, TS-15 | every page equals the answer key; no hidden id in any reply | any id from `mayNotOpen` in any reply |
| T-02 | E2 | **I**: a masked field's value reaches the browser | F-006 `masked`; `maskedFields` built server-side; web shows only what it got | TS-19 | value of each masked field absent from every captured network reply | value string found in any reply |
| T-03 | E2 | **I**: a refused record is told apart from a missing one (status, body, timing class) | one `not_found` body; refusals logged alike (F-006 AM-04) | TS-20 | identical status, body bytes (except `requestId`) and page text | any difference |
| T-04 | E2 | **T/I**: a cursor from one query replayed with another, or a cursor that leaks query text | opaque cursor bound by HMAC with a per-start key; no query text inside (R-09) | TS-36 | decoded cursor holds no keyword or filter value; mismatched cursor → 400 `cursor` | query text found, or a mismatched cursor accepted |
| T-05 | E2 | **I**: a search count or "more" signal reveals a hidden match | count is visible hits of the page; cursor dropped when a hit was dropped (F-006 decision 14) | TS-13 | hidden-only term → empty state, `count` 0, no `nextCursor` | count > 0 or a cursor offered |
| T-06 | E2, E3 | **I**: sort or filter on a hidden field tells its value by the order or the matches | hidden-field filter refused (F-006 FR-010); hidden-field sort refused in backend and mock (CR-F013-01) | TS-11, TS-35 | 400 naming the field | any 200 |
| T-07 | E2 | **R**: a restricted or opinion-field read is not logged (FS-ACC-08, DC-08) | F-006 `logReturnedRows` → `AccessLog.write`; fail closed `log_unavailable` (G2 condition 1) | TS-15 | one entry per request for a restricted read; with the log unwritable: 503 `log_unavailable`, no value | no entry, two entries, or a value returned |
| T-08 | E5 | **E**: the test-only write door reaches a product start or build | module under `tests/stand-ins/`; layout test; `createBackendServer` refuses `testRoutes` unless mode `simulated` and `SRIH_TEST_HARNESS=1`; inventory checks no `/api/test/` path in the command's system | TS-30, TS-05 | import graph clean; server start with `testRoutes` and no marker throws; no `/api/test/` route answers in the command's system | any of these not so |
| T-09 | E5 | **T**: a repeat with the same Idempotency-Key gets a kept reply without a fresh access decision | proving door uses F-006 `createIdempotentReplies` and decides before replay (P7) | TS-26 | a user removed from scope between calls gets 404 and a log entry on the repeat | kept 200 returned |
| T-10 | E4 | **E**: the start runs with a connector in live mode or a tenant credential | LS-01 refuses before any part; only mock credentials made at start | TS-03 | exit 1, "Live mode is not allowed…", no part line `ready` | any part starts |
| T-11 | E4 | **I**: the start prints a credential | result lines carry names, addresses and times only; control credential in a 0600 file (existing) | TS-01 | no `MOCK-TOKEN-` or bearer in output | found |
| T-12 | E6 | **S/E**: newly mounted elevation routes skip a step (token check, rate limit, input limits) | mounted behind the same request steps as `/api/*` (DEC-F013-03) | TS-37 | no token → 401; bad request id → 400; flood → 429 | any 2xx without a valid token |
| T-13 | E1 | **T**: text a person typed runs as markup in the browser | React text nodes only; no `dangerouslySetInnerHTML` (ESLint rule and test) | TS-27 | the markup-looking pack title shows its characters as text; no element created | an element from the value |
| T-14 | E1 | **I**: a search keyword or record data goes into the address, storage or logs | POST search; view state in memory only; only a record id in the path (FE-17, BE-20) | TS-14, TS-24 | address bar, `sessionStorage`, `localStorage` and backend log hold no keyword | found |
| T-15 | E1 | **E**: an action shown that the user may not take, or an action door not decided again | actions from `allowedActions`; every door decides on the server (FR-017) | TS-17 | view-only user sees no Edit; direct call refused | Edit shown, or direct call accepted |
| T-16 | E3 | **D**: an unbounded list or search exhausts the store | `pageSize` ≤ 100; search ≤ 10,000; fields ≤ 30; filters ≤ 5; body ≤ 4,000 characters; per-client rate limit | TS-22, TS-23 | out-of-limit input → 400; over limit → 429 | accepted |
| T-17 | E7 | **I**: the answer key is loaded into the hub, telling the right answers | answer key under `data/synthetic/answer-key/`; no product import (layout test); loaded data inspected | TS-34 | no product module imports it; no answer-key value in any mock's loaded data | found |

## LINDDUN (new data flows)

| Id | Flow | Threat | Control | Test | Pass | Fail |
|---|---|---|---|---|---|---|
| P-01 | Search keyword (general-personal) browser → backend → store | **Detectability / Disclosure**: keyword in addresses, logs or analytics | POST body; never logged (BE-20); cursor holds an HMAC, not the keyword | TS-24, TS-36 | no keyword in backend log lines, URLs or cursor | found |
| P-02 | List view state in the browser | **Linkability**: a search term outlives the session | memory only; cleared at sign-out | TS-14 | after sign-out the state is empty | state remains |
| P-03 | Records with invented people's names on screens and in tests | **Identifiability** of real people | synthetic pack only; names screened (manifest decision 5); answer key never loaded | TS-32, TS-34 | pack checks pass; screening record present | a check fails |
| P-04 | Opinion fields on a record page | **Disclosure** to a user without the profile | masked by F-006; `maskedFields`; never in logs (DC-08) | TS-19 | masked for users without the profile | value shown or logged |

## Sources used

See `plan.md` "Sources used".
