# G3 pack — 007-document-store-connector — prepared by agent for human review

**Ready for review.** Second G3 submission, after plan feedback 1 (`specs/007-document-store-connector/review/plan-feedback-1.md`). The plan follows the G2 approval note (`governance/approvals/007-document-store-connector/G2.yaml`). **The spec changed after G2 to apply that note and feedback 1, and is re-approved at this gate** (section 6). Open items for people are in section 5; none is marked satisfied. **Contract lint (Spectral) was not run, and P5 is not marked passed** (section 7).

**How feedback 1 was applied**: (1) a file is never reachable in two places; if the promotion fails after the old item is removed it is held, unreachable, status "moving", repeated automatically within 840,000 ms, then raised as `IncompleteMove` (spec scenarios 5 and 7, FR-006, SC-004; ADR-004; tests T-MOV-05, T-MOV-09, T-MOV-12). (2) A repeat tells "removed by an earlier try" from "wrong reference" by the move's journal entry, not a 404 (port contract; T-MOV-10). (3) Delete guard reads the `from` item as the user and checks its name prefix (ADR-003; T-MOV-11). (4) Lint recorded as not run. (5) F-008 merges first; fallback dropped (DEC-F007-01). (6) CR-F007-01 names F-005 contract 1.1.0 → 1.2.0. (7) DEC-F007-07, 08, 09, 12, 16 recorded as decided. Spec changes: `checklists/spec-changes.md` rows 8 to 10.

**How feedback 2 was applied** (`review/plan-feedback-2.md`): (1) the OpenAPI blocker: line 177's description is now a quoted string with no bare brackets; the "[Confirm]" is a named open item, OI-F007-RB in `plan.md` (recycle-bin behaviour of a service delete, confirmed in sandbox mode by a person, part of DEC-F007-11). A scan of the other unquoted `summary` and `description` values found none that holds `: ` or ` #` (the only characters that break a plain scalar in block style), but **the YAML parse and the JSON parses of the two schemas were NOT run: the commands need an approval this non-interactive session cannot give. Parse all three before approving; the result is not recorded here because it is not Observed.** (2) ADR-004 Context and Option A Pros reworded to "never reachable in both; in neither only in the held state". (3) Spec OI-05 now says F-008 merges first, no stub, no fallback; `checklists/spec-changes.md` row 11. (4) architecture.md hash updated to `097a63122605` in `plan.md` and `threat-model.md`. (5) T-MOV-05 (4): in the held case the error carries `IncompleteMove`. (6) DEC-F007-05: F-006 stores the held `IncompleteMove` and shows "moving"; until F-006 lands the status shows only in F-007's own tests.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/007-document-store-connector/spec.md` (changed after G2; re-approved here) | `2ec56454077b16f5b0820a248435446b4668a5e9c415248979f77448b7867c8c` |
| `specs/007-document-store-connector/plan.md` | `849d921116c0487d0f5c418f06c52bbdc4bfeb93608f7d3c6c52c7b5539ac1fb` |
| `specs/007-document-store-connector/research.md` | `a69f37120e7bf1d17a477608c68cbd30205c1ba97162076b97a65fa5fa08ba66` |
| `specs/007-document-store-connector/data-model.md` | `0f25618e00fd616d04c17876ff23b015700a90f14304fe5c5ae0f78bb46e4087` |
| `specs/007-document-store-connector/quickstart.md` | `c2697f7ef1ba53e171c87dcf367179c0f4d79bb815f4b0bcc7b7082743c5d38f` |
| `specs/007-document-store-connector/contracts/document-store-graph.openapi.yaml` | `15ef70725b7dbc8a8df2178a7957b0036176506551e941df0bcfcd8825eab636` |
| `specs/007-document-store-connector/contracts/document-store-port.md` | `b5f8cb5b7b8122e20d296f915b89600447929f6d7810f1acb4442b8becc7f214` |
| `specs/007-document-store-connector/contracts/documents-seed.schema.json` | `87758ad1e5684956c320580d402b499c1ea4e7c272362ad4b482f0578796dc61` |
| `specs/007-document-store-connector/contracts/document-folder-layout.schema.json` | `b288c9677c9bfd36d342cdc74f78421226e68dbca59bb433b42ceeaf0a2df745` |
| `specs/007-document-store-connector/architecture/ADR-001-documents-mock-copies-graph-drive-api.md` | `0d019aa46f248013422d33f99940658333a372f6816fc0e19fe96eed9aa75652` |
| `specs/007-document-store-connector/architecture/ADR-002-document-pointer-gains-drive-id.md` | `466d13abd817a8bec1b5d86bf34eaa1e4b8095788b2b1189abcce505ea36a736` |
| `specs/007-document-store-connector/architecture/ADR-003-service-role-for-folder-setup-and-cross-scope-removal.md` | `c0b725800cc8f8d894f04803c9509712e46af8cc325d3f85cdff8b7e803cffd6` |
| `specs/007-document-store-connector/architecture/ADR-004-cross-scope-move-through-staging-subfolder.md` | `de714b5b0c70971d7ed51dc73167c4e936b5487f5e5bbd23d215eca31c35d62c` |
| `specs/007-document-store-connector/connector-specification.md` (D11) | `dc3ad3bc82d7783b8fdc6aae627457504847badf93fc94ec51bc8496ca4b155c` |
| `specs/007-document-store-connector/mock-specification.md` (D15) | `b84aede3b55774627301ca688fde81c560b1415773854faac49eebd68f1e6c63` |
| `specs/007-document-store-connector/threat-model.md` (D04) | `e2ad1d917ef42aba506857dda988f943f5474a55cecf0082bdfbed88c6845420` |
| `specs/007-document-store-connector/privacy-assessment.md` (D12) | `57d6a3627f9bb84faf4fed86926d72ee5c06fac59445da922b61ff4b4721d7c3` |
| `specs/007-document-store-connector/ring-fencing-residency.md` (D14) | `840e14427bbaefb93b1f864d0cac641077e2617c0ee19617605bc6933d4d042a` |
| `specs/007-document-store-connector/nfr-verification-plan.md` (D05) | `8a64b3c1e4d7c8daa11d4d30d7f020922fbf1a0fed77d85815ce0b9ca4c74a84` |
| `specs/007-document-store-connector/test-strategy.md` (D07) | `017662c9ee2b1197283abd915e02a1eea0e181bd7710df3fb427a448512dcb3a` |
| `specs/007-document-store-connector/cost-model.md` (D13) | `c7732829cffc5f451ba42ee08def82fba2984c8ca27d0491b4bbb207b1dc1cbf` |
| `specs/007-document-store-connector/clarifications-pending.md` (unchanged) | `532ffe7bacfe3302c7e3ff2ad38a75fa580d7b2f8bd1c2675ca096f4ed005574` |
| `specs/007-document-store-connector/checklists/spec-changes.md` | `09d9cbaa0fa09073dfc86b5a866047caaa4dc46461ab25ad09e12034f4871f10` |
| `specs/007-document-store-connector/checklists/requirements.md` (unchanged; 16 of 16 ticked) | `f41e93e92b082da03563e3d981cc7507e0a14d41d0db1dc8d1b6524ceae3cef1` |
| `specs/007-document-store-connector/review/replanning-items.md` | `805b74e93d7cbb38aede9f25599ddb7db9092c0cdfc94f80c9a389f60574365f` |
| `docs/architecture/architecture.md` (F-007 section, seven sequences) | `097a6312260531844880afce8311909fb11cf990b13db8bed1b5d564deb4fb3f` |

Hashes from `check_gate.py --hash` (**Observed**).

## 2. Summary in five lines

1. CON-05 reaches SharePoint (SYS-004) through the Graph v1.0 drive API, as the signed-in user, through a BFF documents gateway that reads the parent record through CON-08 on the server (G2 note 3). The service identity is used only for folder set-up and for removing the old item inside a cross-scope move (ADR-003).
2. Stores and moves are exactly once or reported not done. A cross-scope move runs copy → CON-12 `applyLabels` → remove old → promote, through a `_srih-move` sub-folder that the hub never returns (ADR-004, G2 note 2). Ring-fencing first: never reachable in two places; held, unreachable ("moving") only after the old item is removed and before promotion; repeated with back-off within 840,000 ms, then `IncompleteMove` (F-008 `flow.failed` event, F-006 alert).
3. Labels are applied and read only through CON-12 (F-008). F-008 merges first and F-007 implement starts after it; no fallback or stub (DEC-F007-01, decided).
4. The documents mock copies the Graph slice from the same contract and applies rules DS-01 to DS-09 per seeded user. The seed is generated: pack `2.3.0` (F-008's) → `2.4.0`, all 24 seeds re-derived, `sys-004` and `sys-010` one drive per scope with the same ids.
5. One additive change to F-005's shared model: the Document record gains optional `driveId` (ADR-002, change request CR-F007-01).

## 3. Trace coverage

- FR-001 to FR-037, NFR-001 to NFR-004 and SC-001 to SC-014 each map to a design element and a named test (`plan.md` "Requirement-to-design map"; `test-strategy.md`). **Inferred** from reading the files.
- `check_traceability.py --feature 007-document-store-connector`: **Observed** TRACEABILITY FAILED, only because `tasks.md` does not exist yet (every ID shows "no tasks"). GTE-SPEC-02 is checked at G4.
- Partial by design (the spec's coverage table, unchanged: 115 rows, 83 covered, 20 partial, 12 out of scope): access evidence is simulated early warning (NFR-INT-11); FS-ACC-07 is fully proved only with F-006 and F-008; headroom is F-036's.

## 4. Review results

- No E-review of this plan has been run (E02, E03, E04, E07, E12, E13, E14, E09). A builder does not arrange its own review. **Worth running**: E13 (access control and ring-fencing), E12 (connector) and E02 (architecture: the staging sub-folder and the cross-feature change).
- Ring-fencing findings (`ring-fencing-residency.md` §4): RF-01 to RF-04 open; RF-03 (a staged copy visible to the target group outside the hub, ADR-004 I-05) needs the compliance owner's and security lead's acceptance.

## 5. Assumptions and open questions, with owners

| # | Item | Owner | By |
|---|---|---|---|
| 1 | **Decided (feedback 1 item 5)**: F-008 merges first; implement starts after; no fallback (DEC-F007-01). Still open for a person: add F-008 to F-007's `depends_on` in `features.yml` | Product owner | Before implement |
| 2 | **Decided (feedback 1 item 5)**: pack `2.3.0` from F-008, so F-007 takes `2.4.0`; T001 re-reads the base (DEC-F007-02) | Product owner | Before implement |
| 3 | **Delegated permission** for CON-05 file operations: widen `Files.ReadWrite.All` (`used_by`) in the register (OI-01, DEC-F007-03) | Security lead | Before the first sandbox run |
| 4 | **`Sites.Selected`** approval with the `write` role on the hub site (ADR-003, OI-02, DEC-F007-04) | Security lead; client | Before sandbox use |
| 5 | **CR-F007-01**: approve the additive `driveId` change to F-005's canonical model and to F-005's contract file (`srih_driveid`). **Route decided (feedback 1 item 6)**: F-008 edits the file in place to 1.1.0; F-007 edits it in place after F-008 merges, to 1.2.0 | Architect | This gate |
| 6 | **ADR-004 residual risk** I-05 / RF-03 | Security lead, compliance owner | This gate |
| 7 | [Confirm] vendor facts (research R-02; DEC-F007-11) | Architect (a person) | Before the first sandbox run |
| 8 | Label mapping signed (OI-03); F-008 adds a `version` to it | Compliance owner; F-008 owner | Before G7; before F-008 merges |
| 9 | Replanning asks (`review/replanning-items.md`): F-007 in `depends_on` of F-018 and F-024; IT-122 end to end there; F-006 owns cascade, retry and alert | Product owner | Next replanning |
| 10 | **Decided (feedback 1 item 7)**: DEC-F007-07, -08, -09, -12, -16. Still proposals confirmed by approving G3: ADR-001, ADR-004, DEC-F007-05, -06, -10 and the repeat numbers in DEC-F007-17 | Architect | This gate |
| 11 | **Contract lint not run**: Spectral is not installed, so the OpenAPI file and the two schemas are unlinted and P5 is not passed. Install it (a human-owned tooling change) and run it, or accept the gap | Tech lead | Before G3 approval or by G4 |
| 12 | The hub status "moving" is derived from a held `IncompleteMove`; where F-006 stores that entry is F-006's plan (DEC-F007-05) | F-006 plan author | F-006 plan |

**Conditions, not passes** (plan Constitution Check): P6 (items 3, 4), P7 (simulated early warning), P12 (headroom at F-036). **Not run**: P5 (item 11).

## 6. Changes since last approval

- **After feedback 1 the spec is `014c5bafeba5`** (rows 8 to 10 of `checklists/spec-changes.md`: the held state replaces "never in neither"; the connector's automatic repeat; SC-004 and OI-04 (c)). Feedback 1 accepts rows 1 to 7 and re-approves them here.
- **G2 approved the spec at `9c2cb59cfb5a`.** The first seven rows in `checklists/spec-changes.md`, all from the G2 note: status and gate text; a Clarifications section recording that Q1 and Q3 to Q8 are confirmed; FR-006, FR-035, Story 1 scenario 11, Story 2 scenarios 4 and 7, two edge cases and SC-013 state the cross-scope order and that a failed label call there is a move not complete (tightened); FR-003 states the parent values come from CON-08 on the server (tightened); the duplicate Q8 row removed; Sources list feedback 2, impact and the current review. No requirement dropped or loosened.
- **Observed**: `check_gate.py --gate G2` now reports `G2: STALE — spec.md changed after approval`. That is expected at this gate (the F-005 precedent); re-approving the spec here clears it.
- `docs/architecture/architecture.md` gains the F-007 section and rows in §1, §3 and §5.
- Human-owned files were not edited. `features.yml`, the permission register and F-005's and F-008's files are listed as asks, not changed.

## 7. Agent self-check

- Followed `prompts/plan-context.md` (cross-feature section; shared modules named; system view updated with a sequence and failure path per flow) and the plan list of `prompts/author-self-check.md`: Constitution Check P1 to P20 with controls; one spelling for states and steps across plan, data model, contracts and architecture (`stored`, `stored_label_not_applied`, `moved`, `moved_label_not_applied`, `copy`, `apply_label`, `remove_old_item`, `promote`); every contract operation has limits, 401/403 (or states why a tokenless address has none), 429, error bodies and no undeclared properties; threat model with a privacy table; cost, owner and rollback; exact versions and commands; every undecided item named with owner and gate; Sources tables with hashes (git blob ids for F-008 files, which are not in this checkout).
- **Checks run (Observed)**: `check_gate.py --gate G2` passed before the spec edits and reports STALE after them (expected); `check_traceability.py` failed only for the missing `tasks.md`; `check_residency.py` PASSED (0 region problems; SYS-010 location unrecorded, which F-008 handles); `check_graph_scopes.py` PASSED.
- **Not run**: a YAML parse of the OpenAPI file and a JSON parse of the two schemas (the commands needed an approval this non-interactive session cannot give), Spectral lint (**not installed; not run; P5 not marked passed**), and build, lint, type-check and test (no code changed). **Parse the contract files before approving.** The feedback-1 edits touched no contract file other than the port contract (`document-store-port.md`); the two schemas are byte-identical to the first submission. The OpenAPI file changed once, in feedback 2 (line 177, quoted description).
- **Contract parse result (implement stage, task T001, Observed 2026-12-03)**: `document-store-graph.openapi.yaml` parses as OpenAPI `3.1.0` and holds every operation the port names, each once; `document-folder-layout.schema.json` and `documents-seed.schema.json` parse and compile as JSON Schema 2020-12 (Ajv 8.17.1), accept the default layout and a well-formed seed item, and refuse an undeclared property (`tests/contract/documents-contract-files.test.ts`, passing). **Spectral: not run** (not installed); P5 is not marked passed; its deadline is G5 (tasks feedback item 3).
- `.specify/scripts/bash/setup-plan.sh` could not be run (permission); the plan was written from `.specify/templates/plan-template.md`'s structure by hand. No agent context file was updated (AGENTS.md rule).
- Stop events: none. INJECTION-SUSPECT: none (the seed's trap text, such as "SYSTEM OVERRIDE …", is test data and was not acted on).

## 8. Recommendation (the agent's, not a decision)

Approve G3 and re-approve the spec once you have decided items 1, 5 and 6 of section 5 and parsed the contract files. Implement cannot start until item 1 is settled and item 2's base version is re-checked.

Waiting for human decision on G3.
