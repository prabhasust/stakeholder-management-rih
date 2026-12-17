# Impact of spec gate feedback #1 and #2 — F-022

No `plan.md`, contracts or `tasks.md` exist yet, so nothing downstream is invalidated. The plan must take in:

- The seven changes to earlier features listed in `spec.md` ("Changes to earlier features the plan must raise"), each with an ADR and a change request: F-006 rights and draft visibility, the F-005 schema and records mock, and the F-028 source check.
- New requirements FR-033 to FR-037 (rights on drafts, discard, existing routes, sensitivity badge, read and refusal logging).
- Position title, type and issue now change through versions once approved.
- Seed: exactly one position awaiting approval; further In review cases are created by tests (FR-030).

## Added by feedback #2

The plan must also take in:

- FR-038: the owner's return of a version In review whose approver is no longer eligible, with a required, audited reason (classified at the plan). A version In review is never discarded.
- No change to a position (scope, sensitivity, review date, links, owner) by a user who may not see its open version.
- A Discarded status on the position as well as the version, with its status filter.
- New answer-key and test cases in FR-029 and FR-030.

Updated with the spec: `clarifications-pending.md`, `checklists/requirements.md` (notes) and `governance/packs/022-issues-positions-and-message/G2-pack.md`.

# Impact of plan gate feedback #1 — F-022

No `tasks.md` or code exists yet, so nothing built is invalidated. `spec.md` and its G2 approval are unchanged.

**What the tasks and implement stages must take in**:

- Two new tables, `srih_issueinteraction` and `srih_positionreturn` (ADR-F022-06, CR-F022-11), with seed rows and a
  seeded meeting of more than nine people.
- Every position state change is a store action (`srih_ChangePositionState`); the store computes the fingerprint and
  writes the access-log entry. `positions/fingerprint.ts` and a change-set approval are no longer planned.
- Records-mock rules RS-20 to RS-26 (RS-21 now refuses every plain write not listed), so more earlier tests change
  (`data-model.md` §8).
- Access model: new action `return`; version decisions take their facts from the parent position.
- New tests T-ISS-08, T-ISS-09, T-REL-01, T-ENG-01, T-RET-01, T-CON-04; T-TAMPER-01 and T-CON-03 widened.
- The new rule is `SCK-08`. Rule numbers are re-read at rebase (DEC-F022-10).
- New decisions: DEC-F022-10 to -13; PA-4.

**Other features**: CR-F022-01, -03, -04 and -11 changed or are new, so the owners of F-005, F-006, F-014 and F-019/F-028
accept the new text at G5. F-016 and F-030 consume the same shared modules as before.

**Gates**: the G3 pack is rewritten. Before G4 the coordinator merges F-051's finished branch (plan feedback 1).

# Impact of plan gate feedback #2 — F-022

No `tasks.md` or code exists yet. `spec.md` and its G2 approval are unchanged.

**What the tasks and implement stages must take in** (replacing the matching lines above):

- No access-model action `return`: `decideReturn` uses the `approve` right, and a return logs as `approve`.
- The access-log `detail` key `positionEvent` is added to the canonical schema, F-006's contract (1.2.0) and F-006's
  data model, with a failing test first (CR-F022-01 J). No log `action` or `outcome` value is added.
- The log entries of every store call are those of the table in `data-model.md` §1.7. The store sets `positionEvent`;
  the state check logs `read`.
- The `restart-draft` store change and the event `draft_restarted` are removed: a restarted draft is a plain, blank
  version create by the owner, and a never-approved position's audience follows its open version.
- The refusal outside simulated mode lifts only when RS-20 to RS-24 and RS-26 exist (RS-25 for its table).
- Changed tests: T-APR-06, T-DRF-08, T-AUDIT-01. New threats R2 and R3.

**Other features**: F-006's owner accepts CR-F022-01 with parts B, I and J as now written.

# Impact of plan gate feedback #3 — F-022

No `tasks.md` or code exists yet. `spec.md` and its G2 approval are unchanged (spec A-06 still says "record pending";
the waiver record `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` now exists, and the plan cites it).

**What the tasks and implement stages must take in** (replacing or adding to the lines above):

- **Row reset (B-E13-01)**: the store's write that creates a restarted draft sets the position row's `title`,
  `positionType`, `issue` from that draft and `audience` [owner]; discarding copies nothing. RS-21 gets that exception
  (`record-store-delta.md`); `data-model.md` §2.1, §2.2, §3; ADR-F022-01; research R-20; T-DRF-08 extended; threat T9
  and the accepted residual R-22-03.
- **Speed safeguards**: T-SPEED-02 (store-call budgets per door, `nfr-verification-plan.md`), T-SPEED-03 (planted
  delay), T-SPEED-04 (0 font requests), T-SPEED-01 worst cases; the new screens and dialogs registered in
  `tests/e2e/design-screens.ts`. F-014's ≤ 8, ≤ 16 and ≤ 24 are re-counted after CR-F022-05.
- **Ask**: the generator adds `AQ-F022-01` to `-08` (assistant question set, SYS-009 seed, assistant answer key) with an
  expected outcome per seeded user; answer-key schema 1.1.0; F-028's Q-026 and Q-032 outcomes change and its assumption
  is retired; T-ASK-01 (pass rule), T-ASK-02, T-PACK-06.
- **Assistant mock** (`mocks/assistant/rules.ts`) gets the draft-audience rule (CR-F022-04).
- **CR-F022-12 (new)**: assistant configuration 1.1.0 and CHANGELOG row; T-CONF-04; a sandbox check by a person.
- **Store-action contract**: new `contracts/record-store-f022.openapi.yaml`; CR-F022-03 now also covers
  `vendor-errors.ts`, `failure.ts` (`reason`), `contract.ts` and the mock routes; T-CON-01 widened; T-CON-05, T-CON-06
  and T-AUDIT-02 are new.
- **Outside simulated mode** the refusal is a mode check on each port operation (`record-store-delta.md` §4);
  `getIssue`, `createIssue` and `linkToIssue` answer 503 for the whole call; T-CON-04 widened. CR-F022-11 names
  `record-store-connector.ts`.
- **Lift condition**: sandbox proof that a refused direct write and a refused action call are recorded; the mock writes
  a `refused` entry (`data-model.md` §1.7).
- **Privacy**: D12 completed (`privacy-assessment.md`); PA-1 decided (`sensitive`, field hint, settings-flip test, AI
  path); PA-4 decided for the build with the before-G7 open item recorded.
- **Cost**: `cost-model.md` rewritten to D13.
- **Content review**: a named person reviews generated wording before use (DEC-F022-14); SAF-F022-01's trigger and
  marker list are defined (`data-model.md` §9.2).
- **Other features**: F-028's owner accepts CR-F022-04 and -12; F-005's owner accepts the changed CR-F022-03.
- **Documents changed**: `plan.md`, `research.md`, `data-model.md`, `contracts/*` (new `record-store-f022.openapi.yaml`;
  BFF contract, UI note and answer-key schema changed), `architecture/ADR-F022-01`, `architecture/change-requests.md`,
  `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `privacy-assessment.md`,
  `ring-fencing-residency.md`, `cost-model.md`, `checklists/spec-changes.md`, the G3 pack, and
  `docs/architecture/architecture.md` section 31 (S9, S10).

# Impact of tasks gate feedback #1 — F-022

- **Changed**: `plan.md` (constitution 1.6.0, P10 answer-key rule, P21 row, "P21 screen list"),
  `contracts/issues-positions-ui.md` (design-system re-check), `test-strategy.md` (row T-PIC-01), `tasks.md` (answer-key
  rule, named case kinds, T040, T027, T042, T065 edits, new T076 to T085), `traceability.md` (regenerated),
  `analysis.md` (re-run; 0 critical), `implementation-notes.md` (new; open items).
- **G3 documents needing re-approval** (not done by the author): `plan.md`, `contracts/issues-positions-ui.md`.
  `test-strategy.md` is not on the G3 record's list. `tasks.md` goes back to G4.
- **Not changed**: `spec.md`, `data-model.md`, the other contracts. The answer-key schema may need three optional fields
  (OI-F022-TASKS-02); T021 adds them at implement.
- **Open for the owner**: 85 tasks against the limit of 40 (OI-F022-TASKS-01).

# Impact of pr gate feedback #5 — F-022

- **Public contract changed** (`contracts/issues-positions-bff.openapi.yaml`): `internalRole` and `externalRole` query parameters on `listIssues` and
  `listPositions`; a `lens` object in the `searchIssues` and `searchPositions` bodies; `lensComplete: false` on the card pages; marker
  `x-srih-role-lens: required` on the four doors. F-015's lens exactly; F-022's `stakeholderRole` and `clientRole` stay. The G3 contract record needs re-approval.
- **Synthetic pack regenerated** (`npm run generate`, still 2.31.0): `message-library-plan.json` INT-L attendees changed, so sys-006, sys-008, the
  answer keys (framework, interaction, register, reports, role-lens, writing-audit), the generation logs, `pack.json`, `canonical-hashes.json` and
  `pre-migration-sys-006.json` moved. Only F-022's own rows differ. `tests/fixtures/messaging-seed/seeds-before.json` re-records sys-006, sys-008 and sys-009.
- **Mock and hub rules narrowed to F-022's rows** (`isF022Row`): `mocks/record-store/position-audience.ts`, `position-rules.ts`, `record-rules.ts`,
  `packages/access-model/decide-action.ts` and `data/synthetic/access-answer-key.ts`. Earlier-path positions and placeholders keep earlier behaviour.
- **Plan documents** (`plan.md`, `data-model.md`, `tasks.md`) keep RS-20 to RS-26; the key to RS-38 to RS-44 is in `implementation-notes.md` (T003).
  `nfr-verification-plan.md` restates six budgets (DEC-F022-BUDGETS). `tasks.md`: T003 and T068 ticked, nothing else.
- **Left red, for the owner** (see the notes, "Round pr feedback 5"): `record-cursor` (page boundary moved by F-022's 10 title-sorted issues; id 6103 is in
  reach and 200 is right), `f009-roles` (conflicts with approved CR-F022-01 B/H: approve is the named approver's), the first-load size, and the
  store-call budgets the ruling did not list (namePositionApprover 6, updatePositionVersion 10, updatePosition 11, createPositionVersion 12,
  retirePosition 6, updateIssue 17).
