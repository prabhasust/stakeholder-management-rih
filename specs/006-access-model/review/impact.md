# Impact of spec gate feedback 1 on other artefacts

**Ready for review.** Written 2026-12-03 when applying `spec-feedback-1.md`. Lists what the changes to `spec.md` and `clarifications-pending.md` touch beyond this feature's spec.

## This feature

| Artefact | State | What it must do |
|---|---|---|
| `plan.md`, `data-model.md`, contracts, checklists for plan, `tasks.md` | Not yet written | Build from the revised spec. Nothing to repair |
| `checklists/requirements.md` | Updated | Counts and marker figures now match the spec (FR-001 to FR-038, SC-001 to SC-019, 90 coverage rows) |
| `governance/packs/006-access-model/G2-pack.md` | Regenerated | Hashes, counts and question list match the files as left |

## Other features and files (to be changed by their own feature, not here)

| Where | Change needed | Decision |
|---|---|---|
| F-008 (plan, handoff section c, `staff-accounts.ts`) | Replace placeholders `ust_support_admin` and `compliance_reviewer` with the fixed identifiers of FR-033; send `record.read`, `record.export`, `access.denied` and `permission.change` through `SecurityEventSender`; read `adminRole=` and `door=...;requestId=...` as FR-035 defines. Not on this branch, so not checked here (A-10) | D3, D4 |
| F-043 (`simulation-cast.ts`, FR-024 probe) | Derive or reconcile the cast to the identity seed; match `access.denied` on `door=` and `requestId=` | D3, D4 |
| F-012 | Its three hub administrator job actions are `edit` on configuration (A-09); its role-part scenarios pass against this feature's rule | FR-025 |
| F-004 | Extended, not replaced: groups claim read as in `hub-groups.ts`, `auth-decision.ts`. Its connector specification (D11) gains the group-to-role, group-to-scope and group-to-clearance mapping | D2 |
| F-005 | None to its spec. The composite scope `network-and-retail-facing` and `mocks/record-store/access-rules.ts` are followed, not changed | D1 |
| F-009 | Carries leaver timing: a removed membership takes effect when the token is next issued | D2 |
| `data/synthetic/` generator and all 24 seeds | One user set from `sys-001`, scope vocabulary as D1, marked accounts beyond SIM §6.2, new pack version, seeds re-derived | D4, FR-019, FR-023 |
| Brief of F-006 (`features.yml`, `docs/roadmap.md`; human-owned or outside this stage) | The convention from F-008 spec gate feedback #2 is carried by FR-016 and FR-035: a `record.read` entry or event puts the actor's administrator role in `adminRole=` | D3 |

## Not applied, with the reason

- Receipts for every allowed read (feedback proposal, in scope as written): carried only on entries the log already holds, so FS-ACC-08's split with Microsoft 365 audit stays. **Reviewer note** is in FR-038 and Story 4 scenario 14.

## Spec gate feedback 2 (2026-12-03)

`spec-feedback-2.md` restates the decisions and items of feedback 1. Each was re-checked against `spec.md`; the spec needed no new requirement, so the table above still holds. What was stale was `governance/packs/006-access-model/G2-pack.md`, which still described the first draft (Q10 default A, 82 coverage rows). It is rewritten, with new hashes.

## Plan gate feedback 1 (2026-12-03)

**Ready for review.** `plan-feedback-1.md` decides four blocking findings, four open items and six worth-fixing items. The spec changed in three sentences (FR-012, FR-017, FR-031; `checklists/spec-changes.md`), so G2's approval of `spec.md` is stale by design and is re-approved with G3.

### This feature

| Artefact | State | What changed |
|---|---|---|
| `spec.md` | Edited (3 sentences) | FR-012 administrator-mapping refusal; FR-031 hidden-field and ring-fenced widening, and the repair exception; FR-017 bounded-queue exception for a general read |
| `plan.md`, `research.md`, `data-model.md` | Edited | Hub-wide clearance; service identity writes the log; AM-13 to AM-16; linked entries; paged export; impact preview; held moves; DEC-F006-19 to -21; merge order with F-010 |
| `contracts/*` | Edited | BFF: export paging, `actingUser`, linked-entry fields, `invalid:<length>` patterns, nullable user totals, repair; store overlay: service-identity create, count-only read, `DocumentsHeld`; port: repair mode, queue, service context |
| `architecture/ADR-002` (revised), `ADR-006` (new) | Edited, added | Writer is the service identity; held move table |
| `threat-model.md`, `test-strategy.md`, `privacy-assessment.md`, `cost-model.md`, `ring-fencing-residency.md`, `connector-impact.md`, `quickstart.md` | Edited | Threats S-26 to S-35, L-07 to L-09, residuals; tests T-VIS-03, T-CAN-02, T-SET-06 to -08, T-SCH-06, T-LOG-10 to -14, T-FC-03, -04, T-RCP-03, T-IMP-02, T-EXP-01 to -03 |
| `checklists/*` | Edited | 14 items ticked with the decision; `open-items.md` rewritten; `spec-changes.md` lists the 3 lines |
| `docs/architecture/architecture.md` | Edited | Sequences 1 to 5 gain the service identity, queue, linked entries, repair, impact preview, paged export, held move |
| `governance/packs/006-access-model/G3-pack.md` | Rewritten | New hashes, changes since last approval, merge order |
| `pipeline/proposed/F-006-layering-rule.md` | New | DEC-F006-18 rule text for a person |
| `tasks.md` | Not yet written | Build from this plan: tasks must include the service-identity operations (T-LOG-11), the canaries (T-CAN-02) and the F-004 change requests |
| `contracts/access-answer-key.schema.json` | Not edited | It already allows `expectedLogEntries` and `refusalCases`; the generator adds the two hub-wide canaries, the no-role refusal entry and the 101-id case as data (data-model §11). Check at the first schema validation that no new field is needed |

### Other features and files (changed by their own feature or a person, not here)

| Where | Change needed | Decision |
|---|---|---|
| F-004 environment-profile schema (merged) | Optional `identity.repairAdministratorGroupId`; app registration emits only assigned groups (CHK030) | DEC-F006-10; change requests for the architect at G3 |
| F-005 canonical model and `table-rules.ts` | Tables 26 `srih_accesslogentry` and 27 `srih_incompletemove`; rule `append-only-log`; the Dataverse application user for the service identity | DEC-F006-02, -20, -21; Dataverse solution feature (DEC-F005-02) |
| F-007 | Completes held moves (`completeMove`); confirms the `IncompleteMove` field names; moves the file; owns the CHK035 residual risk | DEC-F006-21; next replanning |
| F-008 | Accepts `access.repair` as a fifth event type and alerts on it with its single-event rule; reads the new log fields | AM-16 |
| F-010 | Already ahead; F-006 creates exactly `identity.hubGroupRoles` `[{ groupId, roles }]` and `hub-roles.ts` if it builds first | DEC-F006-01; tech lead before G5 |
| `.dependency-cruiser.cjs` (human-owned) | Layering rule text in `pipeline/proposed/F-006-layering-rule.md` | DEC-F006-18 |
| `docs/roadmap.md` (human-owned or next replanning) | Add the F-007 residual risk and DEC-F006-17 to the next replanning | Plan feedback 1, item 8 |
