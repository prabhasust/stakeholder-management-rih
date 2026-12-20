# Implementation Plan: Data quality, stewardship and weekly digest

**Branch**: `sdd/F-031` | **Date**: 2026-12-15 | **Spec**: [spec.md](./spec.md) (G2-approved 15 Dec 2026, `da35b4f06d32`;
**unchanged at this stage**: no agent edits FR-016, see CR-F031-01)

**Input**: Feature specification from `specs/031-data-quality-stewardship-and/spec.md`

**G2 approval record** (15 Dec 2026, product owner, also security lead and compliance owner under WVR-001), applied:
Q1 the NFR-DAT-09 carriers (F-016, F-021, F-022, F-023, F-024, F-034) are **confirmed**, so spec OI-11 is closed; Q2
**OI-04 is raised as a G3 change request at plan** (CR-F031-01) and OI-07's steward exception stays rejected; Q3 the G02
report FS-DQ-01 against F-006 FR-006 is decided as **option C** (the hub administrator sees nothing of the stewardless
list, not even a count; a baseline change note follows, the owner's), so spec OI-01 is closed for this feature; the digest
and notice contents (FR-016 to FR-018, Q1, Q8) are confirmed as written; Q5 the `features.yml` edit for OI-02 is done.

## Summary

**Source**: F-031 FR-001 to FR-029, NFR-001 to NFR-005, SC-001 to SC-012; G2 approval record.

1. **Stewards on the record** (ADR-F031-01): `steward` is a field on all four stewarded types; issue and position gain it
   (CR-F031-02). Assign and change through one door; eligibility judged on the named user's own access (F-014's
   `accessOfNamedUser`, reused). Recertify and "may be steward" use a new F-006 grant condition `recertify` held by the
   data steward (CR-F031-03); assign and the page use the existing `edit` `any` grant (data steward, S&E lead).
2. **Worked out per request, as the user** (ADR-F031-03): five lists, four measures, stale flags and leaver handover in
   `services/bff/src/data-quality/`, with the pure rules in a new shared package **`packages/data-quality-rules`**. Nothing
   derived is stored. Settings reused from F-034's catalogue; two new kinds added there (CR-F031-07).
3. **Digest built on opening** (ADR-F031-02): three dates on the records (`interaction.confirmedOn` new,
   `modifiedOn` existing, `lastRecertifiedOn` new; CR-F031-02, CR-F031-06). The change history is never read.
4. **Weekly notice job** (ADR-F031-04): a 5-minute check in F-012's background service, one item per user per digest
   week, a notice-request outbox for F-032 (CR-F031-11) *(2026-12-15: not built in this build, DEC-F031-01 open)*. **Its inputs need CR-F031-01** (the owner decides at G3; option B,
   a narrow listed no-user read of four setting rows and the digest choices, is recommended).
5. **Digest choice** (ADR-F031-05): a new owner-only table `srih_digestchoice` and a card on F-018's profile page.
6. **Moved, Left, Active from the directory** (ADR-F031-06): F-014's sync writes `personStatus` on leaver, mover and join
   events (CR-F031-04 part A, CR-F031-05).
7. **Pack 2.32.0** (CR-F031-10): every FR-025 case and the data quality answer key, by script.

Eleven change requests on merged features' artifacts (CR-F031-01 to CR-F031-11), all additive except CR-F031-01, which
also proposes a change of one FR-016 sentence for the owner.

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict (`tsconfig.json`) |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`; MSAL as F-004; no router or UI package (F-013) |
| Backend | `node:https` backend-for-frontend (`services/bff`); background service (`services/background`, F-012); existing `jose` `6.2.19`, `ajv` `8.17.1`, `yaml` `2.8.0` |
| Primary dependencies | **None new.** Reused: F-005 CON-08 and records mock; F-006 `decideAction`, `ROLE_RIGHTS`, `grantHeld`, `canSee`, `accessOf`, read and change sequences, `createIdempotentReplies`, `Problem`; F-009 membership record, `groupsOfNamedUser`, pick-up listener, `PickupDirectory`; F-012 `Job`, runner, scheduler, `RecipientGuard`, job control; F-013 record-door conventions, cursor, `startSystem`, served contracts, door inventory; F-014 `owners.ts` (`accessOfNamedUser`, `mayOpen`, `mayChangePrimaryOwner`), `linked-records.ts` (`lastContactOf`), roll-up, internal-people sync, `ConfirmRecord`, `OwnerPicker`; F-034 settings catalogue, settings doors, `businessRoleHoldersOf`; F-010 `registerFeaturePage`, navigation item `care/data-quality`; F-018 `ProfilePage`; F-043 probe registry, job triggers; F-050/F-051 shared components; F-021 `canberraDateOf` pattern |
| Dev tooling (existing pins) | Vitest `4.0.15`, Playwright `1.65.1`, openapi-typescript `7.13.0`, tsx `4.20.6` |
| Storage | One new Dataverse table (`srih_digestchoice`) and five optional columns (CR-F031-02). Notice-request outbox in background memory (simulated; durable store F-011/F-012 DEC-F012-02). Nothing derived stored |
| Testing | Vitest unit, contract, system, security, pack; Playwright e2e, accessibility, performance, pictures |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet. Hosting F-011 |
| Project type | Web screens + backend doors + background job + sync change + connector/mock change + generator extension |
| Performance goals | Page and digest ≤ 3 s at the 95th percentile (NFR-002); notice ≤ 5 min after its time (NFR-001) |
| Constraints | Simulated only; live refused; no AI; no secret in code; no business record read with no user; WCAG 2.1 AA |
| Scale and scope | 9 doors, 1 job, 1 sync change, 2 pages + 1 record section + 1 dialog + 1 profile card; Local pack (about 44 seeded users, 4 named in the spec) |

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is not installed); this feature's security tests `npm test -- tests/security/data-quality` |
| Contract check (first task, TS-01) | `npm test -- tests/contract/data-quality-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` |
| Regenerate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Door inventory | `npm test -- tests/system/door-inventory.test.ts` |
| Access probe | `npm run probe` |
| Browser suites | `npm run test:e2e` |
| Performance | `npm run test:perf:data-quality` (**new script**: `playwright test --config tests/performance/playwright.data-quality.config.ts`) |
| Pictures | `npm run test:e2e:shots-data-quality` (**new script**: `DATA_QUALITY_SHOTS=take playwright test --config tests/e2e/playwright.config.ts data-quality-screenshots.spec.ts`) |
| Web API types | `npm run generate:api-types` extended to generate `apps/web/src/features/data-quality/data-quality-types.ts` from `data-quality-bff.openapi.yaml` |

## Constitution Check — by principle

Every principle of constitution 1.6.0 (**Observed**: `b181f3125d7d`), its control in `governance/gates/gate-catalogue.yaml`
2.7.0, and the evidence. "Open" means a named decision closes it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, NFR and SC maps to a component and a TS row | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Small modules named for their job (`review-dates.ts`, `stale.ts`, `steward-eligibility.ts`, `measures.ts`, `digest-window.ts`), glossary and FS terms, "How to read this change" per PR | "Project structure" |
| P3 Simplest solution; one definition | none in catalogue (E06) | Pass (plan) | **Reused**: F-034 settings `review.months.*`, `stale.days`, `notification.digest.dayAndTime` and the settings doors; F-006 rights matrix (`edit` `any`), read and change sequences; F-014 `lastContactOf`, roll-up, `accessOfNamedUser`, `mayOpen`, `mayChangePrimaryOwner`, owner change, confirm; F-034 `businessRoleHoldersOf`; F-009 membership record and `PickupDirectory`; F-012 `Job`, idempotency, `RecipientGuard`; F-018 owner-only rule RS-21; F-013 conventions; F-014 `IfMatch`, `HubUserRef`, `Date`; F-023 `RoleRef`. **First definitions**: `packages/data-quality-rules`, the nine doors and their views, `NoticeRequestOutbox`, `NoUserSettingsCallContext`, RS-45, `srih_digestchoice`, the data quality answer-key schema. **Changes to others' artifacts by CR only** (CR-F031-01 to CR-F031-11). One role-id test, by design: `digest-sections.ts` asks `se_lead` for FR-018's role-defined section (DEC-F031-13); no access decision depends on it | "Cross-feature dependencies"; "Simplicity check" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Web → backend only; backend → CON-08 (as the user; the existing directory-sync use); background → CON-08 (listed no-user read, CR-F031-01) and CON-01 (service, read-only); no direct call | "Integration decisions"; architecture §32 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `data-quality-bff.openapi.yaml`, `digest-notice-job.md`, `internal-person-status.md`, `data-quality-screens-ui.md`, `data-quality-answer-key.schema.json` written before code. The answer-key schema parses (`jq`, **Observed**). **The OpenAPI file has not been machine-parsed**: the parser needed a permission this session (and the revise session) did not have; **not run**, never reported as passed. TS-01 stays the first task, for the order and for the cross-feature `$ref` risk (a moved path in F-006, F-013 or F-014 is caught there); any finding is fixed before any other task | `contracts/*`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | **Open** for the no-user read (DEC-F031-01, G3); Pass (plan) otherwise | Every business read and write as the signed-in user. **Service identity uses listed**: (1) existing directory-sync write (F-014), widened by `personStatus` on internal people only (CR-F031-04 A, RS-18); (2) existing CON-01 read-only directory read, new user the notice job (no new scope, OI-08); (3) **proposed** "the no-user settings read" (CR-F031-01 option B): four setting rows and the choice columns, read only, refused to user tokens, RS-45. No secret in browser code | `connector-impact.md`; T-15, T-16, T-19; TS-27, TS-41 |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only); D14 confirmation **Open** (OI-F031-04) | F-006 decision on every door and repeat; per-row `view`; counts over returned rows; stale flag per viewer; hub administrator refused before any read (G2 option C); five surfaces added to the pack and probe (CR-F031-09); settings unreadable → unavailable, never a guess | `ring-fencing-residency.md`; TS-03, TS-04, TS-16, TS-25, TS-36 |
| P8 Privacy and accountable AI | GTE-PRV-01 | Pass (plan) for privacy, compliance owner's decision **Open** (OI-F031-03); AI not applicable (no AI runs) | D12 drafted; labels worked out from records, no opinion field, no score; digest never reads history; no AI (FR-023) | `privacy-assessment.md`; TS-44 |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local only) | Loopback; hosting F-011; no new region or service | "Processing location" |
| P10 Test first, synthetic, served when started, answer key | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | Failing test first per TS row; pack by script; every door and the job trigger reached through `startSystem`; read doors probed; every seeded-record test reads the answer key and fails on zero cases | `test-strategy.md`; TS-37, TS-39, TS-40 |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | Job retries per item, never loses one, alerts with no content; settings unreadable stated in words; writes never half applied | TS-21, TS-31, TS-45 |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-031 can measure | 3 s quick checks and store-call budgets; 5-minute notice; year-3 volumes in the end-to-end pass (WVR-PERF-01) | `nfr-verification-plan.md` |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA; words for every flag; keyboard | TS-42 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero new licence and cloud cost, with the reason; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | No new package or service | Technical Context |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | Periods, threshold, completeness lists, defaults are settings; role names come from F-006 | data-model §2 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §32: context, containers, trust boundaries, flows, six sequences each with its failure path | architecture §32 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | No new backend; CON-08 and the records mock changed together; live refused | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | F-031 sends nothing; the notice request goes only to hub users' own accounts and is sent by F-032; no outside recipient | TS-32 |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | Choice in Dataverse; nothing derived stored; outbox holds no record data | `data-model.md` |
| P21 A screen is built when it is seen | none in catalogue (E06/G5) | Pass (plan) | Screens, viewports (1440 × 900, 1024 × 768, 390 × 844), themes (light, dark, contrast) and named states listed | `data-quality-screens-ui.md` UI-12; TS-47 |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access),
**GTE-AGT-02** (no human-owned file edited; the agent-context update skipped as `AGENTS.md` requires).

**Post-design re-check**: no breach and no waiver needed. Open and not marked passed: P5 (first task), P6 (DEC-F031-01),
P7 (OI-F031-04), P8 (OI-F031-03), the DEC rows still "Open" below.

## Cross-feature dependencies

The brief says "Depends on: F-014" (merged). F-031 also consumes other merged features; none is redefined or forked.

| Feature | Consumed | Missing, and how it is handled |
|---|---|---|
| **F-014** (dependency) | person and organisation `steward`/`nextReviewDate` fields; `owners.ts` (`accessOfNamedUser`, `mayOpen`, `mayChangePrimaryOwner`); owner change and confirm doors and screens; `lastContactOf` and the organisation roll-up; internal-people sync and `writeInternalPerson`; `IfMatch`, `HubUserRef`, `Date`; the record pages | the sync never writes `personStatus` and skips leavers; no place on the record page for data quality; no review date at create: **CR-F031-04** parts A to C |
| F-005 | CON-08, records mock, canonical schemas, change history (audit call context for tests) | no `steward` on issue and position, no `confirmedOn`, no `lastRecertifiedOn`, no choice table: **CR-F031-02**; the no-user read: **CR-F031-01** |
| F-006 | `decideAction`, `ROLE_RIGHTS`, read and change sequences, access log, idempotent replies, `Problem`, ring-fencing surfaces | no grant for recertify: **CR-F031-03**; surfaces `builtBy`: **CR-F031-09** |
| F-009 | membership record, `groupsOfNamedUser`, `afterSuccessfulPickup`, `PickupDirectory` | listener has no run: **CR-F031-05** |
| F-012 | `Job`, runner, scheduler, item idempotency, `RecipientGuard`, alerts, job control | no outbox for notice requests: **CR-F031-11** |
| F-016, F-018 | interaction confirm paths; profile page | no `confirmedOn`: **CR-F031-06**; profile card: **CR-F031-08** B |
| F-034 | settings catalogue and doors; `businessRoleHoldersOf` | no digest default channel or completeness lists: **CR-F031-07** |
| F-010 | navigation item `care/data-quality` (`built: false`), `registerFeaturePage` | item not built: **CR-F031-08** A |
| F-043, F-013 | probe registry, job triggers, `startSystem`, served contracts, door inventory | F-031 doors and trigger: **CR-F031-09** |
| F-003, F-048 | generator, screening, reconciliation | the data quality step: **CR-F031-10** |
| F-021 | `canberraDateOf` approach; reminder read pattern (RS-23) as precedent | no change |
| F-032 (not built) | — | sends the notices (CON-02, CON-04) from the outbox; `depends_on` F-031 recorded by the owner (G2 Q5) |
| F-022 (not built) | — | places `RecordDataQualitySection` on the position page and sets a position's review date at create with `nextReviewDateFrom` (hand-off) |

**New shared modules named for later features**: `packages/data-quality-rules` (review state, next review date, stale
reasons, digest time, window and week; F-025 may reuse the stale rule), `apps/web/src/shared/data-quality/
RecordDataQualitySection.tsx` (F-022 and the issue page), `services/background/src/domain/ports/
notice-request-outbox.ts` (F-032 drains it), CON-08 `readNoUserSettings` (only if CR-F031-01 option B). *(2026-12-15: none of the notice job files is built in this build, DEC-F031-01 open.)*

## Project Structure

### Documentation (this feature)

```text
specs/031-data-quality-stewardship-and/
├── spec.md                       # G2-approved, unchanged
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── data-quality-bff.openapi.yaml
│   ├── digest-notice-job.md
│   ├── internal-person-status.md
│   ├── data-quality-screens-ui.md
│   └── data-quality-answer-key.schema.json
├── architecture/  ADR-F031-01 … ADR-F031-06, CR-F031-01 … CR-F031-11
├── threat-model.md               # D04
├── nfr-verification-plan.md      # D05
├── test-strategy.md              # D07
├── connector-impact.md           # D11
├── privacy-assessment.md         # D12
├── cost-model.md                 # D13
└── ring-fencing-residency.md     # D14
```

D10 is `docs/architecture/architecture.md` §32.

### Source code (repository root)

```text
packages/data-quality-rules/                 # NEW shared, pure: review-dates.ts, stale.ts, digest-time.ts, index.ts
packages/canonical-model/schemas/            # CR-F031-02 (issue, position, interaction, person, organisation; digest-choice.schema.json)
packages/access-model/role-rights.ts         # CR-F031-03
packages/settings-catalogue/                 # CR-F031-07 (definitions/data-quality.ts, notifications.ts, kinds.ts)
packages/navigation-catalogue/               # CR-F031-08 A

services/bff/src/
├── api/data-quality-doors.ts                # 6 handlers: input limits → domain → F-006 → views
├── api/digest-doors.ts                      # 3 handlers
├── data-quality/
│   ├── data-quality-settings.ts             # reads the settings as the user; unavailable, never a guess
│   ├── steward-eligibility.ts               # stewardState, candidates (F-014 accessOfNamedUser, mayOpen)
│   ├── stewarded-records.ts                 # the four tables read as the user, archived and internal left out
│   ├── data-quality-lists.ts                # the five lists and views
│   ├── leaver-handover.ts                   # parts held by leavers
│   ├── measures.ts                          # four measures
│   ├── record-flags.ts                      # getRecordDataQuality view
│   └── recertify.ts, assign-steward.ts      # the two writes
├── digest/
│   ├── digest-choice.ts                     # own row, defaults
│   ├── digest-window.ts                     # digest time, date, window (data-quality-rules)
│   ├── digest-sections.ts                   # the four sections (FR-017, FR-018)
│   └── digest-views.ts
├── directory-access/internal-people-sync.ts # CR-F031-04 A (status events)
├── directory-access/directory-pickup.ts     # CR-F031-05
└── api/interaction-write-doors.ts, interactions/confirmed-write.ts   # CR-F031-06

services/background/src/
├── jobs/weekly-digest-notices.ts            # CR-F031-11
├── domain/ports/notice-request-outbox.ts
└── adapters/in-memory-notice-request-outbox.ts, no-user-settings-reader.ts, hub-group-members.ts

connectors/record-store/  mocks/record-store/   # CR-F031-01 (readNoUserSettings, RS-45), CR-F031-02, RS-18 (CR-F031-04 A)

apps/web/src/
├── shared/data-quality/RecordDataQualitySection.tsx, data-quality-words.ts
├── features/data-quality/  DataQualityPage.tsx, DataQualityList.tsx, MeasuresStrip.tsx, StewardDialog.tsx,
│                           RecertifyButton.tsx, data-quality-client.ts, data-quality-types.ts, data-quality-registrations.tsx
├── features/digest/        DigestPage.tsx, DigestChoiceCard.tsx, digest-client.ts, digest-registrations.tsx
├── features/register/PersonRecordPage.tsx, OrganisationRecordPage.tsx   # CR-F031-04 B
└── features/capture/ProfilePage.tsx                                      # CR-F031-08 B

data/synthetic/
├── data-quality-items.ts  data-quality-answer-key.ts  admin-items.ts (settings)
├── config/data-quality-plan.json            # WVR-002 names, screened
└── answer-key/data-quality-answer-key.json

scripts/hub-job-triggers.ts (via system-definition.ts, start-local.ts), scripts/start-background-simulated.ts,
scripts/local-system/served-contracts.ts, mocks/ring-fence-probe/door-registry.ts, tests/security/ring-fencing-surfaces.ts  # CR-F031-09

tests/ contract/data-quality-*  system/data-quality-*  system/digest-*  security/data-quality-*  unit/data-quality-rules-*
      pack/data-quality-*  e2e/data-quality-*.spec.ts  performance/playwright.data-quality.config.ts
```

**Structure decision**: BE-03 layering: `api/` (HTTP) → `data-quality/`, `digest/` (domain, no vendor import) → F-006
access → CON-08. Pure rules in `packages/data-quality-rules`, shared with the background job. The web feature folders
register their pages through `registerFeaturePage`.

## Integration decisions

| Touchpoint | Target | Connector | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Data quality reads (lists, measures, flags, candidates) | SYS-006 | CON-08 | BFF + connector, as the user | "access rules applied to the result?" yes; "ring-fenced?" yes | Yes (records mock) | a person | `data-quality-bff.openapi.yaml` | §31.4 S1 |
| Recertify, assign steward, save choice | SYS-006 | CON-08 | BFF + connector, as the user, `If-Match`, `Idempotency-Key` | same | Yes, changed by CR-F031-02 | a person | same | §31.4 S2, S6 |
| Digest | SYS-006 | CON-08 | BFF + connector, as the user | same | Yes | a person | same | §31.4 S3 |
| Notice job inputs **(2026-12-15: not built in this build, DEC-F031-01 open; see the addendum)** | SYS-006 | CON-08 `readNoUserSettings`, `readDigestChoices` (CR-F031-01 option B) | background + connector, listed no-user identity | "application-only permission?" yes; "business record?" no | Yes, RS-45 (new) | a person (OI-F031-02) | `digest-notice-job.md` DNJ-02 | §31.4 S4 |
| Hub-group members for the job | SYS-001 | CON-01 | background + connector, service, read-only | "application-only permission?" yes | Yes (identity mock) | a person | F-009 / F-004 CON-01 | §31.4 S4 |
| Notice delivery | SYS-002, SYS-003 | CON-02, CON-04 | **not in F-031**: outbox → F-032 | — | — | — | F-032 | — |
| Internal person status | SYS-006 | CON-08 `writeInternalPerson` | backend, directory-sync identity (existing) | "application-only permission?" yes | Yes (RS-18 widened) | a person (OI-F014-04) | `internal-person-status.md` | §31.4 S5 |
| Access-log entries | SYS-006 | CON-08 (F-006) | as F-006 | as F-006 | Yes | a person | F-006 | F-006 |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Data quality and digest screens | radar frontend React + TypeScript | general, general-personal, sensitive, restricted (allowed user only) | browser, loopback; hosted F-011 | Yes (local) |
| Data quality and digest doors, sync change | radar backend runtime | as above | loopback; hosted F-011 | Yes (local) |
| Notice job, outbox | radar backend runtime (F-012) | general, general-personal | loopback; hosted F-011 | Yes (local) |
| CON-08, records mock | SYS-006 | as above | loopback; Dataverse per catalogue | Yes |
| CON-01, identity mock | SYS-001 | general-personal | loopback; Entra ID per catalogue (REG-002 placeholder) | To confirm (compliance owner, existing) |
| Pack, answer key, CI | F-001 pipeline | synthetic | as approved at F-001 | As approved |

## Access design

- **Data quality doors**: F-006 role step first: the caller must hold `edit` on `business` with condition `any`
  (F-014's `mayChangePrimaryOwner`, reused); otherwise 403 with the one body before any store read, so the hub
  administrator gets no name or count (G2 option C). Then every table read as the user through F-006's read sequence,
  a second `view` per row, masked fields `null`, counts over returned rows, restricted reads logged and failing closed.
- **Record flags**: any user who may open the record (F-006 `view`); otherwise 404 (one body for hidden, unknown, not
  stewarded).
- **Writes**: assign needs `edit` `any` plus F-006 `edit` on the record; recertify needs `approve` `recertify` plus `edit`
  (CR-F031-03); both refuse archived records and internal people; `If-Match`; one `Idempotency-Key` per action, decided
  before any kept reply (P7); the change logged before the store call (F-006 change sequence).
- **Steward eligibility**: the named user's access from F-009's membership record and the access settings
  (`accessOfNamedUser`); left → no role → cannot open; one 400 body.
- **Digest and choice doors**: F-006 `view` on `business` with condition `any`; otherwise 403. Everything read as the
  user; hidden fields never requested; commitments never read; the change history never read.
- **No-user work**: the job reads only DNJ-02's inputs; the sync writes only `personStatus` and IPS-03's fields on
  internal people.
- **Web**: shows what the backend returned; buttons from `actions`; no scope word.

Surface list and D14: `ring-fencing-residency.md`.

## Threat model summary

`threat-model.md`: seven elements, twenty-two STRIDE threats, five LINDDUN flows. The main ones: counts or measures
including hidden records (T-01); the stale flag revealing a hidden interaction (T-02); the hub administrator seeing
stewardless records (T-03); the steward check revealing access (T-04); an engager recertifying or assigning (T-05); the
digest leaking values or the history (T-10, T-11); record data in a Teams or mail notice (T-13); the no-user identity
reading business records (T-15); the profile copy of the mapping deciding recipients (T-18); the sync writing beyond
`personStatus` (T-19). Residual risks for the security lead: the no-user read and RS-18 proved in the mock only until a
person checks sandbox (OI-F031-02, OI-F014-04); a split mover (OI-F031-06); `modifiedOn` on Dataverse (OI-F031-05).

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: pages ≤ 3 s (95%) | store-call budgets: summary ≤ 40, list page ≤ 40, record flags ≤ 8, digest ≤ 30 at Local scale; `whereIn` batches | TS-43 |
| NFR-PERF-08: notice ≤ 5 min | 5-minute job | TS-28 |
| NFR-PERF-10 / IA-11 | calls counted per door | TS-43 |
| NFR-INT-09: start < 5 min | the job does not run at start beyond F-012's catch-up | TS-37 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records mock / Dataverse | shell, other pages | F-013's "Something went wrong getting these records. Try again."; saves: nothing half written |
| A setting unreadable | everything that does not need it | UI-07: "Some data quality information is unavailable right now…"; support told once |
| Access log | nothing that needs a logged read | F-013's `log_unavailable` words |
| Directory (CON-01) for the job | the hub | nothing (no user); no notice; one support alert; next run tries again |
| No-user read for the job | the hub | as above |
| Outbox for one user | the others' notices | nothing; retried; alert after the limit |

## Cost, run and support impact

- **Cost model (D13)**: zero new licence and cloud cost; build effort only. Cost owner: product owner.
- **Proposed class**: build — feature development; run — licence reuse and hosting (F-011). Finance confirms.
- **Support and monitoring**: backend logs carry the request id; the job's run result (counts only) in F-012's run
  history; support alerts with no content; settings-unreadable diagnostic lines with key and reason.
- **Rollback**: revert the F-031 merge commits (the eleven CRs with them), then `npm run generate` to rebuild pack 2.30.0
  and its seeds. No data migration, tenant change or cloud resource. The new columns are optional and the new table can
  stay empty. If `sys-001.json` changed, the earlier directory review matches again after the revert.

## If CR-F031-01 is refused (option A chosen)

> **Not built in this build (DEC-F031-01 open), 2026-12-15.** Neither option is built. See the addendum at the end of this plan.

Only these parts change, and the plan returns to G3 with them: the job reads copies forwarded by the backend (a new port
and store, its own ADR, residency and cost lines); CR-F031-01 becomes a change request on F-006 and F-034 for forwarding;
RS-45 and `readNoUserSettings` are dropped; the sync gets no scope mapping, so FR-009's mover rule and Story 3 scenario 8
are reported as **not met** and need the owner's decision; TS-13, TS-27, TS-41 change. Nothing else in this plan
depends on the option.

## Decisions and waivers

| ID | Summary | Owner | Status |
|---|---|---|---|
| ADR-F031-01 | Steward as a field on the record for all four types | architect | Proposed |
| ADR-F031-02 | Digest reads `confirmedOn`, `modifiedOn`, `lastRecertifiedOn`; never the history | architect | Proposed |
| ADR-F031-03 | Worked out per request as the user; `packages/data-quality-rules` | architect, security lead consulted | Proposed |
| ADR-F031-04 | Five-minute notice job, one item per user per digest week, outbox | architect | Proposed |
| ADR-F031-05 | `srih_digestchoice`, owner-only | architect, security lead consulted | Proposed |
| ADR-F031-06 | Internal person status from pick-up events | architect, security lead consulted | Proposed |
| DEC-F031-01 | CR-F031-01: option B (recommended) or A, including the FR-016 sentence and the catalogue words | **owner** (not delegated, FB3-7) | **Open, G3 approval record. 2026-12-15: neither option is built in this build; see the addendum** |
| DEC-F031-02 | Approve CR-F031-02 (F-005 fields and table) | architect (F-005 owner, WVR-001) | Open, G3 |
| DEC-F031-03 | Approve CR-F031-03 (F-006 `recertify` grant) | product owner as F-006 owner; security lead | Open, G3 |
| DEC-F031-04 | Approve CR-F031-04 (F-014 sync status, page section, review date at create) | architect, security lead (A); product owner (B, C) | Open, G3 |
| DEC-F031-05 | Approve CR-F031-05 (F-009 listener) | architect | Open, G3 |
| DEC-F031-06 | Approve CR-F031-06 (`confirmedOn` on every confirm path) | architect | Open, G3 |
| DEC-F031-07 | Approve CR-F031-07 (F-034 settings) | product owner | Open, G3 |
| DEC-F031-08 | Approve CR-F031-08 (navigation, profile card) | product owner | Open, G3 |
| DEC-F031-09 | Approve CR-F031-09 (probe, surfaces, served contracts, triggers) | security lead; architect | Open, G3 |
| DEC-F031-10 | Approve CR-F031-10 and pack 2.32.0 (or the next free minor at merge) | synthetic-data owner | Open, G3 |
| DEC-F031-11 | Approve CR-F031-11 (F-012 outbox and job) | architect | Open, G3 |
| DEC-F031-12 | Message wording of `data-quality-screens-ui.md` not marked **Source** | product owner | **Proposal**, G3 |
| DEC-F031-13 | FR-018's section asks F-006 `UserAccess.roles` for `se_lead` in one place (`digest-sections.ts`); no access decision depends on it | architect | **Proposal**, G3 |
| DEC-F031-14 | Review date and state are shown on the record to every user who may open it (FR-005's owner and steward included) | product owner | **Proposal**, G3 |
| DEC-F031-15 | Month arithmetic: the same day N months on; the month's last day when that day does not exist | product owner | **Proposal**, G3 |
| DEC-F031-16 | Measures: "filled" = not empty; percent whole, half up; total 0 → no percent | product owner | **Proposal**, G3 |
| DEC-F031-17 | List order: review date, then name; candidates by name, at most 200 | product owner | **Proposal**, G3 |
| DEC-F031-18 | The notice-request outbox is in memory (simulated; lost on restart, so a restart may re-request a notice). Hosted use needs a durable idempotency store on `requestKey` (F-012 DEC-F012-02, F-011); until then F-031 is not run hosted. Not satisfied by this plan | architect with F-011; F-012 owner | Open, decided by G3; durable store in place before the first sandbox run |
| DEC-F031-19 | `changeDigestChoice` is last-write-wins (no `If-Match`, no `version`): only the owner writes the row and a channel and day carry no cross-user race (ADR-F031-05) | architect | **Proposal**, G3 |
| OI-F031-02 | Real store security role for the no-user identity (option B; 2026-12-15: not built in this build), with the hosted identities (OI-F014-04) | architect with F-011; security lead | Open, before the first sandbox run |
| OI-F031-03 | D12 decision; REG-003 and REG-004 applicability (stale labels, staff status) | compliance owner | Open, G3 |
| OI-F031-04 | D14 confirmation for the five surfaces and the notice | compliance owner; security lead | Open, G3 |
| OI-F031-05 | Confirm Dataverse sets `modifiedon` on every write to the row and no other (A-16) | architect (F-005 owner) | Open, before G5 |
| OI-F031-06 | A mover split across two pick-ups is not marked Moved: accept, or ask F-009 for a mover record | product owner; security lead | Open, before G5 |
| OI-F031-07 | If `sys-001.json` changes, a person records a new directory review before the start test passes | synthetic-data owner | Open, before G5 |
| OI-F031-08 (spec OI-08) | `graph-permission-register.yaml` `Directory.Read.All`: add the notice job to `used_by`/`reason` (human-owned; no new scope) | security lead (register owner) | Open, before G5 |
| OI-F031-09 (spec Q9) | What clears Moved: option 1 applied (assumed - pending review) | product owner | Open, G3 |
| Spec OI-01 | G02 FS-DQ-01 against F-006 FR-006 | product owner | **Decided at G2** (option C); baseline change note is the owner's |
| Spec OI-02 | F-032 sends the notice; `depends_on` | product owner | **Done** (G2 Q5) |
| Spec OI-05, OI-06, OI-10 | Pilot pack totals; glossary terms; F-021 commitments in the digest | as the spec | Open, as the spec |
| Spec OI-11 | NFR-DAT-09 carriers | product owner | **Decided at G2** (Q1 confirmed) |
| WVR-001 | Single approver | — | In force to 2027-03-31 |
| WVR-PERF-01 | Long performance runs in the end-to-end pass | product owner | As the spec (A-12) |

**Assumptions taken (most restrictive where no source decides)**:
- ASSUMPTION: a confirmed interaction with no `confirmedOn` (made before CR-F031-06) is never "new" in a digest.
- ASSUMPTION: the notice link is the web app's published address from the environment profile plus `/digest`.
- ASSUMPTION: the job's run is anchored to the service start rounded down to the minute (any anchor works with a
  5-minute check).
- ASSUMPTION: a position in a draft state is left out of Leaver handover (BRU-03 reading).
- ASSUMPTION: a setting that cannot be read at create leaves the review date empty rather than refusing the create.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `packages/data-quality-rules` | FR-004, FR-005, FR-007, FR-016, FR-017 | rules inside the backend only: the job needs digest time too (two definitions) |
| Nine doors | FR-001 to FR-021 | F-013 generic doors: cannot join flags, eligibility, measures |
| Issue and position `steward` (CR-F031-02 A) | FR-001 | assignment rows: two homes (R-01) |
| `confirmedOn`, `lastRecertifiedOn` | FR-017, Q8 | the change history: forbidden |
| `recertify` grant (CR-F031-03) | FR-002, FR-006 | role-name test: second rights definition |
| `srih_digestchoice` | FR-021 | setting per user: administrator's class |
| Five-minute job + outbox | FR-016, FR-020, FR-022 | weekly anchors: drift with daylight saving; send directly: F-032's |
| No-user settings read (CR-F031-01 B; 2026-12-15: not built in this build) | FR-016, FR-009 | copies (option A): a second mapping and a new store |
| Sync status events (CR-F031-04 A, CR-F031-05) | FR-009 | user-cleared Moved: rejected (FB3-4) |
| Settings in F-034's catalogue (CR-F031-07) | FR-012, FR-014, FR-021 | a second settings mechanism |
| Generator step and answer key | FR-025 to FR-027 | hand fixtures: forbidden by the brief |
| `test:perf:data-quality`, `test:e2e:shots-data-quality` scripts | NFR-002, P21 | by hand: not repeatable |

## Requirement-to-design map

| ID | Plan section / component | Verification |
|---|---|---|
| FR-001 | `steward` field (ADR-F031-01, CR-F031-02 A); `record-flags.ts`; `RecordDataQualitySection` | TS-05 |
| FR-002 | `assign-steward.ts`, `steward-eligibility.ts`; `assignSteward`, `listStewardCandidates`; history | TS-06, TS-07 |
| FR-003 | `data-quality-lists.ts` `no-steward`; role step refuses the administrator | TS-03, TS-04 |
| FR-004 | `review-dates.ts`; CR-F031-04 C; recertify | TS-08, TS-09 |
| FR-005 | `reviewState`; `reviews-due`; position flag | TS-14 |
| FR-006 | `recertify.ts`; CR-F031-03; `If-Match` | TS-09, TS-10, TS-11 |
| FR-007 | `stale.ts`; `stale.days` | TS-15, TS-21 |
| FR-008 | `lastContactOf` per viewer; roll-up | TS-16 |
| FR-009 | CR-F031-04 A, CR-F031-05; `internal-person-status.md` | TS-12, TS-13 |
| FR-010 | `getDataQualitySummary`, `listDataQualityItems`; `DataQualityPage` | TS-03, TS-19, TS-21 |
| FR-011 | `actions`; F-014 confirm and owner change reused | TS-19 |
| FR-012 | `measures.ts`; completeness settings | TS-18 |
| FR-013 | UI contract; shared components | TS-19, TS-42, TS-47 |
| FR-014 | CR-F031-07 seeded lists | TS-18, TS-34 |
| FR-015 | `leaver-handover.ts` | TS-20 |
| FR-016 | `weekly-digest-notices`; CR-F031-01; `businessRoleHoldersOf` | TS-27, TS-28, TS-29 |
| FR-017 | `digest-sections.ts`, `digest-window.ts`; ADR-F031-02 | TS-23, TS-24 |
| FR-018 | `digest-sections.ts` by role (DEC-F031-13) | TS-26 |
| FR-019 | F-006 read sequence; field lists; no commitments | TS-25 |
| FR-020 | itemRef idempotency; F-012 retry; catch-up | TS-30, TS-31 |
| FR-021 | `digest-choice.ts`; `DigestChoiceCard`; CR-F031-07 default channel | TS-33, TS-35 |
| FR-022 | `NoticeRequest`; `RecipientGuard`; fixed text | TS-32 |
| FR-023 | no AI module; writes only by person, sync, rule | TS-44 |
| FR-024 | CR-F031-09 | TS-36 |
| FR-025 | `data-quality-items.ts` | TS-39 |
| FR-026 | `data-quality-answer-key.ts` | TS-40 |
| FR-027 | pack 2.32.0; seeds; screening | TS-40 |
| FR-028 | UI-11; shared components | TS-42 |
| FR-029 | internal people excluded; `directory_owned`; recertify refusal | TS-10, TS-13, TS-17 |
| NFR-001 | 5-minute job | TS-28 |
| NFR-002 | store-call budgets | TS-43 |
| NFR-003 | accessibility check | TS-42 |
| NFR-004 | offline config | TS-46 |
| NFR-005 | audited columns (CR-F031-02 D) | TS-06, TS-09, TS-12 |
| SC-001 | TS-04, TS-14, TS-15, TS-18, TS-20 | |
| SC-002 | TS-03, TS-04 | |
| SC-003 | TS-09, TS-10, TS-14 | |
| SC-004 | TS-15, TS-16 | |
| SC-005 | TS-12, TS-13, TS-20 | |
| SC-006 | TS-23, TS-24, TS-25 | |
| SC-007 | TS-26 | |
| SC-008 | TS-27, TS-28, TS-30 | |
| SC-009 | TS-32 | |
| SC-010 | TS-39, TS-40 | |
| SC-011 | TS-42 | |
| SC-012 | TS-08, TS-21, TS-34 | |

## Agent context update

The Spec Kit step that updates an agent context file is **skipped**: `AGENTS.md` and `CLAUDE.md` are human-owned.

## Complexity Tracking

No constitution exception. No waiver requested.

## Addendum 2026-12-15 (tasks gate feedback #1): this build uses no service credential and no copy of the mapping

Coordinator ruling under DLG-001, most restrictive interim; the owner may overturn. The earlier text of this plan is not
deleted; where it reads option A or option B for the notice inputs, this addendum wins. For re-approval at the code gate.

- **ADR-F031-07** (`architecture/ADR-F031-07-no-notice-inputs-in-this-build.md`): this build uses **no service
  credential** and keeps **no copy of the group-to-role mapping**, the digest defaults or any user's choice.
- **P6 row**: the **option B use is not approved** (the "no-user settings read", RS-45, `readNoUserSettings`,
  `readDigestChoices`). Option A's forward with a service credential is also not built. The P6 listing carries only uses
  1 (F-014 directory-sync write, `personStatus` on internal people) and 2 (CON-01 read-only directory read, F-009's).
- **DEC-F031-01** was a coordinator interim, not an owner decision, and stays open for the owner.
- **Not met in this build**: FR-016 and SC-008 (no digest notices are sent). **Partial, carried**: FR-009's mover rule,
  Story 3 scenario 8 and SC-005; FR-004's position at create (F-022).
- The "If CR-F031-01 is refused (option A chosen)" section above is a design for the owner to approve, not for this build.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/031-data-quality-stewardship-and/spec.md` | G2-approved | `da35b4f06d32` |
| `governance/approvals/031-data-quality-stewardship-and/G2.yaml` | 2026-12-15 | `5013317dbe41` |
| `.specify/memory/constitution.md` | 1.6.0 (the spec cites 1.4.0, `973481983343`) | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 as on this branch (with F-021's reminder read; the spec cites `1b2e5801a998`) | `14193be7f1d5` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/graph-permission-register.yaml` | as on this branch | `d3ee08d550c9` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `specs/014-stakeholder-register-and-organisation/plan.md` | merged F-014 | `cfc6ea22e2c1` |
| `specs/014-stakeholder-register-and-organisation/data-model.md` | merged F-014 | `653e07ee11c2` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | merged F-014 | `7062f342346d` |
| `specs/014-stakeholder-register-and-organisation/contracts/internal-people-sync.md` | merged F-014 | `07272f36f71c` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | merged F-006 | `3646ce2df8d6` |
| `specs/013-record-screens-framework/contracts/record-door-conventions.md` | merged F-013 | `b6b7ee5a20da` |
| `specs/012-background-service-and-scheduled/plan.md` | merged F-012 | `886534b096d6` |
| `specs/009-joiners-movers-and-leavers/spec.md` | merged F-009 | `78b6708d75b2` |
| `specs/021-commitments-and-obligations/plan.md` | merged F-021 (RS-23 precedent) | `887669e06860` |
| `packages/access-model/role-rights.ts` | merged | `d58a826deef9` |
| `packages/settings-catalogue/definitions/review.ts` | merged F-034 | `a2473c2241a4` |
| `packages/settings-catalogue/definitions/notifications.ts` | merged F-034 | `d46b75b84922` |
| `packages/settings-catalogue/kinds.ts` | merged F-034 | `9d0219e28be3` |
| `packages/canonical-model/schemas/person.schema.json` | merged | `e07f79f7b310` |
| `packages/canonical-model/schemas/organisation.schema.json` | merged | `12bafbb33d8e` |
| `packages/canonical-model/schemas/issue.schema.json` | merged | `080d718bfa28` |
| `packages/canonical-model/schemas/position.schema.json` | merged | `edbd96127f58` |
| `packages/canonical-model/schemas/interaction.schema.json` | merged | `6de1978eec24` |
| `packages/canonical-model/schemas/relationship-assignment.schema.json` | merged | `891c845fa31c` |
| `packages/canonical-model/schemas/common.schema.json` | merged | `6d40fc0d0083` |
| `packages/navigation-catalogue/navigation-catalogue.ts` | merged F-010 | `0823975de788` |
| `packages/commitment-rules/canberra-date.ts` | merged F-021 | `c789ef23391f` |
| `services/background/src/domain/job.ts` | merged F-012 | `b51c7555f197` |
| `services/background/src/jobs/commitment-reminders-check.ts` | merged F-021 | `ecc0962a77f3` |
| `services/bff/src/access/access-settings-reader.ts` | merged F-006 | `462333f6469a` |
| `services/bff/src/register/linked-records.ts` | merged F-014 | `22b418a2b671` |
| `services/bff/src/register/owners.ts` | merged F-014 | `2cb2919faf38` |
| `services/bff/src/directory-access/directory-pickup.ts` | merged F-009 | `52ac79ce481e` |
| `services/bff/src/directory-access/internal-people-sync.ts` | merged F-014 | `b1fae064a43d` |
| `services/bff/src/directory-access/membership-record.ts` | merged F-009 | `fb77378244e6` |
| `services/bff/src/api/interaction-write-doors.ts` | merged F-016 | `bea710815c3a` |
| `services/bff/src/interactions/confirmed-write.ts` | merged F-016/F-018 | `5faa35e549e1` |
| `services/bff/src/admin/usage-marks.ts` | merged F-034 | `a3ba89e45ce6` |
| `mocks/record-store/store.ts` | merged | `4c45d76962fa` |
| `mocks/record-store/SPEC.md` | merged | `38b9d6e3d2ad` |
| `mocks/record-store/capture-owner-rule.ts` | merged F-018 (RS-21) | `d4c725d34e30` |
| `mocks/ring-fence-probe/door-registry.ts` | merged F-043 | `ede47231efc1` |
| `tests/security/ring-fencing-surfaces.ts` | merged F-006 | `2ae7f4da8d21` |
| `scripts/hub-job-triggers.ts` | merged | `53fb3befc9c1` |
| `scripts/start-background-simulated.ts` | merged | `392fe28381fe` |
| `apps/web/src/features/capture/ProfilePage.tsx` | merged F-018 | `62e12072df97` |
| `apps/web/src/shared/shell/feature-pages.ts` | merged F-010 | `a442be2672db` |
| `design/design-system.md` | Version 2 + theme version 3 | `0097c4b8a628` |
| `data/synthetic/config/pack.json` | pack 2.30.0 | `f6556eb2685b` |
| `docs/architecture/architecture.md` | before this change | `6d2031534e9a` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
