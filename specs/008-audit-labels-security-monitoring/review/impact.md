# Impact of PR feedback 1 (2026-12-03) on other artifacts

Written at the pr gate. Re-approved at the code gate (reviewer's decision).

| Artifact | Effect | State |
|---|---|---|
| `plan.md`, `research.md` (R-17), `threat-model.md` (T-C12-07, T-BFF-05, T-BFF-06) | Classifier, refusal audit, 409, role identifier, alternate keys | Edited |
| `data-model.md`, `spec.md`, `test-strategy.md`, `contracts/pack-additions.schema.json` | `hub_admin` is now `hub_administrator`; `data-model.md` also states how a forwarded audit event is labelled | Edited |
| `contracts/elevation-api.openapi.yaml` | 1.1.0; 409 declared on `POST /v1/elevation-requests` | Edited |
| F-005 `contracts/record-store-webapi.openapi.yaml` | 1.1.0; `x-alternate-key` on the four F-008 tables. F-005's tests that pinned 1.0.0 are updated | Edited (F-005's G3 is not reopened) |
| `infra/dataverse/proposed/srih-security-tables.md`, `handoff.md`, `implementation-notes.md` | Alternate keys required; role decision closed; red-run table | Edited |
| `tasks.md` | Task text of T043 still says `hub_admin`; tasks.md is ticks only | Not edited; a person updates the word at re-approval |
| `analysis.md`, `nfr-evidence.md`, `threat-model-results.md`, `release-notes-draft.md`, `uat.md` | Not re-run for the new rows (T-C12-07, T-BFF-05, T-BFF-06 have tests; results are in `implementation-notes.md`) | Not edited |
| Generated pack (`data/synthetic/generated/`, `inputs/sys-011-events.json`) | Rebuilt with `npm run generate` (persona value) | Regenerated |
| `AGENTS.md`-listed human-owned files | None touched | n/a |

# Impact of convergence feedback 1 (2026-12-03) on other artifacts

Written at the convergence gate. The spec changed (FR-018, FR-019, FR-036, SC-007, D-PLT, new decisions D-OD3-1 to D-OD3-7), so these follow. Re-approved at the code gate.

| Artifact | Effect | State |
|---|---|---|
| `architecture/ADR-003-con12-graph-operations-and-permissions.md` | Rewritten: accepted, two application audit scopes, delegated labels, lists as settings, metered, no record labels | Edited |
| `change-requests.md` CR-F008-02 | Corrected entries, decision recorded; new action row for the GEN-003 review | Edited |
| `cost-model.md` | Line 7 and Q-3 answered (USD 0.00185 per call) | Edited |
| `mock-specifications.md`, `connector-specifications.md`, `contracts/audit-labels-mock.openapi.yaml` | OD-3 design; counts follow the pack | Edited |
| `contracts/pack-additions.schema.json`; `specs/048.../local-pack.schema.json`; new `contracts/audit-labels-seed.schema.json` | Counts and kinds | Edited |
| `plan.md`, `research.md`, `threat-model.md` (T-C12-04 to 06), `checklists/open-items.md`, `checklists/spec-changes.md` (46 to 49), `handoff.md`, `sandbox-handoff.md` | Decision rows and status | Edited |
| `tasks.md` T086 to T093, T102 text | Out of date (31 events, `Sites.Selected`, 20 plants); tasks.md is ticks only, so a person updates the wording at re-approval | Not edited |
| `analysis.md`, `nfr-evidence.md`, `threat-model-results.md`, `release-notes-draft.md`, `uat.md`, `data-model.md` section on labels | Still describe CON-12 as held or use the old counts | Not edited; a person or the next run refreshes them |
| `docs/architecture/architecture.md` | Not rechecked for the delegated label flow | Not edited |
| F-004 identity seed | New generation GEN-003 from the pack version rise | Needs a person's review |
| `AGENTS.md`-listed human-owned files | None touched | n/a |

# Impact of spec feedback 1 and 2 on other artifacts

**Status**: Needs input (one roadmap and governance action list for a person).

## Downstream artifacts in this feature

None exists yet. There is no `plan.md`, `research.md`, `data-model.md`, `contracts/` or `tasks.md` for F-008, so no plan, checklist or task is invalidated. The plan must start from the spec as changed here. Feedback 2 changes what the plan and contracts must carry:

- The CON-14 read returns, for each approval, the approver's group membership and the approval's arrival time (FR-003, FR-028), and the hub checks them.
- The hub is the one sender of elevation events through CON-13 (D-Q11); the privileged access mock sends nothing to the monitoring mock.
- The privileged access mock has a third fault mode, "approval check off" (FR-030, P-09).
- An elevation request has a further outcome, "approval refused by the hub" (Key Entities).
- The CON-14 connector specification states the dedupe rule (FR-025).

Artifacts regenerated in this round:

- `checklists/requirements.md`: counts and open items brought in line with the current spec.
- `governance/packs/008-audit-labels-security-monitoring/G2-pack.md`: current hashes, all decisions, no open question, open items OI-1 to OI-4.

## Effects outside this feature (a person acts; none is edited here)

| Item | What changes | Who acts | When |
|---|---|---|---|
| `features.yml` F-009 | Add F-008 to `depends_on`. F-009 applies the support group change to the identity mock and proves IT-24, IT-36 and IT-74 end to end (D-Q1) | Product owner | Next replanning |
| `features.yml` F-006 | Add to the brief: a `record.read` event puts the actor's administrator role in `detail`, so the administrator-reading-a-restricted-record alert can match it (D-ALR, FR-013) | Product owner | Next replanning |
| `features.yml` F-032 | Add to the brief: deliver the monitoring mock's held alert message to the Teams mock (D-Q3) | Product owner | Next replanning |
| `features.yml` F-034 | Add to the brief: the page that shows the access report (D-Q4) | Product owner | Next replanning |
| `features.yml`, new feature | Records retention, legal hold and disposal (NFR-DAT-03 records design, NFR-DAT-04, NFR-DAT-05, IT-25) (D-Q5) | Product owner | Next replanning |
| `features.yml` F-011 | Confirm the brief covers environment administrators: access groups and just-in-time elevation in the hosting profile (D-ADM) | Product owner | Next replanning |
| `features.yml` F-008 | Optionally add F-003 to `depends_on` (dependency note in spec A-01) | Product owner | Next replanning |
| OI-1 | Data Classification and Privacy Standard handling-table wording for `security` targets (D-CLS) | Compliance owner | G3 |
| OI-2 | Carrier for system administrators and shared-service administrators | Product owner | Next replanning |
| OI-3 | Decided (D-OI3): add `general` to SYS-010's data classes in `governance/semantics/integration-catalogue.yaml`, a human-owned file | Catalogue owner | Before G3 |
| OI-4 | Carrier for the incident response runbook (NFR-SEC-S08) | Product owner | Next replanning |
| P-08 | SIM 10.2 change request (F14) for the seven new settings | Product owner | G3 |
| P-09 | Third mock fault mode, "approval check off" (SIM 5.3 names two) | Test lead, security lead | G3 |
| Glossary | Proposed terms in P-02, now including "client approver" and "approver group" | Glossary term owners | G3 |

## Impact of plan feedback 3 (2026-12-01)

`spec.md` changed (row 46 of `checklists/spec-changes.md`); its hash is now `a94371522242`. G2 stays STALE until a person re-approves the spec at this gate.

| Artifact | Effect | Done in this round |
|---|---|---|
| `spec.md` | FR-010 and US1-20: `reason` removed from the detail keys; `refusal=<code>` carries the refusal code; a detail with `reason=` is refused | Edited |
| `data-model.md` | §3 key list; §2 rule for a 400 to a stored cursor (D-CUR-400) | Edited |
| `connector-specifications.md`, `mock-specifications.md`, `architecture/…`, `docs/architecture/architecture.md` | CON-14 §7 400-on-cursor rule; the monitoring mock refuses `reason=`; S-7 failure line | Edited |
| `contracts/security-monitoring-mock.openapi.yaml` | `detail` pattern and description: `reason` replaced by `refusal` | Edited |
| `test-strategy.md`, `threat-model.md`, `research.md`, `plan.md` | TS-EVT-03 extended; TS-ATT-01 uses `refusal=`; new TS-CUR-02; decisions D-REASON and D-CUR-400; spec hash | Edited |
| `checklists/` | CHK036, CHK037 added and ticked; counts 37 items; row 46 | Edited |
| Effect outside the feature | F-009 and F-043 read `detail`: the key `refusal` replaces `reason` in refused approval events | Product owner, next replanning |

## Impact of plan feedback 2 (2026-12-01)

The spec changed again (`checklists/spec-changes.md`, rows 41 to 45). Its hash is now `104a8be1c81a` (G2 approved `729baa642f0b`), so G2 stays STALE until a person re-approves the spec at the plan gate.

| Artifact | Effect | Done in this round |
|---|---|---|
| `spec.md` | FR-002, US1-3, P-03 (500 characters); FR-003, US1-5, US1-20, P-16 (the tool logs; the hub's sight is Proposed; cursor); FR-004 (access ends no later than 2M − 1 minutes after submission) | Edited |
| `contracts/privileged-access-mock.openapi.yaml` | `since` replaced by an optional `cursor` on both lists; `cursor` returned and required in both responses | Edited |
| `contracts/elevation-api.openapi.yaml`, `contracts/pack-additions.schema.json` | 400 text names the 500 limit; `unmatched` leaves the step list and becomes `expectedUnmatchedEvents` | Edited |
| `data-model.md`, `research.md`, `plan.md` | `ElevationStep` loses `unmatched`; new `srih_readcursor` table (working state); decisions D-CUR and D-RSN; P4 passes when the import rule is added | Edited |
| `architecture/ADR-001`, `ADR-004`; `docs/architecture/architecture.md` S-1, S-7 | Cursor and the fourth table; cursor in the S-7 sequence and its failure path | Edited |
| `connector-specifications.md`, `mock-specifications.md`, `change-requests.md` (CR-F008-03, CR-F008-04), `cost-model.md` | `since` becomes `cursor`; four tables | Edited |
| `test-strategy.md`, `threat-model.md` | TS-ATT-02, TS-ELEV-13, TS-ELEV-03 extended; new TS-CUR-01, TS-OBX-02, T-STO-04 | Edited |
| `checklists/`, `governance/packs/008-…/G3-pack.md` | Regenerated; CHK033, CHK034 ticked, CHK035 (import rule) open | Edited |
| **F-005** (outside this feature) | Its data model gains `srih_readcursor`; the CON-08 mock too | A person acts at the next replanning (CR-F008-03) |
| `tasks.md`, `analysis.md` | Do not exist yet | None |

## Impact of plan feedback 1 (2026-12-01)

The spec changed again to apply the product owner's decisions (`checklists/spec-changes.md`, rows 28 to 40). The spec's hash is now `49e555abfe4e` (G2 approved `729baa642f0b`), so G2 stays STALE until a person re-approves the spec at the plan gate.

| Artifact | Effect | Done in this round |
|---|---|---|
| `plan.md` | Decisions table, dependencies (F-005, F-004), data store rules, task ordering, requirement map | Edited |
| `data-model.md`, `research.md`, `contracts/*` | Append-only request and step rows, derived outcome, hub clock, `door` and `requestId` grammar, refused-attempts operation, scopes returned by the check, 400 and 413 and `Allow` | Edited |
| `architecture/ADR-001`, `ADR-003`, `ADR-004`; `docs/architecture/architecture.md` S-1, S-2, new S-7 | Brought into line | Edited |
| `test-strategy.md`, `threat-model.md`, `connector-specifications.md`, `mock-specifications.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `change-requests.md` (CR-F008-04) | Brought into line | Edited |
| `checklists/` and `governance/packs/008-…/G3-pack.md` | Regenerated from the current files | Edited |
| `governance/packs/008-…/G2-pack.md` | Cites the G2 spec hash; it is the record of G2 and is not regenerated | Not edited |
| `tasks.md`, `analysis.md` | Do not exist yet; the next stage starts from this plan | None |

Effects outside this feature (a person acts; none is edited here):

| Item | What changes | Who acts | When |
|---|---|---|---|
| `features.yml` F-008 | Add F-005, F-004 and F-003 to `depends_on` | Product owner | Next replanning |
| `features.yml` F-004, F-006, F-012, F-019 | Briefs for the producers of the other nine event types | Product owner | Next replanning |
| `features.yml` F-043 | The probe reads `door` and `requestId` from `access.denied` events (P-17); confirm the door list | Product owner | Next replanning |
| Integration Simulation Specification v1.5 §5.3 | Add the refused-attempts operation (CR-F008-04, P-16) | Product owner | Before live |
| `governance/harness/glossary.yaml` | Add the nine terms (human-owned) | Glossary owners | Before G5 |
| `.spectral.yaml` and Spectral install | Override for copied vendor interfaces (OD-4) | Architect | Before the first contract-check task |

# Impact of tasks feedback 1

- `plan.md`: OD-2 and OD-3 rows changed to "before T086"; constitution-check P6 row, the Graph constraint line and the complexity note follow. Re-approved with G4.
- `architecture/ADR-003-con12-graph-operations-and-permissions.md`: the "condition of G4" wording follows. Re-approved with G4.
- `change-requests.md`: CR-F008-02 timing; CR-F008-05 added; two person actions added.
- `data-model.md` line 118 and `docs/architecture/architecture.md` lines 276, 362: changed by task T123 at implement, not now.
- `checklists/`, `spec.md`: no change. `spec.md` wording L1 and L4 wait for the next spec revision.
- `analysis.md` and the G4 pack regenerated.

## Convergence feedback 3 (2026-12-03)

Changed in place, no gate re-run: `analysis.md`, `nfr-evidence.md`, `threat-model-results.md`, `release-notes-draft.md`, `uat.md`, `handoff.md`, `change-requests.md` (GEN-004 and pack 2.3.0; OD-3 decisions 1 to 6 now built), `implementation-notes.md` (new section), `governance/packs/008-audit-labels-security-monitoring/G6-pack.md`. Not changed: `tasks.md` (ticks only, none new in this run), `spec.md`, `plan.md`, `data-model.md`. If CR-F008-03 is approved, F-005's contract, canonical model and records mock change, and F-005's G3 is re-approved.

## Convergence feedback 4 (2026-12-03)

CR-F008-03 approved; F-005 is closed, so its G3 is **not** reopened and the change is re-approved at F-008's code gate. Changed outside F-008's folder: `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (four tables), `packages/canonical-model/` (types, table rules, four schemas), `connectors/record-store/mapping.ts`, `mocks/record-store/` (rule RS-14, scope rule `security`, SPEC.md), and two F-005 tests (`record-store-mapping.test.ts`, `records-mock-rules.test.ts`) plus `canonical-model.test.ts` (new block). Role identifier `ust_support_admin` to `support_admin` touches `spec.md` and `data-model.md` (approved text; value only), the pack generator and `pack-additions.schema.json`, so G1/G2 and G3 text for those two files reads STALE until re-approved. Documents brought up to date: `change-requests.md`, `nfr-evidence.md`, `threat-model-results.md`, `analysis.md`, `handoff.md`, `release-notes-draft.md`, `test-strategy.md`, `checklists/spec-changes.md`, `infra/dataverse/proposed/srih-security-tables.md`, `implementation-notes.md`, the G6 pack. `tasks.md`: ticks only (T104 to T107, T124).
