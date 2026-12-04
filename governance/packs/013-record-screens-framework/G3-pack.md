Ready for review

# G3 pack — F-013 Record Screens Framework — prepared by agent for human review (revision 1)

Approver: architect (held by the product owner under WVR-001). Approving G3 also re-approves the changed `spec.md`.
The G2 record says the plan stage must apply its conditions first (section 6). Eight decisions are open for you
(section 5). The agent recommends approving once they are decided (section 8).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/013-record-screens-framework/spec.md` (changed; G2 re-approval) | `9eeda122bbe11ee7ad24c85ac917b4ae33d3c6546a8df83862d5d490e181c1ae` |
| `specs/013-record-screens-framework/plan.md` | `d2a2b012ceffe35c6d7cd3f300c778102d7f53485c4427bb2ef67cc791b4c36b` |
| `specs/013-record-screens-framework/research.md` | `05538dd26ea498f75930689e262f99bf83a832f78c9155bd2c8b3d7feb8b0f62` |
| `specs/013-record-screens-framework/data-model.md` | `022327ab5572e510105026cbaac6ba238d23a9d01e372e3f4e942c30117f5a1c` |
| `specs/013-record-screens-framework/quickstart.md` | `dc4d26255f80bd520050bb00b72485fd09cefaf73a2506d7c98f1e5afbca7fb3` |
| `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` | `c49ac895aa619cad563538c7d8acaecfd160b04ef16694d621233547e4cd64b9` |
| `specs/013-record-screens-framework/contracts/record-door-conventions.md` | `ae47bf873477497fbcd2cf47919a84773f9f71cbab926b825a71eb2152ac650d` |
| `specs/013-record-screens-framework/contracts/local-system.md` | `49186cf0f1e2e057cb3760bdb33a296cb3c95c03c7565ecc663aac4f05143d83` |
| `specs/013-record-screens-framework/contracts/building-blocks-ui.md` | `59faf3de666ee341ba6802adcc943aabcf108f361936f5f4a20505d7c4015f44` |
| `specs/013-record-screens-framework/contracts/framework-answer-key.schema.json` | `b7fd2378735052be5912b0cf6e3321553c9dbf57850e823329426ee5c3bf1aa7` |
| `specs/013-record-screens-framework/architecture/ADR-F013-01-one-system-definition.md` | `b79219a6a30d5ffa9aa4a1874999e23ba66a4d3d88c86b12543ac42a60374811` |
| `specs/013-record-screens-framework/architecture/ADR-F013-02-record-read-doors-over-f006-reads.md` | `a3903c5b3f45146b1b8c19e9d5abe35b43b63c0d0ac11862279dc8591f835646` |
| `specs/013-record-screens-framework/architecture/ADR-F013-03-building-blocks-without-new-packages.md` | `554d66c7474ee7e60300bcc305c254c28a3e8b248ad6f1544f9b81f91eb7553a` |
| `specs/013-record-screens-framework/architecture/ADR-F013-04-test-only-proving-write-door.md` | `73dd0252c89d63cb457eb46de5ab7d490f82aa8c31e7e8e09d9d74201adaa440` |
| `specs/013-record-screens-framework/architecture/CR-F013-01-record-store-port-sort-and-table-search.md` | `7984243ffce1df1be80d6f444a84ee457f431b753d0561c4aa3410305a7dbd0a` |
| `specs/013-record-screens-framework/threat-model.md` | `222cb78afba8d34b5a682bf230b558a9f84ea3686678b438298bae4278ffcc0c` |
| `specs/013-record-screens-framework/nfr-verification-plan.md` | `495c6e9ac97b07586f6e7299a4001e71add354230369b1cf7dc5e479cd0805cc` |
| `specs/013-record-screens-framework/test-strategy.md` | `3d4772b495dcd16137b55d143e62954fecdcf0c52aab81eb6fea0fb4bc3ec33a` |
| `specs/013-record-screens-framework/connector-impact.md` | `8d98c2dd6dbd3e41cd21d409a35fcdaffa72541297cb67369434344d03749556` |
| `specs/013-record-screens-framework/cost-model.md` | `5639b2d8b6f5b4a953863470d2a88192bf5bde116fb331d17d4f3b5546fd0db9` |
| `specs/013-record-screens-framework/ring-fencing-residency.md` | `9871037624424afe014406f9c170fc3cc339c76f2e9ee9f02765dd160a9d7262` |
| `specs/013-record-screens-framework/checklists/spec-changes.md` | `dfdcf6eaec3cc64034e14e1742ee98d289fa05a983d93048c9eb88a2ab9b5c19` |
| `docs/architecture/architecture.md` (proposed change: new §9) | `ac7d189ff9ab45700b11ce617e5fd157a6872e40856ce3848daa78b2d5ceeb3d` |

Hashes come from `python3 governance/scripts/check_gate.py --hash …`, run on the files as they are now
(**Observed**). The pack itself is not hashed.

## 2. Summary in five lines

- **One start path.** `npm run start:local` and a new shared test helper both run one ordered list of parts
  (ADR-F013-01), on one mock run manager. The list adds what the started system lacks today (**Observed**): the
  background service, the web app, F-008's elevation routes (unmounted today) and F-013's doors. A door inventory
  fails on any unwired operation of any served contract. Live mode is refused before anything starts.
- **Three read doors** (list, one record, search inside one table) are thin handlers over F-006's merged read
  operations. So F-006's code does the access decision, the second check, masking and the access-log entry, and it
  fails closed with `log_unavailable` (G2 condition 1; ADR-F013-02). Search uses POST. The cursor is opaque and
  carries no query text. No new problem type is added.
- **CR-F013-01 on F-005** adds sort, and search inside one table over chosen fields, to the port, contract and
  mock. It is additive. F-005 has neither today (**Observed**).
- **Web building blocks.** The list (filters, search, table/cards toggle, paging), the record page (header with a
  status pill, masked fields, sensitivity badge, slots), the form with `useSave`, and 15 components. All are plain
  React on F-010's tokens, with no new package (ADR-F013-03). They are shown in the started app on a proving page
  that exists only in simulated builds.
- **The form is proved** through a test-only door that only the helper mounts (ADR-F013-04). This is reported as
  **GAP-F013-01**, and F-014 repeats the proof through its own door (G2 Q2 option a). The pack is extended by script
  (archived, markup-looking and maximum-length records, planned search terms), with a framework answer key.

## 3. Trace coverage

- **Covered**: every live requirement maps to a plan component and at least one test (TS-01 to TS-37). That is
  FR-001 to FR-044 except FR-029, which moved, plus SC-001 to SC-011 and the referenced NFRs. See `plan.md`
  "Requirement-to-design map", `test-strategy.md` and `nfr-verification-plan.md`. **Observed** by reading the tables;
  the trace script runs after tasks.
- **Moved**: Story 5 and FR-029 go to F-016 (G2 condition 3).
- **Proved against a test-only door**: Story 4 scenarios 2 to 11 (GAP-F013-01).
- **Missing**: none in the plan. Sandbox evidence (NFR-INT-11) is left for a person.

## 4. Checks run

| Check | Result |
|---|---|
| `check_gate.py --feature 013 --gate G2` | **STALE** (**Observed** by the independent plan review): `spec.md` changed after G2 approval, as the G2 conditions require (`checklists/spec-changes.md` SCH-01 to SCH-18). Approving G3 re-approves the changed spec (G3 item 6) |
| `check_gate.py --baseline` | Passed (**Observed**; single-approver waiver WVR-001 noted) |
| Baseline hashes cited in the plan match the manifest's | Yes (**Observed**, same values as the spec's sources) |
| Contract check (OpenAPI parse with F-006 `$ref`s, schema parse, convention check) | **not run**. Running a parser needed a permission this run did not have; it is the first task (P5 Open) |
| build, test, lint, type check, scan | not run (no code changed) |
| Independent plan review | not run (the agent does not arrange its own review, A1 rule 11) |

## 5. Decisions and open items for you

| ID | Recommendation | Owner | By |
|---|---|---|---|
| DEC-F013-01 | Prove the form through the test-only door that only the helper mounts (ADR-F013-04) | product owner + security lead | G3 |
| DEC-F013-02 | Proving page at `/framework/records/…`, simulated builds only | product owner | G3 |
| DEC-F013-03 | Mount F-008's elevation routes at its contract's `/bff/v1/…`, behind the same request steps | architect | G3 |
| DEC-F013-04 | Approve CR-F013-01 (F-005 sort and one-table search) | architect (F-005 owner) | G3 |
| DEC-F013-05 | Pack version 2.5.0 (additive), every seed re-derived | synthetic-data owner | G3 |
| DEC-F013-06 | One message per problem type per context (read, save). The proposed wording is in `record-door-conventions.md` | product owner | G3 |
| DEC-F013-07 | 40-task cap: the estimate is about 49 tasks. Proposal: move the tile, card, role chip, AI label and source link to a follow-up feature | product owner | G4 |
| DEC-F013-08 | The list page size is a `setting` row `records.listPageSize` (default 25) | product owner | G3 |
| OI-F013-01 | A person confirms Dataverse `$orderby` and search `selectColumns` against the vendor's documentation | architect (F-005 owner) | G5 (G3 item 7) |
| OI-F013-02 | If the regenerated pack changes `sys-001.json`, a person records a new directory review (F-004 FR-033) | synthetic-data owner | before G5 |
| OI-F013-03 | A distinct `outcome_unknown` type — closed at G3 by CR-F013-02 part B | product owner as F-006 owner | G3 (closed) |
| OI-F013-04 | Hosted cursor key shared by every instance, from configuration (F-011 Key Vault) | architect | before the first sandbox run |
| GAP-F013-01 | P10 gap: the form is proved through a test-only door | F-014 | carried |

## 6. G2 conditions applied to `spec.md`

All are listed in `checklists/spec-changes.md` (SCH-01 to SCH-18).

- Condition 1 (logging): FR-032, Story 6 scenario 6, SC-011, the FS-ACC-08 and DC-08 coverage rows, and the
  data classes.
- Condition 2 (Q2 option a): FR-028 and Story 4 scenario 12.
- Condition 3: Story 5 and FR-029 moved to F-016.
- Every "worth fixing" item and both accepted proposals (FR-043 slot, FR-044 palette hook) are applied.

## 7. Constitution check

All 20 principles are mapped to controls in `plan.md`.

- **Open**: P5 (contract check is the first task).
- **Pass with a recorded gap**: P10 (GAP-F013-01).
- **Not applicable**: P8 for AI and scoring, with the reason given.

No human-owned file was edited. The step that updates the agent context file was skipped, as `AGENTS.md` requires.

## 8. Recommendation

Decide DEC-F013-01 to DEC-F013-06 and DEC-F013-08. Then approve G3, which also re-approves the changed `spec.md`.
Run `/speckit.checklist` and an independent plan review (E02, E03) before the decision.

## Sources used

As `plan.md` "Sources used".

Waiting for human decision on G3.
