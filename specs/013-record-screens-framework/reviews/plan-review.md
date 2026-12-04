# Independent review: plan gate

Blocking findings: 3

Pass: 1. Reviewed against E02 (architecture plan review) and E03 (security threat review), and against the
"Plan and checklist" items in `prompts/author-self-check.md`. Read only; no reviewed file changed.

**First item: the spec changed after G2 (expected).** `check_gate.py --gate G2` reports G2 as STALE only because
`spec.md` changed after approval (Observed). `--baseline` passes (Observed). The changes are the G2-mandated ones
listed in `checklists/spec-changes.md` SCH-01 to SCH-18: the logging sequence and `log_unavailable` (FR-032, Story 6
s6, SC-011), Q2 option (a) (FR-028, Story 4 s12), Story 5 and FR-029 moved to F-016, the table/cards toggle, the
status pill, the list slots, the data-class changes, and FR-043 and FR-044. Approving G3 re-approves the spec as it
now stands. The plan was reviewed against that spec.

## Blocking

- `contracts/record-door-conventions.md` RDC-01 and the convention-check scope (lines 8–10), with
  `test-strategy.md` TS-22 and spec SC-010: the check runs on every operation "whose path starts `/api/v1/records`"
  in every served contract. F-006's merged `access-bff.openapi.yaml` serves
  `POST /api/v1/records/{table}/{id}/scope-change` (`changeRecordScopeAndSensitivity`), and that contract has no
  `x-srih-door-kind` anywhere (Observed). So TS-22 cannot reach SC-010's "0 findings" without either editing F-006's
  merged contract (which FR-031 says needs a change request) or weakening the check. The plan names neither.
  Fix: add a named decision with an owner, due by G3: either (a) a CR on F-006's contract that adds
  `x-srih-door-kind: write` to the scope-change operation (and checks it against RDC-03 to RDC-10 and RDC-12), or
  (b) a stated rule that the check applies to contracts from F-013 on, with SC-010 reworded to match.
- `architecture/ADR-F013-01-one-system-definition.md` Consequences, bullet 2: "Moving the older tests is not in
  scope (no requirement)." That contradicts FR-004: "Every test that needs the running system MUST use the helper."
  Eight test files start parts by hand today through `startLocalMockSuite`, `startLocalSuite`,
  `startLocalSimulation` or `startBackgroundSimulated` (Observed):
  - `tests/security/start-token.test.ts`
  - `tests/integration/local-start*.test.ts` (four files)
  - `tests/integration/access-started-backend.test.ts`
  - `tests/integration/start-background.test.ts`
  - `tests/e2e/global-setup.ts`

  Only the e2e global setup is planned to move (test-strategy line 22). As planned, the built feature would not meet
  FR-004. Fix: either put moving those tests onto `startSystem()` in scope, with a TS row that fails on any test
  importing the old start functions, or have the product owner reword FR-004 to "every test added from F-013 on" at
  this gate, and record that in `spec-changes.md`.
- `contracts/records-bff.openapi.yaml` `components/schemas/Problem` and the 503 `Unavailable` response, with
  `data-model.md` §4 and `record-door-conventions.md` RDC-07: the new doors reference F-006's `Problem` schema "unchanged".
  That schema's `type` enum does not contain `urn:srih:problem:identity_unavailable` (Observed,
  `access-bff.openapi.yaml` lines 545–553). The backend sends exactly that type with 503 when the identity service is
  down (`services/bff/src/api/problem.ts` line 37; `server.ts` line 136). So the read doors will send replies that
  break their own declared contract. FR-030 ("type on the one shared list") and the "responses match the contract
  exactly" check at G5 are undecided. Data-model §4 says "F-006's Problem schema, unchanged" and "plus F-004's
  `identity_unavailable`", and those two statements contradict each other. Fix: a named decision by G3, either a CR on F-006's
  contract that adds `identity_unavailable` to the enum (FR-031 route), or a statement that identity outages are
  answered before the record doors with a declared type. Then make data-model §4, RDC-07 and the OpenAPI agree.

## Worth fixing

- `spec.md` Clarifications "G2 decisions", Q2 bullet (line 28) says "Story 4 scenarios **9 and 11** are proved
  through the started system's records mock…". FR-028, Story 4 scenario 12, R-11, ADR-F013-04 and TS-25 say
  scenarios **2 to 11**. The G2 record says "9 and 11". Widening the proof to 2 to 11 is reasonable, because no merged
  write door shows any of them. But it is the agent's reading, not G2's text, and `spec-changes.md` SCH-05 says "Nothing here
  is the agent's own decision". Fix: make the Clarifications bullet match FR-028, and list the widening in
  `spec-changes.md` as a proposal under DEC-F013-01 so the approver sees it.
- `record-door-conventions.md` line 45 and R-10: the web client recognises `outcome_unknown` by matching the problem
  **title** text. Titles are plain words that may be reworded (A-04 says words are settings). A title change would
  silently turn "could not confirm" into "could not save", the exact false message FR-025 forbids. Fix: key it on
  something machine-stable, such as a fixed `detail` key or a status plus type rule agreed with F-006, or raise
  OI-F013-03's CR now. At minimum, add a test that fails if F-006's title changes.
- `governance/packs/013-record-screens-framework/G3-pack.md` §4: it says `check_gate.py --gate G2` "Passed
  (Observed)". Now it reports G2 STALE (Observed in this review), as expected after the spec change. Fix: report the
  STALE result and its reason.
- `plan.md` "Decisions and waivers" OI-F013-01 (and G3 pack §5): the owner is "a person" and the deadline is "before
  sandbox mode". The self-check asks for a named owner and a gate. Fix: name the role (for example architect, F-005
  owner) and a gate (for example G5, or the F-005 sandbox hand-off).
- `test-strategy.md` TS-09 covers Story 1 scenario 8 only for "the proving pages open". The scenario says "every
  screen a merged feature has built can be opened". Fix: have TS-09 open every page registered in the shell's page
  list.
- `test-strategy.md` TS-11 (sort): the answer key holds only the default order (schema `visible`). So the expected
  sorted order is computed inside the test, which goes against FR-042 ("compare … with that user's answer-key
  entry"). Fix: add the order for each sortable column of the proving lists to the answer key, or state how TS-11
  derives it from answer-key data.
- `test-strategy.md` TS-21 does not check FR-044's "each running the same code as its button". Fix: add an assertion
  that the palette entry and the button call the same handler, for example both produce the same request.
- `data-model.md` §3 and R-09: the cursor's HMAC key is made at each backend start and held only in memory.
  ADVISORY: with more than one hosted backend instance (F-011), a cursor from one instance fails on another, and
  every Next could reload page 1. Fix: record a hand-off to F-011 (shared key or instance affinity) in
  "Cross-feature dependencies".
- `data-model.md` §6 and `plan.md` "Performance and reliability": `RecordList` takes the page size from the
  setting. So the web never sends `pageSize`, and every list request costs an extra Dataverse settings read.
  ADVISORY: state whether the block sends the page size it was given, or whether the backend may keep the
  page-size setting (which is not an access setting) for a short time. Count it in TS-29 either way.
- `threat-model.md` elements E1 to E7 do not include the background service that the start command now launches
  with the flows-mock run credential as its CON-09 key (LS-02), or its job-control routes that the inventory calls.
  E03 check 9 asks for every inbound entry point. Fix: add an element with at least the credential hand-off (not
  printed, not written outside the 0600 file) and the job-control token checks, each with a test.
- `research.md` R-14 and TS-31: the proving page is excluded at runtime by the web settings' mode, so its code ships
  in every build. ADVISORY: consider excluding it at build time, or have TS-31 also check that a sandbox build's
  bundle holds no `/framework/records` route.

### Proposals the approver decides at this gate

None of the Q1 to Q5 defaults is still pending: G2 confirmed them. These plan proposals are open, and the person decides them by approving:

| ID | Proposal | Conflicts with an approved source? |
|---|---|---|
| DEC-F013-01 | Test-only proving write door, mounted by the helper only (`testRoutes`, simulated plus `SRIH_TEST_HARNESS=1`) | No. It fits G2 option (a). See the worth-fixing item on "9 and 11" against "2 to 11" |
| DEC-F013-02 | Proving page at `/framework/records/…`, simulated builds only | No |
| DEC-F013-03 | Mount F-008 elevation routes at `/bff/v1/…` behind the same request steps | No |
| DEC-F013-04 | CR-F013-01 on F-005 (sort; one-table, chosen-fields search) | No. G2 asked for exactly this CR or proof |
| DEC-F013-05 | Pack 2.5.0, every seed re-derived (stops if `sys-001.json` changes, OI-F013-02) | No |
| DEC-F013-06 | One message per problem type per context; proposed words | No |
| DEC-F013-07 | Move 5 unused components to a follow-up feature (decided at G4) | No, as long as it is decided at G4 as G2 says |
| DEC-F013-08 | Page size as a `setting` row `records.listPageSize` | No |

## Checked and found sound

- **G2 conditions 1 to 3 are applied in the spec and carried into the design.** Each read door calls F-006's merged
  `access-reads.ts` operations with no second logging path, and fails closed with `log_unavailable` (ADR-F013-02,
  architecture §9.4 S2, TS-15). There is no generic write door, and F-006's scope-change door is not the proving
  ground. Story 5 and FR-029 are handed to F-016 with the approved text hash.
- **Requirement-to-design map**: every live FR (FR-001 to FR-044 except FR-029), SC-001 to SC-011 and every
  referenced NFR maps to a component and a test (E02 check 1).
- **Constitution Check** lists all 20 principles with `GTE-…` controls that exist in `gate-catalogue.yaml` 2.7.0
  (Observed). P3, P11 and P17 have no catalogue control, and the plan says so. Open items are not marked passed:
  P5, the DEC items and GAP-F013-01 (E02 checks 2 and 11).
- **No new dependency.** The table package (`trial`) is rejected in ADR-F013-03 with real options. Vite's JS API is
  the existing pinned devDependency (E02 checks 3 and 10). The simplicity check names a requirement for each
  addition.
- **Integration decisions**: CON-08 / SYS-006 with pattern, matrix row, mock and contract for each touchpoint. No
  direct call is added (NFR-INT-06). The CR-F013-01 connector and mock change together, additively, with parity
  tests (E02 check 7; P18).
- **Custom code** stays in the web app and the backend-for-frontend. No record is stored, and the view state is in
  memory only (E02 check 8; P20).
- **Processing location** is recorded for every component: loopback locally, with the hosted region left to F-011
  (E02 check 9).
- **`docs/architecture/architecture.md` §9** is added: context, containers, four trust boundaries, data flows, and
  four text sequences, each with its failure path, using catalogue IDs (E02 checks 6 and 11).
- **Cost** is zero new licence and zero cloud cost, with the reason, a named cost owner and a proposed class.
  Rollback is stated, including the pack (E02 check 4).
- **Threat model**: STRIDE for each element and LINDDUN for the new flows. Each control is specific and each test has
  a pass and a fail criterion. The browser holds no secret. Reads run as the signed-in user, and the only service
  identity is F-006's existing one, for the access log. Live mode is refused before any part starts. The test-only
  door is gated by the server and checked by a layout test and the inventory. `SRIH_TEST_HARNESS` is only read by
  `scripts/start-local.ts`, never set, and an existing test checks that sources don't set it (Observed). Covers E03
  checks 1 to 8 and 10, apart from the background-service gap above.
- **Contract hygiene** in `records-bff.openapi.yaml`: every input has a limit, `additionalProperties: false` is set,
  401/403/429/503 are declared, 404 is used for a hidden or a missing record, and search is POST with the keyword
  class general-personal. The cursor carries no query text and is bound to its query by HMAC. The search count shows
  visible hits only.
- **Exact versions and commands**: runtime and package pins, plus build, test, lint, type check, generate, probe,
  e2e and performance commands. The one new script is named.
- **Human-owned files**: the run changed none. The working tree changes are `docs/architecture/architecture.md`, the
  G3 pack under `governance/packs/` (an agent output) and files under `specs/013-…` (Observed via `git status`). The
  agent-context update was skipped as AGENTS.md requires.
- **Sources** cite a path, a version and a 12-character hash, in `plan.md` "Sources used".
