Ready for review

# G3 pack — F-016 Interaction history — prepared by agent for human review (revision 1)

Approver: architect (held by the product owner under WVR-001); security lead, privacy and compliance owner for the
items marked. `spec.md` is **unchanged** at this stage, so G2 stays valid (`check_gate.py --gate G2` passed, Observed).

**Due at G3 in the approval record**: the product owner's confirmation of Q6 (OI-F016-04; the G2 record asks for it
before the plan gate), and the A-05 verbatim comparison (OI-F016-03; G2 condition 4).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/016-interaction-history/spec.md` (unchanged; G2 text) | `5e899892bce670730a75ca930dffe2db30ae3305f1383a8c24b6d8211fa0b400` |
| `…/plan.md` | `0981013fa7a1dfc89e9e2c74182e4b3f4332d7dbf02e940b6efdfba2ee5cac67` |
| `…/research.md` | `eeb217712f96d86ebefd8dc5f74c27d600f0b50b8321639219fcff0815042e1d` |
| `…/data-model.md` | `33d70d6ff7fd9f43aad18cf8019910b41b893b1f6f79325124440bf1fe6e2ddc` |
| `…/quickstart.md` | `db32fc204fd1a772fbdf03abc3d1343e92d9bb73e7bbc21e0b4c71393a74d690` |
| `…/contracts/interaction-bff.openapi.yaml` | `427169c77e8db8abccbfb0b3e57a3a91ae7b1959999fec827052139bbaeca651` |
| `…/contracts/timeline-building-block.md` | `aa98577083584e26fcfd07df5ea149203c86d64bbae64d3992bd5925e8cca8ee` |
| `…/contracts/interaction-screens-ui.md` | `143d10ff34b7d611ed873542634eed199835bd2594793a8c2053d19fd47ad305` |
| `…/contracts/interaction-answer-key.schema.json` | `d17ddcd0cbd8e7247fea3ea31cbdd997bf52641d1f850d1a208198524ee1572b` |
| `…/architecture/ADR-F016-01-interaction-doors-over-f006.md` | `19dac59943da0559eb67ef127653ffbc5b9f34b49fd6a244c374d5720e6c0d87` |
| `…/architecture/ADR-F016-02-one-timeline-building-block-with-entry-kinds.md` | `dd197e56c0fcbbf7a7ae40f896e72b949016747ebd12b381f4d1f71e68d6bd0e` |
| `…/architecture/ADR-F016-03-interaction-types-as-one-setting.md` | `de9fd31228090603ab2d2ed17346175d555cef139ad3fb6d4be2b6e1a7ae272e` |
| `…/architecture/ADR-F016-04-drafts-owner-only-in-the-access-model.md` | `68d8e66b1b929900fc857178caf39e8482c26754954602f109358cdcaad180ff` |
| `…/architecture/ADR-F016-05-removal-kind-records-the-acting-role.md` | `dee9098d9eb1cd325a6d47808d28c479135c1fe7c7346b8ac38d98e85fffa22f` |
| `…/architecture/ADR-F016-06-view-source-through-the-connectors-as-the-user.md` | `2d057dac13f5afd56b220fc3213bc950855fd8e59443cb168d3d2128d59f7f2e` |
| `…/architecture/CR-F016-01-record-store-interactions.md` | `a1611d32680230f6eb984b78b73365f0c25795e8c3fc4120db9a074f9a83b97e` |
| `…/architecture/CR-F016-02-access-model-drafts-removal-owned-stakeholders.md` | `c4a328b651551ebdaff5c06c200c606a8a98b28b9d0e160b927965f98e504ced` |
| `…/architecture/CR-F016-03-register-pages-timeline-and-topic-list.md` | `a70323363aaa44787125e3c6d1bcaf0dea33b7ed7a44f7368e443646e47ace76` |
| `…/architecture/CR-F016-04-shell-interactions-item-and-record-fields.md` | `c16e203fe880f8035fec05e41cff5f7dfc04e1827c84b50a2024e861ba7b6048` |
| `…/architecture/CR-F016-05-backend-body-limit-for-interaction-writes.md` | `79bf68f4caa6b140f74e9c5d510655b18606395b558f01dfe0179463b0ce9c57` |
| `…/architecture/CR-F016-06-calendar-read-of-one-event-opened-by-the-user.md` | `112151a2261592fc9453cdcb5fb821ba05296c1d8b2b5295c2251a279ecb3029` |
| `…/threat-model.md` (D04) | `0b102232fb609f4311bdeb2a5b413ff4a0e93145aa527373bafcd0cfa0fe94b0` |
| `…/nfr-verification-plan.md` (D05) | `f9f96b262a3d1e862872519de06688e468ded23d762fd8561bd780beb28b4d9e` |
| `…/test-strategy.md` (D07) | `39f51d1c967fabb60ff22c1761bcdc3a83ca2ab16d2ad1e6064528c24651fa32` |
| `…/connector-impact.md` (D11) | `d1c343038e1c187c07714432dedae5efcf563a7e716b517ad69de2a598f9da8f` |
| `…/privacy-assessment.md` (D12) | `6007dae4aa96bd1572dd86d5919667cfd272599100d6ce641df6e2891a916509` |
| `…/cost-model.md` (D13) | `ad14a202c8df85d491f925fa7ee4a002af64673773456634efdbbdc649f0c111` |
| `…/ring-fencing-residency.md` (D14) | `3f73559c8ea039994f9f0a5e4e32bb4a91c3f3f4df5c49b1d217c6a592f66d9d` |
| `…/checklists/open-items.md` | `fbe64daf211c15aa6d6a328577426eddf1ad32a3640f083e5f43de874b8c4fbc` |
| `…/checklists/spec-changes.md` (none) | `b08ac306af53660c4ae76668a3a00597aec2ac4cb2ca149fa06218efb40dc30a` |
| `docs/architecture/architecture.md` (proposed change: new §12) | `7e841ab720264c25fb9d17f6d9700fe6821048ffc42968b8cdbd9c8594d54cd6` |

Hashes from `shasum -a 256` on the files as they are now (**Observed**; `check_gate.py --hash` needed a permission this
run did not have). The pack itself is not hashed.

## 2. Summary

- **One timeline building block** (ADR-F016-02): a backend entry-kind registry and one keyset-paged door; a web block
  in the person and organisation pages' timeline column. Later features (F-021, F-018, F-035) add a kind, not plumbing.
- **Twelve doors** (ADR-F016-01) over F-006, on F-013's and F-014's conventions. No hard delete: `DELETE` is always 403.
- **Drafts owner-only everywhere** (ADR-F016-04): the rule goes into F-006, so F-013's and F-014's surfaces get it
  too; a store filter keeps pages full; the mock's copy is RS-20.
- **Archive and soft delete** (ADR-F016-05; G2 condition 2): one removed state plus its kind; the kind records the
  acting role; restore by a current holder of that kind's right, so a person who changes role cannot restore and a
  colleague in the role can. Restore list in probe and sweep (G2 condition 1).
- **Types as one setting** `interaction.types` (codes kept, no stored value changes); topics via F-014's reference doors.
- **View source** (ADR-F016-06): own mail and calendar and openable documents, as the user; header only; nothing kept.
  Calendar sources wait on DEC-F016-09.
- **Pack 2.8.0**: the 500 planned links built by script (the seed holds 22 today, Observed), every FR-031 case,
  the interaction answer key.
- **Six change requests** on merged features (F-005, F-006, F-014, F-010/F-013, backend body limit, F-017).
  No new package, service, scope, data class or cost.

## 3. Trace coverage

FR-001 to FR-035, NFR-001 to NFR-003 and SC-001 to SC-013 each map to a component and at least one test (TS-01 to
TS-37), `plan.md` "Requirement-to-design map" (**Observed** by reading; the trace script runs after tasks).
Carried: load at 200 users and year-3 volumes, complete roll-up above 300 people (F-036).

## 4. Checks run

| Check | Result |
|---|---|
| `check_gate.py --feature 016 --gate G2` | **passed** (Observed, start of stage and again before this pack) |
| `check_gate.py --baseline` | **passed** (Observed) |
| Contract parse with `$ref`s | **not run**: a parser needed a permission this run did not have (refused). Text count: 12 `operationId`, 27 `additionalProperties: false` (Observed). **TS-01 is the first task** (P5 Open) |
| Answer-key schema JSON syntax | passed (`jq empty`, Observed) |
| A-05: F-013 approved spec in git | not found in any ref (Observed: the two revisions hash `9eeda122bbe1`, `46d06b2158a4`) |
| build, test, lint, type check, scan | not run (no code changed) |
| Independent plan review | not arranged by the agent (A1 rule 11) |

## 5. Decisions and open items for you

| ID | Recommendation | Owner | By |
|---|---|---|---|
| DEC-F016-01 | Approve CR-F016-01 (F-005: types as code, `removal` + restore, list options, topic read/remove, RS-20, 60-write change sets) | architect (F-005 owner) | G3 |
| DEC-F016-02 | Approve CR-F016-02 (F-006: draft rule, removal grants, owned-stakeholder grant, associate, types validator, registries) | product owner as F-006 owner; security lead | G3 |
| DEC-F016-03 | Approve CR-F016-03 (F-014: timeline column, `topic` list, regenerated key, roll-up module) | product owner | G3 |
| DEC-F016-04 | Approve CR-F016-04 (F-010 interactions item; F-013 fields, quick create) | product owner; architect | G3 |
| DEC-F016-05 | Approve CR-F016-05 (32,000-character body on the two form writes) | architect; security lead consulted | G3 |
| DEC-F016-06 | Pack 2.8.0, seeds re-derived | synthetic-data owner | G3 |
| DEC-F016-09 | CR-F016-06: calendar read of one event the user opened, without capture opt-in (recommend option (a)) | privacy and compliance owner | before G5 |
| DEC-F016-11 | Message wording UI-07 | product owner | G3 |
| OI-F016-03 | A-05 verbatim comparison against the approved F-013 Story 5 / FR-029 (plan "A-05 comparison" lists what could be compared) | product owner | **G3** |
| OI-F016-04 | **Q6**: confirm option A (owned stakeholders = linked person or that person's organisation they own, plus interactions they own) | product owner | **G3** |
| OI-F016-06 | E09 check on pack 2.8.0 text (WVR-002) | reviewer | G3 |
| OI-F016-01, -02, -08, -09, -10 | Store-level drafts; Dataverse query forms; Graph register uses; REG rows; timing residual | as `checklists/open-items.md` | before G5 |
| OI-F016-07 | Spec wording fixes from the G2 record, at the next spec edit (not done now so G2 stays valid) | product owner | next spec edit |

### Assumed defaults you confirm by approving

| ID | Default | Where | Contradicts a source? |
|---|---|---|---|
| DEC-F016-07 | Engager updates own interactions only ("shared" undefined; most restrictive) | CR-F016-02; OI-F016-11 | No (narrower than FR-014's words; flagged) |
| DEC-F016-08 | ≤ 40 links, ≤ 10 topics, ≤ 40 types, choices scan ≤ 1,000, ≤ 3 store pages per call | data-model | No |
| DEC-F016-10 | Non-owner always told "you can't open the original" on mail/calendar `not_found`; one combined document message | R-12 | No |
| DEC-F016-12 | `/interactions` shows only restore-list links (no interaction list) | UI-05 | No |
| Owned-stakeholder reach | linked person or that person's own organisation, not ancestors | R-09 | No |
| Organisation timeline > 300 people | incomplete, said in words (as F-014) | R-04, M-04 | No |

## 6. Changes to `spec.md`

None (`checklists/spec-changes.md`).

## 7. Constitution check

All 20 principles mapped to controls in `plan.md`. **Open**: P5 (contract not machine-parsed; TS-01 first), P8 items
DEC-F016-09 and OI-F016-09. No human-owned file was edited; the agent-context update was skipped as `AGENTS.md`
requires.

## 8. Recommendation

1. Run `/speckit.checklist`.
2. Decide DEC-F016-01 to -06 and -11; confirm the assumed defaults in §5.
3. Record Q6 (OI-F016-04) and the A-05 comparison (OI-F016-03) in the G3 approval record.
4. Note DEC-F016-09 and the before-G5 open items with their owners.
5. Approve G3. The tasks stage then keeps TS-01 first and one CR per task.

## Sources used

As `plan.md` "Sources used".

Waiting for human decision on G3.
