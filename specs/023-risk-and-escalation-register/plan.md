# Implementation Plan: Risk and escalation register

**Branch**: `sdd/F-023` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md) (changed at this stage: one count
correction, SCH-01 in `checklists/spec-changes.md`. The G2 record covers the earlier text, `fccc837d652e`; approving G3
re-approves the spec as changed.)

**Input**: Feature specification from `specs/023-risk-and-escalation-register/spec.md`; G2 approval record
(`governance/approvals/023-risk-and-escalation-register/G2.yaml`, 7 Dec 2026) with its two clarifications: FR-030
theme at G5 (G5 waits until F-051 is on the base) and FR-022 ("rating" anywhere that concerns a risk, never beside a
person, organisation or relationship). Both are applied below. **Plan gate feedback** (`review/plan-feedback-1.md`,
repeated with a resume note as `plan-feedback-2.md`; coordinator under DLG-001, 7 Dec 2026) is applied throughout: B1
to B6, the "worth fixing" list, the speed rule (WVR-PERF-01), the approver decisions and the design foundation.

**Plan documents updated**: `spec.md` (SCH-01 only).

## Summary

**Source**: F-023 FR-001 to FR-031, NFR-001 to NFR-003, SC-001 to SC-011; G2 approval 7 Dec 2026.

1. **Risk doors** (ADR-F023-01): one contract, `risk-bff.openapi.yaml`, 19 operations (6 read, 13 write) in the
   backend-for-frontend over F-006's read and change sequences, following F-013's record-door conventions and F-014's
   `If-Match`. Lists, the 5 × 5 matrix counts and the register order are worked out over at most 1,000 risks read as
   the user.
2. **Rating and bands**: the record store works out `rating = likelihood × consequence` (read-only column; mock rule
   RS-20). The band and its colour level come from one setting, `risks.matrix`, decided in one module
   (`rating-bands.ts`); the colour is the band's level, never a threshold (FR-004). The setting fits the existing
   4,000-character value, so **no change request is needed for A-07**.
3. **Escalation** (ADR-F023-02 to ADR-F023-04): `escalatedTo` becomes a level (`elt` | `board`) and `escalatedBy` is
   added; a new history table holds every set and clear with who, when and the note; a new event table holds one row
   per escalation for F-032, naming only contacts who may open the risk. Flag, history row and event are one
   all-or-nothing change set on the risk's version, so two saves at once or a retry give exactly one event. Only the
   owner, or a user holding a new F-006 grant (S&E Lead), escalates or clears.
4. **Relations** (ADR-F023-05): a relation table joins a risk to issues and interactions. Adding and ending a link or
   relation needs F-006 `edit` on the risk alone.
5. **Screens**: register table and matrix, risk page, form, escalate and clear dialogs, escalated list and the Home
   "Open risks" card, all composed from the shared parts of `design/design-system.md` ("Screens" below). F-051 is not
   on the base at plan stage (**Observed**); the coordinator merges it in before the tasks are approved.
6. **Pack, next free version**: 25 matrix risks + 16 named risks, contact lists, links and refusal inputs, with the
   risk answer key, by script (FR-026 to FR-029).

Five change requests on merged features (CR-F023-01 F-005, CR-F023-02 F-006, CR-F023-03 F-014, CR-F023-04 F-010,
CR-F023-05 F-014).

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`; MSAL as F-004; no router or UI package (F-013 ADR-F013-03) |
| Backend | `node:https` server in `services/bff` (F-004); existing `jose` `6.2.19`, `ajv` `8.17.1`, `ajv-formats` `3.0.1`, `yaml` `2.8.0` |
| Primary dependencies | **None new.** Reused: F-005 CON-08 (`readRecord`, `listRecords` with `whereIn`, `createRecord`, `updateRecord`, `archiveRecord`) and `applyChangeSet` (F-014 CR-F014-01), records mock; F-006 `access-reads.ts`, `access-changes.ts`, `access-logging-steps.ts` (`withChangeLogged`, `refuse`), `decideAction`, `ROLE_RIGHTS`, `createIdempotentReplies`, `Problem`; F-014 `accessOfNamedUser`, `mayOpen`, `groupsOfNamedUser`, `HubUserRef`, `ReferenceValueRef`, `IfMatch`, `OwnerPicker`; F-013 conventions, `Cursor`, `PageSize`, blocks, `problem-messages.ts`, `startSystem`, served contracts; F-010 `registerFeaturePage`, navigation catalogue; F-050 primitives and tokens; F-043 `DoorRegistry`; F-048/F-014 generator pattern |
| Dev tooling (existing pins) | Vitest `4.0.15`, `@playwright/test` `1.65.1`, `@axe-core/playwright` `4.14.1`, openapi-typescript `7.13.0`, tsx `4.20.6` |
| Storage | Three new Dataverse tables and two risk columns (CR-F023-01); three setting rows; nothing kept by the backend beyond F-006's idempotent replies and F-013's cursor key |
| Testing | Vitest unit, contract, system, security, integration; Playwright e2e, accessibility, performance |
| Target platform | Developer workstation and CI runner, loopback only, no tenant, no internet. Hosting is F-011 |
| Project type | Web screens + backend doors + connector/mock change + access-model grant + generator extension |
| Performance goals | pages ≤ 3 s, search ≤ 5 s at the 95th percentile (NFR-PERF-02, -03; NFR-001) |
| Constraints | Simulated only; live refused; no secret in code; no direct call; WCAG 2.1 AA; no colour, size or spacing literal |
| Scale and scope | 19 doors; 6 screens + 4 dialog kinds + Home card; Local pack 59 risks (18 existing + 41), 44 seeded users (by role set, `seeded-hub-users.json`) |

No `NEEDS CLARIFICATION` remains: A-03, A-04, A-05 and A-07 are decided in `research.md` (R-04, R-05, R-09, R-03).

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is absent); this feature's security tests `npm test -- tests/security/risk-` |
| Contract check (first task) | `npm test -- tests/contract/risk-bff-contract.test.ts` |
| Regenerate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Door inventory | `npm test -- tests/system/door-inventory.test.ts tests/system/risk-door-inventory.test.ts` |
| Access probe | `npm test -- tests/system/access-probe-risks.test.ts` (risk record doors); `npm run probe` (its seven fixed doors) |
| Browser suites | `npm run test:e2e` |
| Performance | `npm run test:perf:risks` (**new script**: `playwright test --config tests/performance/playwright.risks.config.ts`) |
| Web API types | `npm run generate:api-types` extended with `openapi-typescript specs/023-risk-and-escalation-register/contracts/risk-bff.openapi.yaml -o apps/web/src/features/risks/risk-types.ts` |

## Constitution Check — by principle

Every principle (constitution 1.4.0), its control in `governance/gates/gate-catalogue.yaml` 2.7.0, and the evidence.
"Open" means a named decision closes it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | Every FR, NFR and SC maps to a component and a test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | Small modules named for their job (`rating-bands.ts`, `escalation.ts`, `escalation-recipients.ts`, `escalation-ids.ts`, `risk-owner.ts`, `risk-lists.ts`, `risk-relations.ts`), glossary terms from the spec's Terms, a "How to read this change" note per PR | "Project structure" |
| P3 Simplest solution; one definition | none in catalogue (E06) | Pass (plan) | **Reused**: F-006 rights matrix and `decideAction` (no second rights table; the escalation right is an F-006 grant, CR-F023-02), `Problem` kinds (none added), `IdempotencyKey`, `RequestId`; F-013 conventions RDC-01 to RDC-13, `Cursor`, `PageSize`, messages; F-014 `IfMatch`, `HubUserRef`, `ReferenceValueRef`, `accessOfNamedUser`, `mayOpen`, `OwnerPicker`, the `retired_value` reason, the reference-row pattern (ADR-F014-05) for risk categories, the audit call context for history tests; F-005 `applyChangeSet`, `child-of` scope rule; F-010 `registerFeaturePage`; mock rule ids continue at RS-20 (highest in use RS-19, **Observed** `mocks/record-store/SPEC.md`). **First definitions**: `RiskStatus`, `EscalationLevel`, `ColourLevel`, `RatingBand`, the `risks.*` setting keys and shapes, the refusal reasons of `data-model.md` §5, `SettingIfMatch` (the `new` value for a first setting write), RS-20, RS-21, the three tables. **Changes to others' artifacts by CR only**: CR-F023-01 to CR-F023-05 | "Cross-feature dependencies"; "Simplicity check" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | Web → backend only; backend → CON-08 only; no direct call; Teams and mail not used (F-032) | "Integration decisions"; architecture §15 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `risk-bff.openapi.yaml`, `risk-settings.schema.json`, `escalation-event.md`, `risk-screens-ui.md`, `risk-answer-key.schema.json` and the CR texts written before code. **Not yet machine-parsed**: running the repository's parser is not permitted in the plan stage's session. The approver approves a contract checked by reading. **TS-01 is the first task** and the tasks stage keeps it first | `contracts/*`; TS-01 |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass (plan) | Every read and write as the signed-in user, the escalation event included. **No new service-identity use.** The existing F-014 audit call context is used only in CON-08 contract tests (TS-09, TS-23), as F-014 does. No user-facing count uses the count-only service identity. No secret in browser code | `connector-impact.md` |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only); D14 confirmation **Open** with an interim default (OI-F023-03) | F-006 decision on every door, every repeat decided again before a kept reply; counts over returned rows; hidden = unknown for every id in a request; links read as the user for the role filter; recipients only users who may open the risk; missing matrix → "No band set"; missing contacts → nobody named; missing table class → nothing granted (CR-F023-02 part B) | `ring-fencing-residency.md`; TS-03, TS-04, TS-08, TS-13, TS-18 to TS-22 |
| P8 Privacy and accountable AI | GTE-PRV-01 | Pass (plan); "not profiling" **Open** for the compliance owner (OI-F023-04); AI not applicable in the hub (no AI runs) | D12 drafted; rating never beside a person; no opinion field | `privacy-assessment.md` |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local only) | Loopback; Dataverse per catalogue; hosting F-011 | "Processing location" |
| P10 Test first, synthetic, served when started | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | Failing test first per TS row; pack by script; every door reached through `startSystem` (TS-02); every read door probed (TS-03) | `test-strategy.md` |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | Change sets never half applied; five fault modes per door; input kept; plain messages | "Performance and reliability"; TS-16, TS-31 |
| P12 Performance within budget | GTE-PERF-01 | Pass for what F-023 measures; the 95% measure over many loads is **waived to the end-to-end pass** (WVR-PERF-01, DEC-F023-13), not passed | 3 s and 5 s checked by quick loads in simulated mode; store-call budgets per door; 1,000-risk cap; the every-user 95th-percentile run goes to the end-to-end pass; 200 users and load data to F-036 | `nfr-verification-plan.md`; TS-29 |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | WCAG 2.1 AA; keyboard matrix with table twin; contrast on coloured cells in three themes | TS-26, TS-27 |
| P14 Cost is a design input | GTE-COST-01 | Pass | Zero new licence and cloud cost, with the reason; owner named | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | No new package or service | Technical Context |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | Matrix bands, colour levels, contacts and categories are settings; no band name or threshold in code (P-01: the client supplies the matrix) | R-03, R-12 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §15: context, containers, trust boundaries, flows, six text sequences with failure paths (§15.4) | architecture §15 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | No new backend; CON-08 and the records mock changed together (CR-F023-01); live refused | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | F-023 sends nothing; the event is delivered by F-032 to hub users only | `escalation-event.md` |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | History, events and relations are Dataverse rows; the backend keeps no business record | `data-model.md` |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access),
**GTE-AGT-02** (no human-owned file edited; agent-context update skipped as `AGENTS.md` requires).

**Post-design re-check**: no constitution breach. One waiver applies, WVR-PERF-01 (P12, speed measure). Open and not
marked passed: P5 (first task), P7's D14 confirmation (OI-F023-03), P8's profiling confirmation (OI-F023-04), the DEC
rows still "Open" below.

## Cross-feature dependencies

The brief says "Depends on: F-014". F-014 is merged (on the base of `sdd/F-023`, **Observed**: its code and
`specs/014-…` are on this branch); F-023 also consumes earlier merged features.

| Feature | Consumed | Gap, and how it is handled |
|---|---|---|
| **F-014** (dependency) | `accessOfNamedUser`, `mayOpen` (`register/owners.ts:30`, `:36`), `groupsOfNamedUser` (wired at `server.ts:425`), `HubUserRef`, `ReferenceValueRef`, `IfMatch`, reference-row pattern (ADR-F014-05), `OwnerPicker`, `LinkedRecordsSection`, the audit call context for CON-08 history tests, `applyChangeSet` (CR-F014-01), `registerFeaturePage` (CR-F014-03), the persons and organisations' risks list (`register-facts.ts:54`: title, status, date; no rating) | no "open" filter on the risks list: **CR-F023-03** (FR-018; F-014 FR-003 hands it to F-021 to F-024). Its `category` list would show risk categories: **CR-F023-05** |
| F-005 | CON-08 port and connector, records mock, `risk`, `link`, `category`, `setting` schemas, `child-of` rule | `escalatedTo` is a user lookup; no `escalatedBy`; no history, event or relation tables; rating not enforced: **CR-F023-01** |
| F-006 | `access-reads.ts`, `access-changes.ts`, `decideAction`, `ROLE_RIGHTS`, logging steps, idempotent replies, `Problem`, ring-fencing registry | no grant for escalating; no class for three new tables; `builtBy` lacks F-023: **CR-F023-02** |
| F-008 | restricted-read logging through F-006 | none |
| F-010 | shell, navigation item `risks` (`built: false`) | **CR-F023-04** (one value) |
| F-013 | conventions, `Cursor`, `PageSize`, blocks, messages, `startSystem`, served contracts, door inventory | none; the three new tables are not added to F-013's generic doors (TS-38) |
| F-043 | `DoorRegistry` | risk read door ids added at its documented extension point |
| F-048, F-014, F-050 | generator, cast, `register-items.ts` pattern, screening, writing audit, `DS-RISK-*` cases (10 of the 18 existing risks) | `risk-items.ts`, `risk-answer-key.ts` (next free pack version; F-051 takes 2.11.0 and F-016 2.12.0) |
| F-050 | primitives, tokens (`color.status.good`, `color.status.cooling`, `color.status.risk`), lint | no neutral status token: the "No band set" cell uses `component.card.background` and `component.card.border` (**Observed** `component-tokens.ts`) |
| F-051 (not merged; **Observed** not on the base) | — | the design foundation (`design/design-system.md`) and Home's card framework: the coordinator merges the base, with F-051, into this branch before the tasks are approved (OI-F023-09; G2 note 1) |

**Handed to other features**: F-016 (raise a risk from an interaction, reads `srih_riskrelation`); F-022 (issue page's
linked risks, same table); F-027 (executive dashboard reads `listEscalatedRisks`' data); F-028 (search by meaning);
F-030 (briefing "risks"); F-032 (reads `srih_escalationevent`; re-decides recipients at delivery; no mute; delivery
state by its own CR, OI-F023-05); F-034 (admin screens over `changeRiskMatrix`, `changeEscalationContacts`,
`getEscalationContacts` and the `risk-category` rows, bound by FR-030's theme rule); F-036 (load, 200 users, beyond
1,000 risks); F-049 (scope change moves the three child tables with the risk).

**New shared modules named for later features**: `services/bff/src/risks/rating-bands.ts` (the one place a band and
colour level are worked out; F-027, F-030), `services/bff/src/risks/escalation-recipients.ts`,
`apps/web/src/features/risks/band-colours.ts` (the one colour mapping), the `escalation-event` table and its contract
(F-032), the `risk-relation` table (F-016, F-022).

## Project Structure

### Documentation (this feature)

```text
specs/023-risk-and-escalation-register/
├── spec.md                       # SCH-01 at this stage (checklists/spec-changes.md)
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── risk-bff.openapi.yaml
│   ├── risk-settings.schema.json
│   ├── escalation-event.md
│   ├── risk-screens-ui.md
│   └── risk-answer-key.schema.json
├── architecture/
│   ├── ADR-F023-01 … ADR-F023-05
│   └── CR-F023-01 … CR-F023-05
├── threat-model.md               # D04
├── nfr-verification-plan.md      # D05
├── test-strategy.md              # D07
├── connector-impact.md           # D11
├── privacy-assessment.md         # D12
├── cost-model.md                 # D13
├── ring-fencing-residency.md     # D14
└── checklists/ requirements.md, spec-changes.md, open-items.md
```

### Source code (repository root)

```text
services/bff/src/
├── server.ts                          # risk-read / risk-write routes beside register-read / register-write
├── api/risk-doors.ts                  # 6 read handlers; BUILT_RISK_DOORS
├── api/risk-write-doors.ts            # create, update, owner, close, archive, links, relations
├── api/risk-escalation-doors.ts       # escalate, clear
├── api/risk-settings-doors.ts         # matrix and contacts (hub administrator)
├── api/risk-problems.ts               # refusal reason → F-006 problem kind (data-model §5)
└── risks/
    ├── rating-bands.ts                # band and colour level of a cell; matrix checks (FR-004)
    ├── risk-lists.ts                  # filters, order, cap, cursor offset, cell counts (FR-017, FR-020)
    ├── risk-page.ts                   # RiskRecordView and counts (FR-008)
    ├── risk-owner.ts                  # owner rule over F-014's accessOfNamedUser (FR-007)
    ├── escalation.ts                  # who may escalate/clear, change sets (FR-010, FR-011, FR-013)
    ├── escalation-recipients.ts       # contacts who may open the risk (FR-014)
    ├── escalation-ids.ts              # UUID v5 of (risk, version)
    └── risk-relations.ts              # links and relations (FR-015, FR-016)

connectors/record-store/  mocks/record-store/       # CR-F023-01
packages/canonical-model/schemas/ risk.schema.json, risk-escalation.schema.json, escalation-event.schema.json, risk-relation.schema.json
packages/access-model/ role-rights.ts, decide-action.ts, kind-classes.ts      # CR-F023-02
packages/navigation-catalogue/navigation-catalogue.ts                         # CR-F023-04

apps/web/src/features/risks/
├── risk-client.ts  risk-types.ts  risk-messages.ts  risk-registrations.tsx  band-colours.ts
├── RiskRegisterPage.tsx  RiskTable.tsx  RiskMatrix.tsx  RiskMatrixTable.tsx  EscalatedRisks.tsx
├── RiskRecordPage.tsx  RiskHighlights.tsx  RiskPeople.tsx  RiskRelated.tsx  EscalationHistory.tsx
└── RiskForm.tsx  EscalateDialog.tsx  ClearEscalationDialog.tsx  RiskActionDialogs.tsx
apps/web/src/features/register/LinkedRecordsSection.tsx                       # CR-F023-03
services/bff/src/register/reference-values.ts                                 # CR-F023-05

data/synthetic/
├── risk-items.ts  risk-answer-key.ts
├── config/risk-plan.json             # titles, descriptions, actions, notes, band names (WVR-002, screened)
└── answer-key/risk-answer-key.json

scripts/local-system/served-contracts.ts    # risk contract served
mocks/ring-fence-probe/door-registry.ts     # risk record-door ids
tests/ contract/risk-bff-contract.test.ts  contract/record-store-f023*.test.ts
       system/risk-*.test.ts  system/access-probe-risks.test.ts  security/risk-*.test.ts  unit/risk-*.test.ts  integration/risk-pack.test.ts
       e2e/risk-*.spec.ts  performance/playwright.risks.config.ts, risk-pages.perf.ts
```

**Structure decision**: BE-03 layering: `api/` (HTTP, input limits) → `risks/` (domain, no vendor import) → F-006
access → CON-08. The web feature folder registers its pages through `registerFeaturePage("risks", …)`.

## Integration decisions

| Touchpoint | Target | Connector | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Risk reads (list, matrix, page, escalated, settings) | SYS-006 | CON-08 | BFF + connector, as the user | "hub access rules applied to the result?" yes; "ring-fenced?" yes | Yes (records mock) | UST tenant, a person | `risk-bff.openapi.yaml`; F-005 store contract | §15.4 S1, S2 |
| Risk writes (create, update, owner, close, archive, links, relations) | SYS-006 | CON-08 | BFF + connector, as the user | same | Yes | a person | same | §15.4 S4; links and relations follow S6 |
| Escalate and clear (change sets with history and event) | SYS-006 | CON-08 `applyChangeSet` | BFF + connector, as the user | same | Yes, changed by CR-F023-01 | a person (OI-F023-01, -02) | same; `escalation-event.md` | §15.4 S3 |
| Settings (matrix, contacts) | SYS-006 | CON-08 | BFF + connector, as the hub administrator | "configuration?" yes | Yes | a person | `risk-settings.schema.json` | §15.4 S5 |
| Escalation notification in Teams and mail | SYS-003, SYS-002 | CON-04, CON-02 | **not used by F-023** (F-032, Q1) | — | — | — | — | — |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| Risk screens | radar frontend React + TypeScript | general, general-personal, sensitive (masked per F-006) | browser, loopback; hosted F-011 | Yes (local) |
| Risk doors | radar backend runtime | as above | loopback; hosted F-011 | Yes (local) |
| CON-08, records mock, new tables | SYS-006 | as above | loopback; Dataverse per catalogue | Yes |
| Pack, answer key, CI | F-001 pipeline | synthetic | as approved at F-001 | As approved |

## Access design

- **Reads**: F-006 role step `view`; store read as the user; second check per row; masked fields `null` and named in
  `maskedFields` (`description`, `actions`, `note`); refused = missing (404, one body); every total and cell count over
  returned rows only; access-log entry for a restricted read, fail closed (`log_unavailable`).
- **Clearing note** (B5): F-006 hides fields by their own name, so `risk-page.ts` also masks every
  `riskEscalation.note` whenever `risk.description` is hidden from the user. Sandbox item: the real store's column
  security on the note must mirror the description's (OI-F023-10).
- **Lists**: at most 1,000 risks read as the user, ordered and counted in `risk-lists.ts`. `q` is matched against the
  titles of those risks (B3; `searchRecords` is not used). The `role` filter reads links as the user with
  `where: {role}` and `whereIn artefact` over the visible risk ids, 100 a call (B4). `complete: false` beyond the cap
  or when any link read is cut off, and the screen says so (M-14). Every id in a filter that the user may not open gives
  an empty result (never a different status).
- **Writes to a risk**: F-006 `decideAction` per action (`create` on proposed facts with the proposed owner as
  `responsiblePerson`; `edit`; `delete` = archive) on facts read as the user; change logged before the store call;
  `If-Match`; one `Idempotency-Key` per action, decided again before any kept reply (P7). An archived risk takes no
  further change (`risk_archived`).
- **Links and relations** (B1, B2): all four doors (`addRiskPersonLink`, `endRiskPersonLink`, `addRiskRelation`,
  `endRiskRelation`) are decided by **F-006 `edit` on the risk alone**, read as the user. The store write then runs
  inside the logged change step (`withChangeLogged`), as F-014's change sets do. No new grant; no `create` on the link
  and no `delete` is asked. An end door also requires `link.artefact = {id}`, or `relation.risk = {id}`, on the row
  read as the user; otherwise the one 404.
- **Risk rules on top** (`data-model.md` §5): owner rule with the named user's access (`owner_cannot_own`);
  escalate/clear = owner or F-006 `approve` `risk-escalation`, plus `edit` (`escalation_not_allowed`); closed cannot
  be escalated; escalated cannot be closed or archived; clear needs a note; ids from requests read as the user, hidden =
  unknown (`record_not_found`).
- **Recipients**: each contact's access from F-014's `accessOfNamedUser` (membership record, F-009); named only if
  `mayOpen`; counted otherwise; the reply carries numbers only.
- **Settings**: `changeRiskMatrix`, `changeEscalationContacts`, `getEscalationContacts` decided by F-006 `edit`/`view`
  on the configuration row — hub administrator only for writes and for reading contacts.
- **Web**: shows what the backend returned; buttons from `riskActions`; no scope word; "rating" never beside a person.

Surface list and D14: `ring-fencing-residency.md`.

## Screens and the design foundation

**Source**: plan feedback 1 (the product owner accepted F-051's design foundation, 7 Dec 2026). Detail:
`contracts/risk-screens-ui.md`.

- Every F-023 screen composes the shared parts of `design/design-system.md`: §8 components and §13 rules everywhere,
  the §9 list pattern for the register, and the §12.1 record-page pattern for a risk's page.
- **Not built (OI-F023-12)**: F-023 registers Home's "Open risks" card (§10), fed by `getRiskMatrix?status=open`.
- No screen restyles a shared part, and no local styling is invented.
- A browser review at 1440 × 900 and 390 × 844 comes before G5 (TS-28).
- `design/design-system.md` is not in this checkout. The coordinator merges the base, with F-051, into this branch
  before the tasks are approved; the tasks stage then names the components.
- With no matrix row, the register and form say "The risk matrix is not set up yet. An administrator sets it." and show
  no band (B6).

## Threat model summary

`threat-model.md`: eight elements, twenty-four STRIDE threats, five LINDDUN flows. The main ones are:
- a hidden risk counted in a matrix cell, total or the escalated list (T-01; TS-04, TS-21);
- a contact who may not open the risk named or notified (T-05; TS-13);
- sensitive content in the event bound for a `general` channel (T-06; TS-13, TS-38);
- a non-owner, non-S&E-Lead escalating (T-08; TS-12, TS-37);
- closing or archiving an escalated risk, or editing history or events, to hide an escalation (T-11, T-12; TS-10, TS-17);
- two events from a race or a retry (T-13; TS-14, TS-16);
- a non-administrator changing the matrix or contacts (T-14; TS-06);
- a link or relation of another record ended through a risk the user may edit (T-21; TS-18, TS-19);
- a false history or event row written outside the doors (T-22, advisory; OI-F023-05);
- the clearing note shown where the description is hidden (T-24; TS-22).

Residual risks for the security lead: RS-20 and RS-21 proved on the mock only until sandbox (OI-F023-01, OI-F023-02);
note column security and store roles for links are sandbox items (OI-F023-10, OI-F023-11); delivery-time re-decision
and the event check depend on F-032 (OI-F023-05); a false history row is not prevented by the hub (T-22).

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-PERF-02: pages ≤ 3 s (95%; quick loads here, the 95% measure at the end-to-end pass, WVR-PERF-01) | store calls: `listRisks` ≤ 16 (≤ 36 with `role`), `getRiskMatrix` ≤ 14 (≤ 34 with `role`), `getRisk` ≤ 22 (`nfr-verification-plan.md`); fields limited to what the view needs; `whereIn` batches | TS-29 |
| NFR-PERF-03: search ≤ 5 s (95%) | title match over the risks already read; no extra store call | TS-29 |
| NFR-PERF-10 / IA-11 | calls counted per door | TS-29 |
| NFR-INT-09: start < 5 min | no start-time work added | TS-02 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records mock / Dataverse | shell, other pages | read: F-013's "Something went wrong getting these records. Try again."; save: F-013's save messages, input kept, nothing half saved |
| Store times out after a change set was sent | — | F-013's "The hub could not confirm the change." + "Open the record again…" (`outcome_unknown`) |
| Store throttled | — | F-013's "The hub is busy right now…" with `Retry-After` |
| Access log | nothing that needs a logged read or change | F-013's `log_unavailable` words |
| Matrix setting missing | every page; no band shown | UI-06 M-20 (cells: M-19) |
| Backend | the shell's own pages | F-013's "The hub is not available right now…" |

## Cost, run and support impact

- **Cost model (D13)**: zero new licence, zero cloud cost; build effort only. Cost owner: product owner.
- **Proposed class**: build — feature development; run — licence reuse and hosting (F-011). Finance confirms.
- **Support and monitoring**: backend logs carry the request id; refusals and restricted reads in F-006's access log;
  escalations visible in each risk's history.
- **Rollback**: revert the F-023 merge commits (the five CRs with them), then `npm run generate` to rebuild the pack
  version that preceded F-023's and its seeds. No data migration: the new tables hold only F-023 rows, no stored risk is escalated before F-023, and
  `escalatedTo` returns to its earlier type. No cloud resource or tenant change. If F-032 has merged by then, its event
  reader must be reverted first (it depends on the event table).

## Decisions and waivers

| ID | Summary | Owner | Status |
|---|---|---|---|
| ADR-F023-01 | Risk doors over F-006 | architect | Proposed |
| ADR-F023-02 | `escalatedTo` is a level; `escalatedBy` added (schema change) | architect | Proposed |
| ADR-F023-03 | Escalation history table | architect; compliance owner consulted | Proposed |
| ADR-F023-04 | Escalation as one change set with its event | architect; security lead consulted | Proposed |
| ADR-F023-05 | Risk relation table | architect | Proposed |
| DEC-F023-01 | CR-F023-01 (F-005: risk columns, RS-20, three tables, RS-21, with the mock and contract completions); an additive schema change with an ADR | architect (F-005 owner, WVR-001) | **Approved** (plan feedback 1, DLG-001); architect re-checks at G5 |
| DEC-F023-02 | CR-F023-02 (F-006: `approve` `risk-escalation` for SRIH S&E Lead only; table classes; registry) | product owner as F-006 owner; security lead | **Approved, interim** (plan feedback 1, DLG-001); security lead reviews at G5 |
| DEC-F023-03 | Owner rule as FR-007 is written: a user holding only SRIH Relationship Owner (no risk edit right, **Observed**) is refused as owner; `RSK-OWN-RELOWNER` is owned by a seeded user holding SRIH Relationship Owner with SRIH Engager | product owner | **Open**, G3 (Proposal) |
| DEC-F023-04 | Soft delete (S&E Lead) and archive (Data Steward) are one store action, `state = archived`, shown as "Archived"; no restore (F-005) | product owner | **Open**, G3 (Proposal) |
| DEC-F023-05 | CR-F023-03 (F-014 "Open risks only") and CR-F023-04 (F-010 navigation item built) | product owner | **Approved** (plan feedback 1, DLG-001) |
| DEC-F023-06 | Message wording `risk-screens-ui.md` UI-06 (M-20's words from the feedback) | product owner | **Open**, G3 (Proposal) |
| DEC-F023-07 | Pack: the next free minor version at this feature's rebase (F-051 takes 2.11.0, F-016 2.12.0); every seed re-derived; the 18 existing risks unchanged | synthetic-data owner (product owner role) | **Decided** (plan feedback 1, DLG-001) |
| DEC-F023-08 | Spec count correction SCH-01: 18 existing placeholder risks (36 seed rows, two per risk), 59 in total | product owner | **Accepted** (plan feedback 1); approving G3 re-approves the spec as corrected |
| DEC-F023-09 | FR-001 "the plan confirms which are required": title, category, likelihood, consequence, owner required; description and actions may be empty (as the spec proposes); scope and sensitivity required at create (F-005) | product owner | **Open**, G3 |
| DEC-F023-10 | FR-026 item 3 "the plan confirms" the 16 names: confirmed as written | product owner | **Open**, G3 |
| DEC-F023-11 | No reopen of a closed risk in this build (the spec names none) | product owner | **Open**, G3 (Proposal) |
| DEC-F023-12 | Register order after "escalated first": rating high to low, then title; list cap 1,000 with `complete: false` | product owner | **Open**, G3 (Proposal) |
| DEC-F023-13 | Speed (**WVR-PERF-01**): SC-007 and Story 2 scenario 7 keep their budget. This feature runs quick checks only (a few loads of the register and matrix at the budget, store-call budgets, the planted-delay test); the 95% measure over many loads is done in the end-to-end performance pass | product owner | **Decided** by the owner (standing rule, recorded 7 Dec 2026). The waiver file is not in this checkout |
| DEC-F023-14 | CR-F023-05 (F-014's `category` list leaves out risk categories) | product owner | **Open**, G3 |
| DEC-F023-15 | FR-030, Story 6 scenario 5, UI-01 and TS-28 are met by the design system's type marker (icon tile plus the word Risk), per the owner's acceptance of F-051, 7 Dec 2026. | product owner | Decided (tasks feedback 1) |
| OI-F023-12 | Home "Open risks" card: decide how a configurable matrix shows on F-051's 3 × 3 Home grid (owner, after F-051 merges). F-023 registers no Home card, so FR-031, Story 2 scenario 6, SC-011 and TS-39 are **not met** by this feature. There is no CR-F023-06. | owner | Open, after F-051 merges |
| OI-F023-01 | Dataverse calculated column `srih_rating` recalculated inside a `$batch` change set; if not, the backend writes the rating by a further CR | architect | Open, before G5 (sandbox, a person) |
| OI-F023-02 | Security role giving create and read only on `srih_riskescalation` and `srih_escalationevent` | architect; security lead | Open, before the first sandbox run |
| OI-F023-03 | D14 confirmation that the surfaces and the event hand-off meet FS-ACC-03 and FS-ACC-04 | compliance owner; security lead | **Open**: interim default as F-051's (plan feedback 1), flagged for the compliance owner; not recorded as confirmed. Decided before G7 at the latest (**Proposal**) |
| OI-F023-04 | Privacy: rating is not profiling (REG-004); escalation history as evidence (REG-007) | compliance owner | Open, before G5 |
| OI-F023-05 | F-032's plan carries: read events, re-decide recipients at delivery, check each event against its risk (T-22), no mute, its own delivery state | product owner (F-032) | Open, at F-032 G3 |
| OI-F023-06 | E09 check that agent-written pack content is logged in the writing audit and screened (spec governance flag). At G3 only the plan's provision can be checked (R-14, TS-33); the text does not exist yet | reviewer | Open: provision at G3, text at G5 |
| OI-F023-07 | Proposed glossary terms (risk, risk owner, rating, rating band, colour level, escalation, escalation level, escalation contacts, escalation event) | glossary owner | Open, G7 batch |
| OI-F023-08 | P-01: the client supplies the matrix (bands, colour levels, cells) | product owner | Open, before F-036 |
| OI-F023-09 | The base, with F-051, merged into this branch; G5 waits for it (G2 note 1) | coordinator | Open, **before the tasks are approved** (G4) |
| OI-F023-10 | Sandbox: column security on the escalation note mirrors the one on the risk description | architect; security lead; a person runs sandbox | Open, before G5 |
| OI-F023-11 | Sandbox: store roles let a user who may edit a risk add and end its links and relations, and no wider | architect; security lead; a person runs sandbox | Open, before the first sandbox run |
| WVR-001 | Single approver (existing) | — | In force to 2027-03-31 |
| WVR-PERF-01 | No long speed runs inside a feature; one end-to-end performance pass before F-036 | product owner | In force: WVR-PERF-01 (owner decision 7 Dec 2026, record pending); DEC-F023-13 |

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| Risk contract and doors | FR-001 to FR-025 | F-013 generic doors: read-only, no bands or escalation (R-01) |
| `rating-bands.ts`, `risks.matrix` setting | FR-004 | colour by threshold: forbidden by FR-004; band table: schema change |
| RS-20 (store computes rating) | FR-003 | backend writes the read-only column: a CR anyway and every other writer repeats the rule |
| `escalatedTo` as a level, `escalatedBy` | FR-010; A-03, A-04 | category id in a user lookup: refused by Dataverse |
| Escalation history table | FR-011, FR-021 | change history: class `security`, not shown |
| Escalation event table + change set + id from version | FR-013, FR-014 | security outbox: wrong class; in-memory queue: lost and P20 |
| F-006 grant `risk-escalation` | FR-010, FR-011 | role-name check: second rights definition (P3) |
| Relation table | FR-016; A-05 | `associate`: three port changes |
| `risk-lists.ts` (cap, order, counts) | FR-019, FR-020 | store aggregates: no port operation; service count: P6 |
| Two contact settings | FR-014, FR-023 | a contacts table: more than a setting needs |
| `SettingIfMatch` `new` value | FR-004, FR-023 (first write) | always seed rows: a client environment starts empty |
| `risk-items.ts`, `risk-answer-key.ts` | FR-026 to FR-029 | hand fixtures: forbidden by the brief |
| `test:perf:risks` script | NFR-001 | run by hand: not repeatable |

## Requirement-to-design map

| ID | Plan section / component | Verification |
|---|---|---|
| FR-001 | `createRisk`, `updateRisk`; `RiskCreate`/`RiskChange` limits; F-006 decisions | TS-07 |
| FR-002 | `createRisk` scope and sensitivity; F-006 | TS-07, TS-04 |
| FR-003 | RS-20; no `rating` input | TS-05 |
| FR-004 | `rating-bands.ts`, `risks.matrix`, `changeRiskMatrix`, `band-colours.ts` | TS-06, TS-28 |
| FR-005 | `Idempotency-Key`, `If-Match` | TS-08 |
| FR-006 | `closeRisk`; status filter | TS-10 |
| FR-007 | `risk-owner.ts`; `changeRiskOwner`, `createRisk` | TS-09 |
| FR-008 | `getRisk`, `risk-page.ts`, `RiskRecordPage`, `RiskHighlights` | TS-22, TS-25 |
| FR-009 | `archiveRisk`; DEC-F023-04 | TS-10 |
| FR-010 | `escalateRisk`, `escalation.ts`, CR-F023-02 | TS-12 |
| FR-011 | `clearRiskEscalation`; history table | TS-12 |
| FR-012 | `listEscalatedRisks` | TS-15 |
| FR-013 | event table, change set, `escalation-ids.ts` | TS-13, TS-14, TS-16 |
| FR-014 | `escalation-recipients.ts` | TS-13 |
| FR-015 | `addRiskPersonLink`, `endRiskPersonLink` | TS-18 |
| FR-016 | relation table; `addRiskRelation`, `endRiskRelation` | TS-19 |
| FR-017 | role filter in `risk-lists.ts` | TS-20 |
| FR-018 | CR-F023-03; F-014 pages | TS-24 |
| FR-019 | every read door; registry; probe; canary | TS-03, TS-04, TS-21, TS-22 |
| FR-020 | `listRisks`, `getRiskMatrix`, `RiskMatrix`, `RiskMatrixTable` | TS-11, TS-21, TS-26 |
| FR-021 | F-006 change log; restricted-read log; history values | TS-22, TS-23 |
| FR-022 | UI-03; `risk-messages.ts` | TS-24, TS-25 |
| FR-023 | contact settings and doors; `risk-category` rows | TS-06, TS-13, TS-36 |
| FR-024 | UI-06; F-013 messages | TS-25, TS-30, TS-31 |
| FR-025 | served contracts, inventory, probe, contract and fault tests | TS-01, TS-02, TS-03, TS-31, TS-32 |
| FR-026 | `risk-items.ts`, `risk-plan.json` | TS-33 |
| FR-027 | `risk-answer-key.ts` | TS-34 |
| FR-028 | seeds, pack version, determinism, reconciliation | TS-33 |
| FR-029 | screening, safety, writing audit | TS-33 |
| FR-030 | "Screens and the design foundation"; tokens; screenshots and browser review | TS-28, TS-27 |
| FR-031 | **Not built (OI-F023-12)**: `getRiskMatrix?status=open`; Home card registered (`design-system.md` §10) | TS-21; TS-39 not built |
| NFR-001 | performance config | TS-29 |
| NFR-002 | every screen | TS-26, TS-27, TS-30 |
| NFR-003 | offline config; pack only | TS-33, TS-35 |
| SC-001 | TS-05, TS-06 | |
| SC-002 | TS-04, TS-11, TS-20, TS-21 | |
| SC-003 | TS-10, TS-12, TS-13, TS-14 | |
| SC-004 | TS-15 | |
| SC-005 | TS-07, TS-09, TS-10, TS-23 | |
| SC-006 | TS-18, TS-19, TS-20, TS-24 | |
| SC-007 | TS-29 | |
| SC-008 | TS-33, TS-34 | |
| SC-009 | TS-02, TS-31, TS-32 | |
| SC-010 | TS-28 | |
| SC-011 | TS-21, TS-39 | |

## Agent context update

The Spec Kit step that updates an agent context file is **skipped**: `AGENTS.md` and `CLAUDE.md` are human-owned.

## Complexity Tracking

No constitution exception.

**Waiver applied: WVR-PERF-01** (the product owner's standing rule, recorded 7 Dec 2026). F-023 keeps the budgets of
SC-007 and Story 2 scenario 7 but runs only quick speed checks; the 95% measure over many loads is done in the
end-to-end performance pass (DEC-F023-13). The waiver file is not yet in this checkout.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/023-risk-and-escalation-register/spec.md` | G2-approved text (before SCH-01) | `fccc837d652e` |
| `governance/approvals/023-risk-and-escalation-register/G2.yaml` | 2026-12-07 | `83d30c89dea9` |
| `specs/023-risk-and-escalation-register/review/spec-feedback-1.md` | Feedback 1 | `3b27da9477b1` |
| `specs/023-risk-and-escalation-register/review/spec-feedback-2.md` | Feedback 2 | `c733696eac4c` |
| `specs/023-risk-and-escalation-register/reviews/spec-review.md` | Pass 3 | `7358399d9260` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/014-stakeholder-register-and-organisation/plan.md` | merged F-014 | `cfc6ea22e2c1` |
| `specs/014-stakeholder-register-and-organisation/data-model.md` | merged F-014 | `653e07ee11c2` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | merged F-014 1.1.0 | `7e559bb036a3` |
| `packages/canonical-model/schemas/risk.schema.json` | merged F-005 | `3369156efc30` |
| `packages/canonical-model/schemas/setting.schema.json` | merged F-005 | `ee881480877d` |
| `packages/canonical-model/schemas/link.schema.json` | merged F-005 | `dba4ef3861ef` |
| `packages/canonical-model/table-rules.ts` | merged F-005 | `687b687344ae` |
| `connectors/record-store/port.ts` | merged F-005 + F-014 | `4b6aa100b2dc` |
| `connectors/record-store/mapping.ts` | merged F-005 | `1f33a8059e55` |
| `packages/access-model/role-rights.ts` | merged F-006 | `4a43c67e913b` |
| `packages/access-model/decide-action.ts` | merged F-006 | `1dc6eb51d1fd` |
| `services/bff/src/register/owners.ts` | merged F-014 | `2cb2919faf38` |
| `services/bff/src/register/register-facts.ts` | merged F-014 | `183c4d07d5e9` |
| `data/synthetic/hub-records.ts` | pack 2.10.0 | `8e4ee94962b2` |
| `data/synthetic/seeds/sys-006.json` | pack 2.10.0 (18 distinct risks, 36 rows, none escalated, **Observed**) | `e2915cf1ab93` |
| `data/synthetic/config/pack.json` | 2.10.0 | `508a8c222e9e` |
| `packages/navigation-catalogue/navigation-catalogue.ts` | merged F-010 | `640dce7916d8` |
| `packages/design-tokens/tokens.ts` | merged F-050 | `a601766fd4d1` |
| `docs/architecture/architecture.md` | before this change | `771d4b5c764b` |
| `prompts/plan-context.md` | Unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `.specify/presets/governed-sdd/templates/plan-template-governance.md` | governed-sdd 2.7.0 | `623b16a9509b` |
| `specs/023-risk-and-escalation-register/review/plan-feedback-1.md` | Plan feedback 1 | `eef665c02765` |
| `specs/023-risk-and-escalation-register/review/plan-feedback-2.md` | Plan feedback 2 (1 plus a resume note) | `f01c5c37a073` |
| `specs/023-risk-and-escalation-register/reviews/plan-review.md` | Pass 1 | `ab6eae81ce70` |
| `governance/decisions/agent-delegation.yaml` | DLG-001 | `052be2fbc829` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `services/bff/src/access/access-changes.ts` | merged F-006 | `f156c31922e5` |
| `services/bff/src/register/reference-values.ts` | merged F-014 | `11110a4c941e` |
| `services/bff/src/register/register-reads.ts` | merged F-014 | `c1c0580c135f` |
| `mocks/record-store/search.ts` | merged F-005 + F-014 | `995ffbcd766d` |
| `tests/contract/record-door-conventions.test.ts` | merged F-013 + F-014 | `d5cc14f5fb28` |
| `apps/web/src/features/register/register-form-parts.tsx` | merged F-014 | `730abbefebb0` |
