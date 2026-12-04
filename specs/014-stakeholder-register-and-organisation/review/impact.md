# Impact of tasks feedback 1 — F-014 (5 Dec 2026)

Tasks gate feedback 1 decides both blocking findings and every worth-fixing item of `reviews/tasks-review.md`. Still
40 tasks. `spec.md`, `plan.md` and `data-model.md` change (blocking item 1 asks for DEC-F014-15 to be recorded where
FR-029 can cite it), so G2 and G3 report STALE for them; they are re-approved with G4.

| Feedback item | Artifacts changed |
|---|---|
| 1 DEC-F014-15 (FR-029 population) | `spec.md` Clarifications (new session) and FR-029 (SCH-24, SCH-25 in `checklists/spec-changes.md`); `plan.md` "Decisions and waivers" DEC-F014-15; `data-model.md` §2 seed-population note; `test-strategy.md` TS-37; `tasks.md` T013 (external persons = government cast, no seeded internal person, Local people count over the government population; new `register-pack-internal-people.test.ts`, one internal person per identity-seed account after a sync), T014, T031 (passes that test), Dependencies (US7 needs T014) |
| 2 NFR-002 accessibility | `test-strategy.md` TS-40; `tasks.md` T015 (owner picker and flows, tree, move dialog, archive confirm, "Confirm record", each open; responsive pass at 1280, 1024, 375 px), T019, T022, T026, T029, T033 "passes" lines, T038 (named G5 reviewer check RC-F014-RL on the UI text list), Required task types, Coverage NFR-002 |
| 3 Late read doors | `tasks.md` T015 (TS-03, TS-05 name them), T016 (501 until T019/T026), T019 and T026 (door registry; TS-03, TS-05 in "passes") |
| 4 TS-02 "all 19" | `tasks.md` T034, T035 (claim removed), T016 and T040 (claim moved), Dependencies, Parallel examples |
| 5 Move refusal, cross-scope move | `tasks.md` T025 |
| 6 No-owner responsible person | `tasks.md` T020 (TS-17) |
| 7 `getUserAccount` faults | `tasks.md` T004 |
| 8 Request ids | `tasks.md` T003 (new `record-store-f014-request-id.test.ts`), T004, Required task types (Observability) |
| 9 F-013 door-inventory test | `tasks.md` T015 ("confirm unchanged; edit only if it fails, record why") |
| 10 Commit | **Reviewer note**: not done. `prompts/apply-feedback.md` rule 4 forbids this step to commit; the person or the sdd driver commits `tasks.md` and `traceability.md` before approving G4 (also in `tasks.md` and the G4 pack) |
| 11 SC-010 pipeline step | `tasks.md` T038 (`pipeline/proposed/ci-f014-additions.yml`, `pipeline/proposed/F-014-handoff.md`), Coverage SC-010 |
| "Anything else" (most restrictive) | A1: T034 observes the link pick through `listReferenceValues` (ASSUMPTION) |

Also: `analysis.md` re-checked (status table; one critical count, 0) and copied to the pack folder;
`traceability.md` regenerated (PASSED); G4 pack revision 2 with new hashes. Not changed: contracts, CRs, ADRs,
`threat-model.md`, `nfr-verification-plan.md` (its NFR-002 row already names a reading review and axe on every new
dialog).

---

# Impact of plan feedback 3 — F-014 (5 Dec 2026)

Plan gate feedback 3 decides the one pass-3 blocking finding (change-history values reachable by business users).
`spec.md` is **not** changed (`checklists/spec-changes.md`, "Plan gate feedback 3"). No `tasks.md` or `analysis.md`
exists yet, so no task is invalidated. The register contract (`register-bff.openapi.yaml`) is unchanged.

| Feedback item | Artifacts changed |
|---|---|
| (a) Separate audit call context | CR-F014-01 part B: Why row; new `AuditCallContext` port row; `readChangeHistory` row (user's call unchanged, `ChangeHistoryEntry`; `AuditedChangeHistoryEntry` for the audit context only); connector row (`unavailable` outside simulated mode, no audit credential); `record-store-port.md` row. F-006 `access-reads.readChangeHistory` and `ChangeHistoryEntry`: **no change**. `data-model.md` class note; research R-09; `connector-impact.md` CON-08 row and a new row in the identity-uses table; `ring-fencing-residency.md` surfaces note; plan Summary 3a, P3, P6, P7, P17, Access design, threat summary, Simplicity check, FR-012/FR-021/FR-025 map rows, Sources; architecture §10.2, B-boundary note, §10.3 flow 6, new S6 |
| (b) Mock rule | CR-F014-01 part B mock row: identity `records-audit`, rule **RS-19**; `connector-impact.md` mock column; architecture §10.2 |
| (c) Tests | TS-15, TS-25, TS-28 read as the audit call context; new **TS-44** (business user via F-006 gets no `changes`; no persona gets `changes`; `records-audit` refused elsewhere and on user routes; type test; import scan; non-simulated `unavailable`); CR-F014-01 tests B; answer-key schema `history` description; `nfr-verification-plan.md` NFR-DAT-01 row |
| (d) Records to match | T-21 control (and P-04, E7); new T-23 (a user route obtaining the audit context); DEC-F014-13; the audit-persona ASSUMPTION replaced (now the decided audit call context) plus one ASSUMPTION for non-simulated mode; G3 pack §2, §3, §5 |
| Tasks stage | unchanged: at most 40 tasks; one CR per task; TS-01 first. TS-44 belongs to the CR-F014-01 task |

Gate packs: `governance/packs/014-stakeholder-register-and-organisation/G3-pack.md` revised (revision 4) with new
hashes.

---

# Impact of plan feedback 2 — F-014 (5 Dec 2026)

Plan gate feedback 2 changed the plan artifacts below. `spec.md` is **not** changed (`checklists/spec-changes.md`,
"Plan gate feedback 2"). No `tasks.md` or `analysis.md` exists yet, so no task is invalidated.

| Feedback item | Artifacts changed |
|---|---|
| 1 History door removed | contract: `getStakeholderHistory` path, `HistoryEntry`, `HistoryPage` removed; `info.description` and `NotAllowed` updated (19 operations: 8 read, 11 write). `data-model.md` class note, §3 (`HistoryEntry` row removed), §5 (`history_not_allowed` removed), §6. CR-F014-06 rewritten to part A only (file name kept). CR-F014-01 part B (read only by the CON-08 history-values contract test, as the records mock's audit persona) and its test B. TS-02 (no history route), TS-15, TS-25, TS-28 (connector-level audit test). T-12, T-21, P-04. `ring-fencing-residency.md` surfaces (row removed, note added) and residency row. `register-screens-ui.md` routes note. Answer-key schema `history` description. `nfr-verification-plan.md` NFR-001 and NFR-DAT-01 rows. `privacy-assessment.md` "Who sees it?". research R-09. `checklists/open-items.md` OI-F014-08. plan Summary 1 and 3a, Technical Context, P3, P7, P8, P17, F-006 dependency row, project structure, integration and location tables, Access design, threat summary, DEC-F014-13, DEC-F014-14, OI-F014-01, OI-F014-08, assumptions, Simplicity check, FR-012/FR-021/FR-025 map rows. Architecture §10 intro, §10.2, §10.3 flow 6, S6 removed, §10.5 |
| 2 D14 confirmation at G3 | plan P7 row and OI-F014-10 (due at G3, in the G3 approval record; the "before G5" reading withdrawn); `checklists/open-items.md` OI-F014-10; `ring-fencing-residency.md` confirmation paragraph; `checklists/spec-changes.md` closing note; G3 pack §5 |
| 3 `listUnder` fallback | contract `getOrganisationRecord` and `listOrganisationPeople` descriptions, `listStakeholders` `organisation` parameter; `data-model.md` §4 last bullet; CR-F014-01 vendor-facts paragraph; ADR-F014-04 Consequences; `ring-fencing-residency.md` point 5; `nfr-verification-plan.md` organisation page row; research R-07; T-02 residual (R-T02); TS-24 non-simulated check; UI-03; plan Access design, OI-F014-01, residual risks; architecture §10.3 flow 3, S5 failure paths |
| 4 `earlierName` assumed default | G3 pack §5 assumed-defaults table; `data-model.md` §1.2 note; plan assumptions |
| Tasks stage | unchanged: at most 40 tasks; one CR per task (CR-F014-01 to -06, -06 now part A only); TS-01 first |

Gate packs: `governance/packs/014-stakeholder-register-and-organisation/G3-pack.md` revised (revision 3) with new
hashes.

---

# Impact of plan feedback 1 — F-014 (5 Dec 2026)

Plan gate feedback 1 changed the plan artifacts below and, for two decisions, `spec.md`. No `tasks.md` or
`analysis.md` exists yet, so no task is invalidated. The tasks stage must take the constraints in the last row.

| Feedback item | Artifacts changed |
|---|---|
| 1 DEC-F014-12 (primary owner at create) | `spec.md` Clarifications, FR-014, SC-003, Actors (SCH-19 to SCH-21); `plan.md` Summary, Access design, Decisions; `data-model.md` §5; contract `createPerson`, `createOrganisation`, `PersonCreate`/`OrganisationCreate.primaryOwner`, `NotAllowed`; UI-04, UI-07; TS-18; T-22 |
| 2 Hidden organisation id from a request | `data-model.md` §4 (`requestedOrganisation`), §5 (`organisation_not_found`); contract `createPerson`, `updatePerson`, `createOrganisation`, `updateOrganisation`, `checkDuplicates`, `PersonCreate.organisation`, `BadRequest`; `ring-fencing-residency.md` point 2 (corrected) and surfaces; T-03 widened, T-19 added; TS-12, TS-24; ADR-F014-04; research R-07, R-14; architecture §10.3, S4; UI-07 |
| 3 DEC-F014-13 (change history class, option (b)) | contract `getStakeholderHistory`, `HistoryEntry` (all `security`), `OrganisationDetails.earlierName`/`nameChangedOn`; `data-model.md` class note, §1.2, §1.3, §3, §5; ADR-F014-06; CR-F014-01 parts B and D; new CR-F014-06 part B; P-04, T-21; TS-15, TS-25, TS-28; UI routes, UI-03; research R-09, R-10; `spec.md` Clarifications, data table (SCH-22); plan OI-F014-08; `checklists/open-items.md`; architecture S6; `privacy-assessment.md`; answer-key schema `history`, `record.earlierName` |
| 4 `personType` on PersonCreate | contract `PersonCreate.personType` (403 `directory_owned` for internal); TS-14 |
| 5 Tree cap | contract `TreeView.truncated` and 500-node total; T-13; TS-22; UI-03; answer-key schema `tree.truncated`; architecture S5 |
| 6 Organisation page budget | `nfr-verification-plan.md` NFR-001 budget row (≤ 16 calls; 3 pages of 100 people); contract `OrganisationRecordView.rollUpComplete`; TS-07, TS-39; plan Performance, P12; carried to F-036 |
| 7 data-model §3 layout | "Name mapping" paragraph moved below the table |
| 8 One hierarchy fallback | CR-F014-01 (part E connector row, vendor facts), ADR-F014-04, D14 point 5, plan OI-F014-01, contract tree and duplicate doors, architecture S4, S5 |
| 9 Threat rows | T-19 (input-id oracle), T-20 (reference-value writes, TS-29) |
| 10 P5 | plan Constitution Check P5; TS-01 (first task, `$ref` resolution) |
| 11 UI-05 owner picker | contract `PersonTypeFilter`, `SearchRequest.personType`, `StakeholderCard.hubUser`; data-model §3; UI-05; TS-21 |
| 12 `addSecondaryOwner` 412 | removed from the contract |
| 13 Confirm right | new CR-F014-06 part A; DEC-F014-14; data-model §5 (`confirm_not_allowed`); contract `confirmStakeholder`; TS-28 |
| 14 R-14, R-15, A-01 | R-14 cites T-04; R-15 and spec A-01 say 7 organisation and 8 person rows (SCH-23) |
| 15 DEC-F014-08 | not accepted; OI-F014-09 (security lead, before G5); DEC-F014-05, -07, -10, -11 decided as proposed |
| 16 D14 confirmation | OI-F014-10 (compliance owner, security lead, before G5), with a Reviewer note on FR-020's "before G3" |
| Tasks stage | at most 40 tasks; one CR per task (CR-F014-01 to -06); TS-01 first |

Gate packs: `governance/packs/014-stakeholder-register-and-organisation/G3-pack.md` revised (revision 2) with new
hashes.

---

# Impact of spec feedback 1 — F-014

Spec gate feedback 1 changed `spec.md` and `clarifications-pending.md`. No plan, data model,
contracts, tasks or analysis exist yet for F-014, so no downstream artifact is invalidated.

| Artifact | State | Effect |
|---|---|---|
| `checklists/requirements.md` | Exists | Updated: the clarification item is ticked; iteration 3 note added |
| `governance/packs/014-stakeholder-register-and-organisation/G2-pack.md` | Exists | Updated for round 2: new hashes, marker counts (0 and 0), decided questions |
| `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` | Not written | When written (after F-013 merges), they must carry: the directory-sync service identity limited to Internal people and refused to user tokens, listed in the Constitution Check under P6 (FR-023); the person's organisation reference pointing at the unit record and the top-organisation duplicate rule (A-08, FR-008); the primary-owner audit entry and the "own" rights effects (FR-012 to FR-014); linked lists with stored status and no "open" filter, documents with type and date (FR-003, FR-004); the no-hidden-level tree rule (FR-020) |
| `governance/semantics/integration-catalogue.yaml` (human-owned) | On the base branch | The SYS-006 `acts_as` entry for the directory-sync service use must be merged in from the base before G3 |
| SIM 3.2 inventory text (baseline, human-owned) | Unchanged | Updated by its owner at the next baseline refresh; carried to G7 |
| Assessments before G3 | Not written | D14 must confirm FR-020's rule under FS-ACC-03 and FS-ACC-04; D11 connector and mock specifications must include the CON-08 service-identity use and its refusals |
| F-016 brief | Unchanged | F-016 carries "history shows the name that applied on the day" (SYN 7.4, SYN-ORG-04) |
| F-021 to F-024 briefs | Unchanged | Each defines which status values count as "open" and may add the "open" filter on the record page |
