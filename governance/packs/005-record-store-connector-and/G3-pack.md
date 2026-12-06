# G3 pack — 005-record-store-connector-and — prepared by agent for human review (second submission, after plan gate feedback #1)

**Ready for review.** The product owner (who also holds the tech lead, architect, security lead and compliance owner roles under WVR-001) rejected the first G3 submission with decisions on every open item (`review/plan-feedback-1.md`, 2026-12-01). Each is applied and recorded in the plan with owner and date. What is left is a short list of actions for people, in section 5; none is marked satisfied. **The spec changed after G2 and is re-approved at this gate** (section 6).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/005-record-store-connector-and/spec.md` (changed after G2; re-approved here) | `00f0192541f6f5533b60394ab07241f2a5b7a4adf5696a618f55d9d30984ce83` |
| `specs/005-record-store-connector-and/plan.md` | `7abee37f5942ba6ab0ac57939a56cda5a5b171a31b2072dbe15ef93d33f96ab5` |
| `specs/005-record-store-connector-and/research.md` | `ef550dfd40e03a60e569d598b1113faf9e91a158447450c05188c4a93c5b811e` |
| `specs/005-record-store-connector-and/data-model.md` | `03c486b3ad1ad4954393b7112f1f93e94464953a097e2de2898b78634552ce33` |
| `specs/005-record-store-connector-and/quickstart.md` | `1dc84a303f11180755106890551b8558176155c064f38f733868b21507c71ab6` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | `d6c7a26f7f95edbb18215ec5f36ebd744830086f682d7e8f34745053ea5a7d1c` |
| `specs/005-record-store-connector-and/contracts/record-store-port.md` | `b383c085d87e1bd24bfb47e1553716f1e53a6b30170ffbf007ddc4655db5c5a9` |
| `specs/005-record-store-connector-and/contracts/records-seed.schema.json` | `4c8842db08b7e5247eff442979577bf60dc6faf4d22b2eda36325c0bd372c241` |
| `specs/005-record-store-connector-and/architecture/ADR-001-record-rules-on-the-real-store.md` | `af8c7ac41f03538ad4dfe86d5dfec54db6e61d20f5b75dfa037107d124a3f3c3` |
| `specs/005-record-store-connector-and/architecture/ADR-002-records-mock-copies-dataverse-web-api.md` | `a9c42459570a1ab866da79061f1cbec42139f0fb0e2566febaae7fd99b6dd4d8` |
| `specs/005-record-store-connector-and/architecture/ADR-003-contract-validation-packages.md` | `056d39313d9d968aa4e981908f7c5e0b334976c74ea39b1b2cfbe2a6eb6be3bc` |
| `specs/005-record-store-connector-and/architecture/ADR-004-per-target-seeds-and-pack-version.md` | `bdfc35bcdaa4c7a6f9c456f907fa63fd0be765dcecd2c2301e4c1fdc3ce42db3` |
| `specs/005-record-store-connector-and/connector-specification.md` (D11) | `874d961e95694a994288bf44bd87002497e5d43d5ae4c5bee52774c42972cf3b` |
| `specs/005-record-store-connector-and/mock-specification.md` (D15) | `2752472ba7f2484f43b14e4ed68e6afc4862732dcac6f50289a04f57e1b241b1` |
| `specs/005-record-store-connector-and/threat-model.md` (D04) | `2108e1b9827977078a36b3175ca3a1d86101d21d43f6879153482439e2bc41a3` |
| `specs/005-record-store-connector-and/privacy-assessment.md` (D12) | `cedc1659b879fc8aaec46d89a205dee72953b00b558f6bcdcef47065aad11501` |
| `specs/005-record-store-connector-and/ring-fencing-residency.md` (D14) | `21530f6410e2b59032a90cb0bc0799ceaa78425bb9a23a5e5716a8afcf413156` |
| `specs/005-record-store-connector-and/nfr-verification-plan.md` (D05) | `9d2d722dccb7ad6f5c5351831078a71a4abfa3073e01322789c281fcf96eca9e` |
| `specs/005-record-store-connector-and/test-strategy.md` (D07) | `1e1fe24df87280b0e61c57cf3c0ad68c7b0a0487657f3695116e9e942d89266a` |
| `specs/005-record-store-connector-and/cost-model.md` (D13) | `fe604574299cb5e16eb591e9684d33eade6323614bf8b5f5391bba5524b784ee` |
| `specs/005-record-store-connector-and/clarifications-pending.md` | `77ff4983e4320abab33320efb50f898d21d39536c71870454f4d3a7ff5a73acc` |
| `specs/005-record-store-connector-and/checklists/spec-changes.md` | `2a6915d313e1bc21fa35896e16e9613dec0d37517592ac10fa8b862432321920` |
| `specs/005-record-store-connector-and/checklists/requirements-review.md` (51 of 51 ticked) | `57863bf53050ec618e3ba8ac1caa3d682edd274930a3c9207f544866c88abcdb` |
| `specs/005-record-store-connector-and/checklists/open-items.md` (9 actions, no undecided item) | `4ea2ad7b5a2ee7f678645df563242092a76fb623206be8b147240f1def575959` |
| `specs/005-record-store-connector-and/checklists/requirements.md` | `8768d3e846886f282b68bf66e535eb602a6a73a4f2b2f55c98ebd7f9a14f9192` |
| `specs/005-record-store-connector-and/review/impact.md` | `a144b6f9c317e8565be17f82b322deed3ae626af3b3e93e0107312c8ff509c1c` |
| `specs/005-record-store-connector-and/review/replanning-items.md` | `1f23269f71426b4f6a0d0f62d23e438e28062ca754fb67966a804cd4d6273781` |
| `docs/architecture/architecture.md` (F-005 section, now 8 sequences) | `53f7016f0b04f21d26210e6a47c4ed73da7682de343782dc95fc0318e3eca096` |

## 2. Summary in five lines

1. CON-08 reaches Dataverse (SYS-006) only as the signed-in user through the backend-for-frontend. It offers create, read, list, change, archive, search, changes-since and history, one record per call, and has no hard delete and no restore. F-005 has no call without a user present.
2. One canonical model covers the 25 FS §5.2 tables. Every field has a fixed data class (the nine free-text fields are now classified); each table has a scope rule (no-parent, child-of, link-stricter or reference with scope `hub-wide`). An assessment is a child of its stakeholder.
3. The records mock copies the Dataverse Web API from the same contract file and applies rules RS-01 to RS-13 for each seeded user. **RS-13 refuses any change of a record's scope or sensitivity after creation**, so a child is never more visible than its parent; F-006 designs who may change them.
4. A change is never reported saved unless saved and never saved twice. Nothing is queued or copied; a timed-out write is not retried inside the call.
5. The pack generator is extended and the pack version goes to 1.1.0. All 24 seeds are re-derived. The answer key records the expected result of each connector test, with canaries in all six kinds.

## 3. Trace coverage

- FR-001 to FR-043, NFR-001 to NFR-004 and SC-001 to SC-012 are each mapped to a design element and a test (plan.md "Requirement-to-design map"; test-strategy.md). **Inferred** from reading the files; `tasks.md` does not exist yet.
- `check_traceability.py`: **not run** in this session (running a script needed approval, which a non-interactive session cannot give). The first submission observed TRACEABILITY FAILED only because `tasks.md` does not exist; GTE-SPEC-02 is checked at G4.
- Partial by design, as the spec's coverage table says (**Observed** by counting: 111 rows, 86 covered, 16 partial, 9 out of scope): access evidence, which is simulated early warning only (NFR-INT-11), and NFR-003, which waits for the request limit (DEC-F005-05).

## 4. Review results

- The independent plan review (`reviews/plan-review.md`, pass 1) found one blocking finding and several "worth fixing" items. **Blocking** (a child more visible than its parent after a later change): fixed by DEC-F005-06 option B and RS-13, with a row in the threat model (S-18) and tests T-SCP-06 and T-SCP-07. **Worth fixing**, each applied: tests for the history and the search count of a hidden record (T-ACC-05, T-ACC-06) and a hidden-record canary in T-OPS-04; the contract's answer for the history of a hidden or missing record (404, same body, in the contract, the port, the mock specification and the ring-fencing file); the delete operation (see below); DEC-F005-14 and DEC-F005-09 kept as stop conditions for implement (both are on the base branch, **Observed**); P7, P12 and P15 read as conditions (P15 is now PASS); the open decisions are decided (section 5); E13 and E12 are still worth running (below).
- **Delete in the records mock was kept, not removed.** FR-030 and the baseline (SIM §5.16, Records row) require the mock to delete, and T-MCK-01 and T-MCK-07 test it, so a test needs it. The contract gives it a 503, and the mock applies RS-09 to it. This departs from the feedback's "remove if no test needs it" only in outcome, because the condition is not met; the approver can overrule it.
- No E-review of this second submission has been run (E02, E03, E04, E07, E12, E13, E14, E09). A builder does not arrange its own review. E13 (access control) and E12 (connector) are the ones worth running.
- Ring-fencing findings (`ring-fencing-residency.md` §4): RF-01 and RF-02 resolved by decision; RF-03 and RF-04 stay open and are tied to DEC-F005-02 and DEC-F005-15.

## 5. Decisions made, and actions still owed

**Decided in `review/plan-feedback-1.md` (2026-12-01), recorded in `plan.md` with owner and date:** DEC-F005-01 (reference rows `hub-wide`), -02 (new backlog feature for the real Dataverse solution), -03 (nine fields classified as R-11), -04 (Contact table's prohibited-data columns not mapped), -06 (RS-13, option B), -07 (three packages approved), -08 (hand-written types plus schema-equality test), -09 (import rule), -10 (SC-004 reading), -11 (local TLS certificate), -12 (Q7 carrier named at replanning), -13 (100 queries), -14 (base branch), -15 (a person confirms before G4); CHK002, 003, 005, 007, 008, 011, 014, 015, 017, 018, 020, 022, 023, 032, 033, 038, 042, 046 to 051.

**Actions still owed (none marked satisfied; full list `checklists/open-items.md`):**

| # | Action | Owner | By |
|---|---|---|---|
| 1 | Record the request limit and peak load in the SYS-006 catalogue entry (DEC-F005-05). If none by G4, Story 6 scenario 10 and P-RATE-01 move to F-036 | Architect | Before G4 |
| 2 | Name the new backlog feature for the real Dataverse solution and rules (DEC-F005-02); until it exists S-16 is unmitigated and access evidence stays simulated | Product owner | Next replanning |
| 3 | Name a carrier for NFR-PRV-05 and DC-10 (DEC-F005-12) | Product owner | Next replanning |
| 4 | Add NFR-DAT-10 to F-028 in `features.yml` (CHK049) | Product owner | Next replanning |
| 5 | Confirm the Dataverse facts against the vendor's documentation (DEC-F005-15); each stays marked [Confirm] until then | Architect (a person) | Before G4 |
| 6 | Align the glossary's `interaction_status` to the FS values (CHK051, P-04) | Glossary term owner | Before G5 |
| 7 | **Take the base branch into `sdd/F-005`**: `bdacbb6` (`public` for SYS-006) and `d08acd0` (connectors may import `connectors/shared/`). **Observed**: this checkout has neither; both are on `chore/sdd-factory-setup`. Implement stops until it does (DEC-F005-14, -09) | Tech lead | Before implement |
| 8 | Review the lock file after the three exact pins (`yaml` 2.8.0 ISC, `ajv` 8.17.1 MIT, `ajv-formats` 3.0.1 MIT) | Tech lead | G5 |
| 9 | Re-approve `spec.md` | Product owner | This gate |

**Reviewer note on the AI suggestion's suggested value**: R-11's "the class of the target field" is kept; the contract resolves it per target field (`by-target-field`), so the class stays fixed for each field. Say so if you prefer a single class.

**Conditions, not passes (read these three plan rows as conditions)**: P7 (the mock is early warning; real evidence is the sandbox suite, which needs action 2), P12 (needs action 1), and the unconfirmed vendor facts (action 5).

## 6. Changes since last approval

- **G2 approved the spec at `8577647893c1`. The current spec is `00f0192541f6`.** Fifteen changes are listed in `checklists/spec-changes.md` (rows 1 to 3 were made before the plan gate; rows 4 to 15 by this feedback). Summary: FR-014 gains the `hub-wide` reference rule, the assessment as a child, and part (d) refusing any later change of scope or sensitivity (new Story 2 scenario 18, SC-012); FR-005 and SC-004 now say "never reported saved unless saved, never saved twice" (a loosening, row 6); FR-001 states there is no call without a user; FR-006 means the per-attempt time limit; the nine free-text fields are classified and the coverage row is "Covered" again; a record's sensitivity no longer changes its fields' class; plant counts, Q6 timing, Q7, OI-01 and P-04 are updated.
- The first G3 submission (pack hashes `44c1f1f0…` for the plan) is superseded by this one. `docs/architecture/architecture.md` gained sequence 8 and edits to sequences 2, 4 and 6.
- Human-owned files were not edited. `features.yml`, the catalogue and the layering rule are listed as actions for people.

## 7. Agent self-check

- Edits followed `prompts/apply-feedback.md`: applied in place to `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, `checklists/`, and the design files beside them; `review/impact.md` lists what the spec change invalidated. Nothing was committed or pushed.
- The author self-check for the plan stage was applied: the constitution check (P1 to P20 with controls), the architecture document, agreement of plan, data model and contracts (RS-13, `hub-wide`, the nine fields, `Assessment` as a child, `/audits` 404, delete 503), the threat model (S-18, L-04, S-16), cost and rollback, exact versions and commands, owners and dates on every decision, and hashes in every Sources table.
- **Not run in this session**: `check_gate.py`, `check_traceability.py`, `check_residency.py`, `check_graph_scopes.py`, a YAML and JSON parse of the contract and seed schema, and Spectral lint. Running a script needed an approval that a non-interactive session cannot give, so nothing here claims those checks passed. **Observed** instead: counts by `grep` (51 of 51 checklist items ticked; 86, 16 and 9 coverage rows; no `SPECHASH` placeholder left; the old spec hash remains only where it names the G2 approval). Edits to the OpenAPI file were made by exact-text replacement and **not parsed**; run the YAML parse before approving.
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Approve G3 once you have read sections 4 and 5, re-approve the spec, and note that implement cannot start until actions 1 (or its F-036 fallback), 5 and 7 are done.

Waiting for human decision on G3.
