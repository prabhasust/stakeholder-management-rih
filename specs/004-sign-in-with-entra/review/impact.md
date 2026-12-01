# Impact of G2 feedback #1 and #2 on downstream artifacts — F-004

## G2 feedback #1

**Observed**: no plan, research, data model, contracts, quickstart, tasks or analysis exist yet for F-004 (the feature folder holds only `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `review/` and `reviews/`). Nothing downstream is invalidated.

What the plan stage must pick up from these spec changes:

| Spec change | What the plan must do |
|---|---|
| FR-005, Q7: one trusted issuer, named in the environment profile | Name the profile setting for the issuer; the identity mock's simulated tenant is the issuer in simulated mode |
| FR-034, Q8: only hub-group members are signed in; others refused as "not allowed" | Name the hub-groups setting; seed the hub groups; a refusal test per non-hub account kind (SC-008) |
| FR-007: mock tokens accepted by the backend in simulated mode only | A mode check in the backend's token validation, with refusal tests in sandbox and live configuration |
| FR-012, Q5: one read-only application directory permission | ADR confirming the scope (`Directory.Read.All` candidate or narrower); security lead adds the register entry (O-01) before code uses it |
| FR-011, P-06: log identifier | Confirm the directory object identifier against SC-27 and the `general-personal` handling rule |
| FR-008, FR-014, Story 3 scenarios 2 and 6: time limit, retry waits, failure period | Name the settings and set their defaults |
| FR-009, Q3: session time-out | Name the setting and its placeholder in the UST profile |
| FR-004, FR-020: identity mock offers the sign-in step | Include sign-in in the identity mock's contract file |
| FR-024, FR-025, Q1: 45 Evoenergy accounts, six named | Generator configuration for the six storyline accounts (P-05) and their hub groups |
| FR-033, Q2, Q10: script only; name list source | The seed-build task needs the name list (Q10) before G4 |
| FR-032, decision 5: screening status | Record the screening status in the seed |
| Governance flag "AI" | A short E09 check before G3 |
| Coverage: SIM 5.16 joiner, mover and leaver operation | Not built; F-009 adds it to the identity mock |

## G2 feedback #2

**Observed**: still no plan, research, data model, contracts, quickstart, tasks or analysis for F-004. Nothing downstream is invalidated. What the plan must pick up:

| Spec change | What the plan must do |
|---|---|
| FR-005, SIM-TEN-02: two tenants; Gov-Sim accounts refused as "not signed in" | The identity mock holds two simulated tenants, each with its own issuer; the environment profile names only the Evo-Sim one. A refusal test for Gov-Sim tokens in simulated mode, and the same case in the sandbox run sheet for a person |
| FR-035: one outcome per account kind in every mode | The answer key carries each account's kind and expected outcome; one test per kind reads it (SC-009) |
| FR-034: at least one Evoenergy account with no hub group | The seed configuration names which account, keeping every SIM 6.2 persona able to sign in |
| FR-036: leaver disabled at T, new starter active; content type 24 split | The data model has an account state (active or disabled) and offset dates for join and leave; the identity mock refuses sign-in for a disabled account. Change records stay out of the mock until F-009 |
| FR-012, O-01: `User.Read` and the backend scope are still `proposed` | The security lead approves both register entries and the directory entry by G3; no code may use them before |
| FR-033: regeneration only | The seed-build task fixes failures in the generator or its configuration; no hand edit of a record |

Outside this feature (for a person, at the next replanning): `features.yml` lists F-004 as depending on F-002 only, but the seed needs the F-003 pack and the name list (Q10).

## G3 feedback #1

**Observed**: the plan, research, data model, contracts, quickstart, design files, ADRs and checklists exist and were edited in place. No `tasks.md` or `analysis.md` exists yet, so nothing there is invalidated. Artifacts changed by the spec changes in `checklists/spec-changes.md` (rows 4 to 15), and what a person should check:

| Artifact | Why it changed | What to check |
|---|---|---|
| `plan.md`, `research.md`, `data-model.md` | FR-012 (`Directory.Read.All`, no `User.Read`), FR-014 (circuit open period), FR-017 (two segments), FR-033 (review record, derived labels), FR-009 (idle time-out), FR-011 (sign-in log), new FR-037 (guest), mock-token guard before the signature, key refetch cool-down, packages and licences, Decisions for G3 | Backend outcome order, refusal table and `guest_account` agree across the three; DG ids in the Decisions table match the checklist |
| `contracts/bff-auth.openapi.yaml` | `X-Request-Id` on 400 and 429; no 429 on `/health/*`; guest reason | Every reply declares the header; health has no 429 |
| `contracts/identity-mock.openapi.yaml` | `Directory.Read.All` role; `TestTokenRequest` overrides `omitScope`, `omitGroupsClaim`, `guestAccount`; parity shapes for `User`, `Group`, `Member`; `errorCode` in the request log | CON-01's contract test is run against these shapes in sandbox as well |
| `contracts/environment-profile.schema.json` | `backend.rateLimit`, `identity.keyRefetchCooldownSeconds`; loopback refusal on every address field; `simulated` refused in a `client` environment | Fixture profiles under `tests/fixtures/environment-profiles/` validate against it |
| `contracts/identity-seed.schema.json`, `identity-answer-key.schema.json` | `generationId`; test id `FR-037-guest-account` | The F-003 seed loader extension reads `generationId` |
| `architecture/ADR-001`, `ADR-003`, `ADR-004` | Packages and licences, mock-token guard order, `Directory.Read.All` | ADR-003 is "decided"; the security lead adds the register entry |
| `connector-specification-con-01.md`, `mock-specification-identity.md`, `threat-model.md` (T-05, T-09, T-11, T-17; new T-28 to T-30; residual risk), `test-strategy.md`, `nfr-verification-plan.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `cost-model.md`, `quickstart.md` | Follow the decisions above | Test files named in `test-strategy.md` match the threat-model tests |
| `docs/architecture/architecture.md` | Third tenant removed; check order; review-before-use sequence; circuit wording; plan hash | F-004 section agrees with the plan |
| `governance/packs/004-sign-in-with-entra/G3-pack.md` | Regenerated: hashes and counts match the current files | Hashes are of the files as they stand |

**Spec re-approval**: the spec changed (FR-037 and SC-012 are new; FR-009, FR-011, FR-012, FR-014, FR-017, FR-033, Story 1 scenario 5, Story 3 scenario 6, Story 4 scenario 4 and Story 5 scenario 10 were reworded). A person re-approves it at G3.

**Stale approvals expected at this gate**: G2 (the spec changed). Re-approved with G3.

**For the tasks stage**: tasks for FR-024 to FR-033 come last (CHK044 option C); pure rules first (`decideAuthOutcome`, profile loader, `SecretStore`, CON-01 against its contract); nothing that signs in a seeded account until the name list and the review record exist; no task writes a scope before the register is updated (O-01).

## Tasks feedback #1

**Observed**: `tasks.md`, `plan.md`, `quickstart.md`, `traceability.md`, `analysis.md`, `governance/packs/004-sign-in-with-entra/analysis-report.md` and `G4-pack.md` were edited in place. `spec.md`, `research.md`, `data-model.md`, `threat-model.md` and every file under `contracts/` were not changed.

| Artifact | Why it changed | What to check |
|---|---|---|
| `plan.md` | Decisions DG-03, 05, 06, 07, 08, 10, 12, 13, 14, 25 recorded; three packages; two `start:local` options; new section "Changes to the G3-approved plan"; P6 and DG-02 now say the register entries are done | The G3 change list is what you approve; the plan hash is in the G4 pack |
| `quickstart.md` | Step 5 gives `--profile` and `--identity-seed` and who may use each | Matches plan "Commands" and T055 |
| `tasks.md` | All 7 task fixes, H table, T009 first, T140 and T141 added, T104 changed | Task numbers in "Dependencies" and "Parallel execution" exist |
| `traceability.md`, `analysis.md`, `analysis-report.md`, `G4-pack.md` | Regenerated | Hashes in the pack are of the files as they stand |

**Not changed, and why**: `contracts/invented-names.schema.json` already allows `suppliedByRole: "synthetic-data-maintainer"`, which T141 writes, so no contract change. `contracts/bff-auth.openapi.yaml` already gives `/health/*` `security: []`, so T010 was the file that was wrong.

**Stale approvals expected at G4**: G3 for `plan.md` and `quickstart.md` (changed by this feedback). Re-approved with G4.

**For F-048**: T104 needs F-048 merged and its name lists readable by T141. If their shape differs from "given names and family names as two lists", T141 stops with a stop note instead of guessing.

## pr feedback #2

**Observed**: the code, tests and notes changed. The plan documents were **not** edited (they are G3-approved); these now read differently from what was built, and a person decides whether to edit them or to accept the notes as the record (`implementation-notes.md`, "pr feedback #2: what was done").

| Plan document | What it says now, and what was built instead |
|---|---|
| `data-model.md` "IdentitySeed" (`packVersion`), `research.md` line 213, `quickstart.md` step 2, `tasks.md` T120, `plan.md` "Rollback" | Pack `1.1.0`. Built: `2.1.0`, the next minor above what the pack configuration held (2.0.0), as the feedback says. `docs/runbook-f004.md` (not a plan document) was corrected to roll back to 2.0.0 |
| `data-model.md` "IdentitySeed" counts, `plan.md` "Seed and answer-key generation" step 4, `tasks.md` T119 | The fault fixtures are in `data/synthetic/faults/sys-001/faults.yaml` and not in `records`. Built: inside `records`, as pack rule R9 puts them in every seed; no `faults.yaml` is written |
| `data-model.md` "Access metadata for directory items" (P-02) | Viewers are the CON-01 identity and the user. Built: the two personas, as F-048's access-plant rule requires of an ordinary item |
| `data-model.md` `DirectoryGenerationLog` | Lists the log's fields. Built: one more, `seedSha256` |
| `data-model.md` `DirectoryUser` `jobTitle`, `tasks.md` T105 | A job title is a baseline cell. True for the 45 Evo-Sim accounts; a Gov-Sim account's title is a position from F-048's cast plan, because no baseline table names one |
| `plan.md` row for F-003, `tasks.md` T120 | The directory step is "called from the pack generator". Built that way, and the items are pack items of a new kind `directory` |
| `contracts/identity-seed.schema.json` | **Edited** (records may be the access plant and the fault fixtures) |
| `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (F-048's) | **Edited**, additive: the kind `directory`, two scopes, an optional `directory` object |
| `specs/048-local-data-pack-at/` tests and plan | F-048's tests that assert the pack's items and viewers were not changed except `local-pack.test.ts` and `seed-routing.test.ts` (see the notes). F-048's owner should know a new item kind now exists in its pack |

**Stale approvals expected at this gate**: G3 for `identity-seed.schema.json` (contracts changed by this feedback) and F-048's G3 for its pack schema. Re-approved with the code gate.

## pr feedback #3

**Observed**: the header comment of `mocks/shared/seed-review-check.ts` changed (no code). `data-model.md`, `research.md`, `quickstart.md` and `plan.md` were edited in place to match the build (the table under "pr feedback #2" above is now resolved for them). `tasks.md` has T125 ticked and nothing else; T105, T119 and T120 keep their wording and `implementation-notes.md` ("pr feedback #3") is their record. Contracts, spec, threat model and the seed were not changed. The seed hash is still `4811379b210c`.

**Still open for a person**: `nameScreening.status` reads `not_screened`; the reasons and the option to change it are in the notes. Changing it means a new generation and a new review record.

**Stale approvals expected at this gate**: G3 for `data-model.md`, `research.md`, `quickstart.md` and `plan.md` (edited by this feedback); G4 for `tasks.md` (tick). Re-approved with the code gate.
