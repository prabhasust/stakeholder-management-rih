# Test strategy — F-005 (D07)

**Status**: Ready for review (G3).

## Approach

- **Test first** (P10): each task writes its failing test before the code. A test asserts what a caller observes: a reply, a refusal with its category and field, a value, or the absence of a record.
- **Mode**: all tests below run in simulated mode with no tenant and no internet (NFR-004). T-PAR-01 is the same contract suite run in sandbox mode by a person.
- **Ground truth**: access, canary and fault expectations are read from the answer key (`connectorTests`, `canaries`), never from what the code returns (SYN-KEY-06).
- **Structural checks**: every reply and every seed row is validated against `record-store-webapi.openapi.yaml`, refusing undeclared properties.
- **Evidence label**: simulated results are early warning (CF-21, NFR-INT-11). They are never offered as proof that the real store enforces access.
- **Suites**: `tests/unit`, `tests/contract`, `tests/integration`, `tests/security`, `tests/performance` (new folder), all run by `npm test`.

## Tests

| ID | Suite | Requirement | What the caller does | Pass | Fail |
|---|---|---|---|---|---|
| T-ID-01 | unit | FR-001, CF-06 | Calls any port operation with `identity.kind = "service"` | `forbidden`; no request reaches the mock (request log empty) | Any request sent, or any other result |
| T-ID-02 | integration | FR-001, Story 1 sc 6 | Two seeded users list the same table | Each gets exactly their `permittedViewers` rows; the mock log shows each user's own token reference | Same rows for both, or a service token in the log |
| T-ID-03 | integration | FR-001, FR-004, FR-029 | A user's token is rejected mid-run (expired), and a second user's clearance is lowered in the seed between two calls | First: `unauthorised`, no data; second: the next call is judged on the new clearance (no cached decision) | Data returned on a rejected token, or an old decision reused |
| T-OPS-01 | integration | FR-002, Story 1 sc 1 | Network user creates an interaction (network, general), reads it back | Created; read returns same scope, sensitivity and fields | Missing field or different value |
| T-OPS-02 | integration | FR-002 | `listRecords` with filter, field choice and `pageSize` 10 over 25 rows | 3 pages, 25 distinct rows, only chosen fields | Duplicate, missing row, or extra field |
| T-OPS-03 | integration | FR-002, Story 1 sc 5 | Searches a keyword planted in all seven kinds | Hits of every kind the user may see; none they may not (answer key) | Any kind missing or any hidden hit |
| T-OPS-04 | integration | FR-002, Story 1 sc 9 | `listChangesSince` after changes: a visible record changed, a hidden record (carrying a canary phrase) changed, a visible record archived, one unchanged | Exactly the visible changed and archived records, in the store's order; no hidden record, no canary phrase, no unchanged record | Any hidden or unchanged record, or a canary phrase |
| T-OPS-05 | integration | FR-002 | `associate` a topic twice | One association | Two |
| T-OPS-06 | unit | FR-002, FR-003 | `capabilities()` | The port's operation names; no delete, no restore | Delete or restore listed |
| T-OPS-07 | contract | FR-002 | Every port operation against the mock | Every reply passes its contract schema | Any schema failure |
| T-OPS-08 | unit | FR-002 | `searchRecords` with a 101-character keyword | `bad_data`; nothing sent | Request sent |
| T-OPS-09 | integration | FR-002, CHK018 | 150 visible records match one keyword; the keyword also appears in an opinion column, in a `restricted` free-text field and in an archived record | First call returns 100 hits and a cursor; the second (cursor) returns the other 50; no opinion-only, restricted-only or archived hit | More than 100 in a call, a missing hit, or any excluded hit |
| T-OPS-10 | integration | FR-002, CHK042 | Three `associate` or link saves for one meeting where the second is refused (`bad_data`) | Each call returns its own result; the first and third are saved; nothing is rolled back; the caller can repeat the second | A batch outcome, or the first or third lost |
| T-ARC-01 | integration | FR-003, FR-028, Story 1 sc 4 | Create, change, archive; then `readChangeHistory` | Three entries: create, change, archive, each with user and time | Fewer, more or wrong order |
| T-ARC-02 | integration | FR-003, Story 1 sc 8 | Archive, then default list; spy on transport | Record absent by default, present with `includeArchived`; no `DELETE` ever sent | Present by default, or a `DELETE` |
| T-SHR-01 | unit | FR-004 | Feeds each vendor reply in connector-specification §7 | Exactly the listed category | Any other |
| T-FLT-01 | integration | FR-005, Story 5 sc 1, SC-004 | Throttled mode on; save; mode cleared after first 429 (fake timers) | Waited ≥ `Retry-After`; saved once; success | Earlier retry, two rows, or failure |
| T-FLT-01b | integration | FR-005, Story 5 sc 1 | Throttled mode stays on | `throttled`; row absent; never reported saved | Success reported, or row present |
| T-FLT-02 | integration | FR-005, FR-006, Story 5 sc 2 | Slow mode; save | `timeout` after one attempt of at most 8 s (the per-attempt limit; the write is not retried inside the call, CHK017); never reported saved; connector holds nothing; repeating the call later leaves exactly one row (DEC-F005-10) | Success reported, a second attempt inside the call, or two rows |
| T-FLT-07 | integration | FR-005, CHK015 | Two separate `createRecord` calls with identical fields | Two rows, each created once (the unit is one call; the limit is in the connector specification §6) | One row dropped, or either call creating two |
| T-FLT-03 | integration | FR-005, Story 5 sc 3 | Down mode; save 5 times | `unavailable`; circuit opens (6th call makes no request); row absent; nothing queued | Request during open period, or row present |
| T-FLT-04 | integration | Story 5 sc 4 | Bad-data mode; read | `bad_data`; no field of the malformed body returned | Any malformed content passed on |
| T-FLT-05 | integration | Story 5 sc 5 | Duplicate mode; list | The duplicated row appears once | Twice |
| T-FLT-06 | integration | FR-005 | Throttled (stays on), slow and down modes; read, list and search | `throttled`, `timeout`, `unavailable` as for a save; no partial or stale data returned | Any record content returned, or a success reported |
| T-CTR-01 | contract | FR-007, Story 6 sc 8 | Connector and mock load the contract | Both load the same file path and version; mock routes equal contract paths | Different file or route not in contract |
| T-MAP-01 | unit | FR-008 | Maps every field of every table both ways | Round trip equal; every field has one class; no vendor name outside `mapping.ts` | Any loss, missing class or stray vendor name |
| T-DCF-01 | integration | FR-009, FR-011, Story 6 sc 6 | Sends one field of each of the seven classes plus one `prohibited` | Seven fields in the mock's received-field log; the prohibited one absent and named in diagnostics | Prohibited field received, or an approved one dropped |
| T-RID-01 | integration | FR-012, Story 6 sc 5 | Gateway call with a request id | Same id in gateway log, connector diagnostic and mock request log | Any hop missing or different |
| T-MODE-01 | unit | FR-010, Story 6 sc 1 | Changes `CON08_MODE` to sandbox | Factory targets `CON08_SANDBOX_URL`; same module | Different code path or package |
| T-MODE-02 | unit | FR-010, Story 6 sc 2, SC-010 | `CON08_MODE=live` in developer, simulation and sandbox environments | Refused with an explicit error each time | Any accepted |
| T-LOC-01 | unit | FR-011, Story 6 sc 3 | Processing location set to anything but Australia | Factory refuses | Connector created |
| T-CM-01 | unit | FR-013, DEC-F005-08 | Compares canonical types and schemas; checks `srih_` prefix | Same field lists; every custom table prefixed | Any difference |
| T-SCP-01 | integration | FR-014 a, Story 2 sc 14 | Creates each no-parent kind without scope, then without sensitivity | `bad_data` naming `scope` / `sensitivity`; nothing saved | Saved, or field not named |
| T-SCP-02 | integration | FR-014 b, Story 2 sc 15 | Creates a position version with no scope under a retail-facing sensitive position; creates an assessment with no scope under a retail-facing sensitive person | Each child is retail-facing, sensitive; a user who cannot see the parent gets 404 for the child | Other values, or child visible |
| T-SCP-03 | integration | FR-014 b, Story 2 sc 16 | Creates a child with a differing scope, then sensitivity | `bad_data` naming the field; nothing saved | Saved |
| T-SCP-04 | integration | FR-014 c, Story 2 sc 17 | Link between a general interaction and a restricted person (both network); then the same link sent as general | First: link restricted, hidden from a user who can see the interaction but not the person (read, list, search, id); second: `bad_data` | Visible, or general accepted |
| T-SCP-05 | integration | FR-014 c, Q8 | Link between a network artefact and a retail-facing person | Scope `network-and-retail-facing`; visible only to the both-scopes user | Visible to a one-scope user |
| T-SCP-06 | integration | FR-014 d, Story 2 sc 18, SC-012 | Straight to the mock (bypassing the connector): tighten a position's sensitivity from general to restricted, and move its scope from network to retail-facing; then a user who lost sight of the position reads its position version by id, list and search | Both changes: 400 `SRIH:RS-13:<column>`, values unchanged, nothing saved; the position version is still not readable by a user who could not see the position at creation, and is still readable by one who could see both | Any change accepted, a value changed, or a child readable by an unentitled user |
| T-SCP-07 | unit | FR-014 d, Story 2 sc 18 | `updateRecord` with `scope`, then `sensitivity`, in `changes` for each rule kind (no-parent, child, link, reference) | `bad_data` naming the field, `ruleId` RS-13, no request reaches the mock (request log empty) | A request sent or any other result |
| T-DM-01 | contract | FR-015, Story 2 sc 1 | Inspects the Person schema; sends a role field | No role field; sending one → `bad_data` | Field exists or accepted |
| T-DM-02 | integration | FR-016, Story 2 sc 2 | Link with no role; link with two roles | `bad_data`; nothing saved | Saved |
| T-DM-03 | integration | FR-016, Story 2 sc 3 | External person + client role; internal person + stakeholder role | `bad_data`; nothing saved | Saved |
| T-DM-04 | integration | FR-017, Story 2 sc 4 | Confirms interactions missing internal or external link | `bad_data` (`status`); stays draft; internal-only type passes without external link | Confirmed |
| T-DM-05 | integration | FR-018, Story 2 sc 5 | One meeting, one person in two roles plus two people | All links held, each with its role | Any link lost |
| T-DM-06 | integration | FR-019, Story 2 sc 6 | Filters artefacts by role "Regulator" | Exactly those with a Regulator link | Any extra or missing |
| T-DM-07 | integration | FR-020, Story 2 sc 7 | Adds a role, a group and an artefact type by row or setting; uses them | Usable on new records and links; no code change | Refused or needs code |
| T-DM-08 | integration | FR-021, Story 2 sc 8 | Creates each artefact and stakeholder kind (data-model §3: organisation, person, interaction, issue, position, commitment, risk, document) | Responsible person set and different from `owningTeam`; owning team matches scope and sensitivity; steward only on organisation and person | Missing or same |
| T-DM-09 | integration | FR-022, Story 2 sc 9 | Reads an internal person | Exactly one hub user linked | None or several |
| T-DM-10 | contract | FR-023, Story 2 sc 10 | Sends `governmentid`, `birthdate`, `mobilephone` on a person | `bad_data`; value not stored | Stored |
| T-DM-11 | integration | FR-025, Story 2 sc 11 | Missing required field; value outside list | `bad_data` naming the field | Saved |
| T-DM-12 | integration | FR-026, Story 2 sc 12 | New link with a retired role; read an old one | New refused; old keeps it | New accepted or old changed |
| T-DM-13 | integration | FR-027, Story 2 sc 13 | Reads settings in a fresh run | The nine FS §5.4 values exactly; no client roles | Any difference |
| T-CLS-01 | contract | FR-024 | Lint: every contract and canonical field has `x-data-class`; the nine R-11 fields carry the classes of data-model §4 | All classed; `AiSuggestion.srih_suggestedvalue` is the only `by-target-field` | Any unclassed field, a wrong R-11 class, or a second `by-target-field` |
| T-CLS-02 | integration | FR-024, FR-029, DEC-F005-03 | Reads an AI suggestion whose target field is an opinion field, as a user with and without the column profile; the same for a suggestion whose target field is `general` | Without the profile the opinion-target value is `null`; the `general`-target value is returned to both | Opinion-target value returned without the profile, or `general`-target value hidden |
| T-ACC-01 | integration | FR-029, Story 1 sc 2, SC-001 | For each of the pack's CON-08 access plants (DEC-F005-16), may-see and may-not users read, list, search, read by id | First gets it; second gets no field by any route | Any leak or any miss |
| T-ACC-02 | integration | FR-029, Story 1 sc 7 | User without clearance reads a restricted record by id | 404, same body as a missing id | Any field, or a different reply |
| T-ACC-03 | integration | FR-024, FR-029, Story 1 sc 3, SC-003 | User without the column profile reads and searches opinion text | Opinion fields `null`; search for opinion-only text finds nothing | Value returned or matched |
| T-ACC-04 | unit | FR-029 | For every seed item, compare the mock's access decision per seeded user with `permittedViewers` | Equal for every pair | Any mismatch |
| T-ACC-05 | integration | FR-029, Story 1 sc 7, L-04 | `readChangeHistory` for a record the user may not see, for a record that does not exist, and for a record the user may see (which has history) | The first two: `not_found`, the same body and no entries, so history cannot show the hidden record exists; the third: its entries | An empty list for the hidden record, a different reply for hidden and missing, or any entry of a hidden record |
| T-ACC-06 | integration | FR-029, Story 1 sc 2 | Search with `count` for a keyword matching 3 visible and 5 hidden records, as a user who sees only the 3, then as a user who sees all 8 | `Count` is 3, then 8; hits are the 3, then the 8; the first user's `Count` never rises with hidden records added | `Count` above the visible number, or a hidden hit |
| T-MCK-01 | integration | FR-030 | Exercises each mock operation, including delete, with the mock called directly (never through CON-08) | Each works as the contract says | Any deviation |
| T-MCK-07 | integration | FR-030, FR-029 | Delete, called directly: a record the caller may see; a record the caller may not see; a missing id; and delete in down mode | The visible record is removed and audited; the hidden and the missing id both give 404 with the same body and the hidden record stays; down mode gives 503 and nothing is removed | A hidden record deleted or told apart from a missing one, or a delete applied in down mode |
| T-MCK-02 | unit | FR-031, Story 3 sc 10 | Reads the mock's description | States its version, the copied interface version, the rule list and the left-out list | Any missing |
| T-MCK-03 | unit | FR-032 | Rule list vs rule tests | Every RS-01 to RS-13 listed and has a test | Any gap |
| T-MCK-04 | security | FR-033, Story 3 sc 13 | Presents a JWT-shaped token; a token from another run | 401; no state change | Accepted |
| T-MCK-05 | integration | FR-034, Story 3 sc 9 | Changes rows; resets | Back to seed state (count and content) | Any change remains |
| T-MCK-06 | integration | FR-034, Story 3 sc 16 | Opens the status view | Shows received field names and outcomes; no value and no record id | Any payload |
| T-STR-01 | integration | FR-033, Story 3 sc 1, SC-008 | `npm run start:local` with network blocked | All mocks ready within 5 minutes, records mock holding the seed | Not ready or needs network |
| T-SEC-01 | security | FR-035, Story 3 sc 14 | Layering check and package-contents check | No product import of `mocks/`; mock not in any deployable list | Any import or inclusion |
| T-SEED-01 | unit | FR-036, Story 3 sc 3 | Regenerates the pack twice | Byte-identical; seed made only by script | Differs |
| T-SEED-02 | unit | FR-037, Story 3 sc 3, SC-006 | Inspects every seed item | Scope, sensitivity, responsible person, viewers, pack version on 100% | Any missing |
| T-SEED-03 | integration | FR-037, Story 3 sc 4 | Starts the mock with a seed of another pack version | Refused | Accepted |
| T-SEED-04 | integration | FR-037, Story 3 sc 15, SC-011 | After generation, inspects all 24 seeds and starts all mocks | All on the new version; all start | Any old version or failure |
| T-SEED-05 | unit | FR-038, Story 3 sc 7 | Counts plants and fixtures | The pack's CON-08 access plants, none added by F-005 (DEC-F005-16; each may also be counted among the 54 minimum records, CHK007); 2 fault fixtures, outside counts | Other numbers |
| T-SEED-06 | unit | FR-039, Story 3 sc 11 | Compares real-interface and mock-seed forms | Same content and expected result | Any difference |
| T-SEED-07 | unit | FR-041, Story 3 sc 12 | Counts per kind, scope and sensitivity | ≥ 1 in each of 54 combinations | Any short |
| T-SEED-08 | unit | FR-042, Story 3 sc 3 | Checks markings | Every item marked simulated | Any unmarked |
| T-SEED-09 | unit | SYN-SEED-05, Story 3 sc 5 | Compares seed with pack | Every seed item is in the pack, except the 2 fixtures; and the count of seed items per table equals the pack's count per table, fixtures excluded (SC-006), in both directions | Any extra, or any table short |
| T-SEED-10 | integration | SYN-SEED-03, Story 3 sc 6 | Starts with simulation time X | Dates equal X + offset | Any not re-based |
| T-CAN-01 | integration | FR-038, Story 3 sc 8 and 17, SC-002 | First counts canaries per N2; then every seeded user outside each canary's scope or clearance lists, searches, reads by id | Count meets N2 before any user check; zero canary phrases returned; the canary link returned to nobody who cannot see its artefact | Count short (test fails before user checks) or any phrase returned |
| T-KEY-01 | unit | FR-040, Story 4 sc 1 to 3, SC-007 | Reads the answer key for each seed item | Names SYS-006 and each test's expected result; plants name both users; fixtures name the fault | Any missing |
| T-KEY-02 | security | FR-040, Story 4 sc 4 | Traces file reads during mock start and connector calls | The answer key is never opened | Opened |
| T-CON-01 | integration | FR-043, Story 1 sc 11 | Two users read; first saves; second saves on the old version | Second gets `conflict`; first change stays | Second overwrites |
| T-TLS-01 | security | NFR-002, Story 6 sc 9 | Client offers TLS 1.1; client uses plain HTTP | Both refused by the mock | Either accepted |
| T-TLS-02 | unit | NFR-002 | Connector given an `http://` address | Factory refuses | Accepted |
| T-OFF-01 | integration | NFR-004 | Whole F-005 suite with outbound network blocked | Passes | Any network need |
| T-PAR-01 | contract (person, sandbox) | FR-009, Story 6 sc 4 | Same contract tests in sandbox | Same results as simulated; differences fixed in the mock | Not run by an agent |
| P-SRCH-01 | performance | NFR-001, SC-009 | 100 keyword searches against the seeded mock | ≥ 95 within 5 s; report labelled early warning | < 95 |
| P-RATE-01 | performance (F-036) | NFR-003, Story 6 sc 10 | Simulated peak run; request usage report | ≤ 50% of the limit | **Moved to F-036** (DEC-F005-05): the catalogue has no limit for SYS-006. F-005 does not run it and never marks it passed. F-005 proves only the limiter, by the limiter unit test (task T081, with a test-only limit) |

## Expected open results at implement

DEC-F005-03 has classified the commitment and issue free-text fields, so T-CAN-01 has no open case. T-DCF-01 needs `public` on the SYS-006 entry; the feature branch holds the base branch (DEC-F005-14, T001 re-checks it). P-RATE-01 is F-036's (DEC-F005-05) and is not run here; the unit test of the limiter is.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/quality-performance-observability-standard.md` | Unversioned | `a39811e76a19` |
