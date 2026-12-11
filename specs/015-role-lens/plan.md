# Implementation Plan: Role lens

**Branch**: `sdd/F-015` | **Date**: 2026-12-08 | **Spec**: [spec.md](./spec.md) (unchanged at this stage; G2-approved
text, SHA-256 `f6ce17843085`)

**Input**: `specs/015-role-lens/spec.md`; G2 approval record (`governance/approvals/015-role-lens/G2.yaml`, 8 Dec 2026,
coordinator agent under DLG-001). **Base for this plan**: `chore/sdd-factory-setup` at `b97e7df`, which holds the merged
F-016 and F-051 (research R-01), merged into this branch as `9c46ed07` (DEC-F015-01, done). Constitution **1.5.0**
(research R-02).

**G2 notes, where each is met**:
1. "Add an entry to FR-018 item 7 for an outcome whose person a named seeded user may not open even though that user
   may open the interaction; record that user's expected result in FR-019" → seed case `RL-CAPTURE-OUTCOME-HIDDEN`
   (data-model §5): a Network general interaction, a Network person at `sensitive`, owner `network-cleared`, reader
   `network-general`; answer-key entry per `contracts/role-lens-answer-key.schema.json`;
   tested by TS-16. The spec text is not edited at this stage; the case is carried in the plan.
2. OI-F015-01 (F-016 in `features.yml` `depends_on`) and OI-F015-02 to OI-F015-07: answered in "Decisions and waivers".

## Summary

**Source**: F-015 FR-001 to FR-022, NFR-001 to NFR-003, SC-001 to SC-009; Q1 to Q5 and reviews 2 and 3 (decided by the
coordinator under DLG-001).

1. **One lens rule in the backend** (ADR-F015-01): `services/bff/src/role-lens/` works out "a record has role X" over
   links read as the signed-in user, before any cut, page or count. The timeline reuses F-016's role post-filter.
2. **Lens on every list of the six types on the base** (R-04): person and organisation pages (Summary lists, count
   tiles, Interactions timeline), the removed-interactions list and F-013's three proving pages: LS-01 to LS-08. One new
   read door `listLinkedRecords`, lens inputs on `getTimeline`, `listRemovedInteractions`, `listRecords` and
   `searchRecords`. A timeline entry kind that does not declare lens support adds nothing while a role is chosen.
3. **One shared web component** `RoleLens` (two `FilterPills` groups, "All contexts"), its choice kept as a browser
   session mark cleared at sign-out (ADR-F015-02); roles offered by `getRoleLensChoices`.
4. **Suggested roles in F-016's form** (ADR-F015-05): `listRoleSuggestions` gives the shown pending suggestions;
   F-016's save takes `suggestion` and `rejectedSuggestions`, derives the role source and records each outcome in the
   same change set.
5. **Confirm closes F-016's open item** (ADR-F015-03): the store's hidden-links question gives a second yes or no, so a
   hidden link with no role is refused with the missing-role sentence (OI-F015-04).
6. **Suggestions bound for every reader** (ADR-F015-04): a `suggestedPerson` column and store rule RS-31 (OI-F015-07).
7. **Coverage check** (ADR-F015-06): `x-srih-role-lens` marker on every served read door plus a rendered-route check.
8. **Pack 2.25.0** (planned as 2.13.0; the base took the numbers between): a role-lens seed step and answer key; 7 new interactions, everything else reused (R-14).

Five change requests on merged features (CR-F015-01 to CR-F015-05), all additive; CR-F015-03 part A is a schema change
(new column, new rule) and needs the security lead.

## Technical Context

| Item | Value |
|---|---|
| Language and version | TypeScript `5.9.3`, strict |
| Runtime | Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`) |
| Web | React `19.3.1`, React DOM `19.3.1`, Vite `7.3.8`; MSAL `@azure/msal-browser 5.30.0`; no router or UI package |
| Backend | `node:https` server in `services/bff` (F-004); existing `jose 6.2.19`, `ajv 8.17.1`, `ajv-formats 3.0.1`, `yaml 2.8.0` |
| Primary dependencies | **None new.** Reused: F-005 CON-08 and records mock; F-006 access reads and changes, `decideAction`, `Problem`, access log; F-013 record-door conventions, `PageSize`, `Cursor`, `ListFilterBar`, `RecordList`, `startSystem`, served contracts, route inventory; F-014 `LinkedLists`, `linked-records.ts`, roll-up, reference doors (`side`); F-016 timeline post-filter, `once()`, change sets, confirm rules, `PeopleGrid`, `InteractionForm`; F-019 field modes and `readAiSwitch`; F-043 `DoorRegistry`; F-050/F-051 `browser-marks.ts`, `FilterPills`, `EmptyState`, `Icon`, tokens |
| Dev tooling (existing pins) | Vitest `4.0.15`, Playwright `1.65.1`, `@axe-core/playwright 4.14.1`, openapi-typescript `7.13.0`, tsx `4.20.6` |
| Storage | None new except one column on `srih_aisuggestion` (CR-F015-03 A). Lens choice in browser session storage |
| Testing | Vitest unit, contract, system, security; Playwright e2e, accessibility, pictures |
| Target platform | developer workstation and CI runner, loopback only, no tenant, no internet; hosting is F-011 |
| Project type | shared web component + backend doors + changes to merged doors, store rule and mock + generator extension |
| Performance goals | a page with a role chosen or cleared ≤ 3 s at the 95th percentile (NFR-001), measured before F-036 (WVR-PERF-01); store-call budgets per door checked now |
| Constraints | simulated only; live refused; no service identity; no direct call; WCAG 2.1 AA; no new package |
| Scale and scope | 3 new read doors; 6 changed doors (`getTimeline`, `listRemovedInteractions`, `listRecords`, `searchRecords`, `updateInteraction`, `confirmInteraction`) and the scope-change action; 1 shared component set; 8 surfaces; Local pack (150 pack interactions + feature seed rows; 7 new) |

No `NEEDS CLARIFICATION` remains: research R-01 to R-18 resolve every unknown.

### Commands (exact)

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Build | `npm run build` |
| Test (all Vitest suites) | `npm test` (full-suite evidence on this Mac: `npx vitest run --maxWorkers=3`) |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts`; `gitleaks detect --source . --config .gitleaks.toml --no-banner` is run by a person (`not run` otherwise, with the reason); this feature's security tests `npm test -- tests/security` |
| Contract check (first task) | `npm test -- tests/contract/role-lens-bff-contract.test.ts` |
| Regenerate, validate, reconcile pack | `npm run generate`, `npm run validate`, `npm run reconcile` |
| Start everything | `npm run start:local` |
| Access probe | `npm run probe` |
| Browser suites | `npm run test:e2e` |
| Pictures (**new script**) | `npm run test:e2e:shots-role-lens` = `playwright test --config tests/e2e/playwright.config.ts role-lens-screenshots.spec.ts` |
| Web API types | `npm run generate:api-types` extended with `specs/015-role-lens/contracts/role-lens-bff.openapi.yaml -o apps/web/src/shared/role-lens/role-lens-types.ts` |

## Constitution Check — by principle

Every principle of constitution 1.5.0, its control in `governance/gates/gate-catalogue.yaml` 2.7.0 (SHA-256 `06b04dc70974`)
and where the evidence is. "Open" means a named decision closes it; it is not marked as passed.

| Principle | Control | Status | How the plan meets it | Evidence |
|---|---|---|---|---|
| P1 Traceable requirements | GTE-SPEC-01, GTE-SPEC-02 | Pass (plan) | every FR, NFR and SC maps to a component and a test | "Requirement-to-design map"; `test-strategy.md` |
| P2 Readable by the human pair | GTE-READ-01 | Pass (plan) | small modules named for their job (`lens-input.ts`, `lens-match.ts`, `lens-choices.ts`, `role-suggestions.ts`, `suggestion-outcomes.ts`); glossary terms; "How to read this change" per PR | "Project structure" |
| P3 Simplest solution; one definition | none in catalogue (review E06) | Pass (plan) | **Reused**: F-016's role post-filter, F-014's `LinkedLists` and roll-up, F-013 conventions and list blocks, F-019 field modes, `browser-marks.ts`, `FilterPills`. **First definitions** (shared, named): `services/bff/src/role-lens/`, `apps/web/src/shared/role-lens/`, `AiSuggestedMark`, `RoleLensChoice`, `x-srih-role-lens` (RDC-14). Others' artefacts changed by CR only (CR-F015-01 to -05) | "Cross-feature dependencies"; "Simplicity check" |
| P4 Deliberate system boundaries | GTE-ARCH-01, GTE-INT-05 | Pass | web → backend only; backend → CON-08 as the user; no direct call | "Integration decisions"; architecture §28 |
| P5 Contracts before implementation | GTE-ARCH-03 | **Open** (first task) | `role-lens-bff.openapi.yaml`, `role-lens-ui.md`, `role-lens-answer-key.schema.json` and the CR deltas are written before code. The answer-key schema passed `jq empty`; the OpenAPI file parses and its cross-file `$ref`s resolve (**Observed**, a temporary Vitest check). Spectral with `.spectral.yaml` has **not** run (the command needed a permission this run did not have): a person or CI runs it. **TS-01 is the first task** | `contracts/*`; TS-01; G3 pack |
| P6 Identity and security by default | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05 | Pass (plan) | every read and write as the signed-in user; no service identity; role source and outcome derived by the backend, never from the body; no secret in browser code; no Graph scope | `threat-model.md` T-09, T-13 |
| P7 One access rule on every surface | GTE-RF-01 | Pass (early warning only); real-store parts **Open** (DEC-F015-02, DEC-F015-03) | links read as the user; counts after the filter; RS-31 binds every reader of a suggestion; every lens surface in the ring-fencing pack, probe and canary sweep | `ring-fencing-residency.md`; TS-08, TS-16, TS-18 |
| P8 Privacy and accountable AI | GTE-PRV-01 | Pass (plan); REG-003/REG-004 **Open** (DEC-F015-05) | D12 drafted; no AI runs; no auto mode; "AI suggested" mark; outcome, who and when recorded | `privacy-assessment.md` |
| P9 Data stays in Australia | GTE-RES-01 | Pass (local only) | loopback; no new region or service | "Processing location" |
| P10 Test first, synthetic, served when started | GTE-DATA-01, GTE-TEST-01, GTE-SPEC-02, GTE-ARCH-03 | Pass (plan) | failing test first per TS id; pack by script, key before items; every new or changed door reached through `startSystem`; read doors probed | `test-strategy.md`; TS-22, TS-23, TS-18 |
| P11 Resilience and clear failure | none in catalogue (E04/G6) | Pass (plan) | one change set for links and outcomes; nothing partial shown; lens kept on failure; plain messages W-10, W-18 | "Performance and reliability"; TS-17, TS-26 |
| P12 Performance within budget | GTE-PERF-01 | Pass for budgets; timing **Open** under WVR-PERF-01 | store-call budgets per door; 3 s measured before F-036 | `nfr-verification-plan.md`; TS-24 |
| P13 Accessibility | GTE-A11Y-01 | Pass (plan) | radiogroups, keyboard, `aria-checked`, live summary, mark with text, axe on every state | `contracts/role-lens-ui.md` §7; TS-20 |
| P14 Cost is a design input | GTE-COST-01 | Pass | zero new cash cost with the reason per line; cost owner named as an assumption (DEC-F015-06) | `cost-model.md` |
| P15 Approved technology only | GTE-ARCH-04 | Pass | no new package or service (`technology-radar.yaml` 2.7.0, SHA-256 `9f509be5d13a`) | Technical Context |
| P16 Client-neutral core | GTE-ARCH-02 | Pass | roles are configuration rows; client roles are labelled placeholders (A-04); words in one file | ADR-F015-01; data-model §5 |
| P17 Architecture artefacts current | none in catalogue (E02/G3) | Pass | `docs/architecture/architecture.md` §28: context, containers, trust boundaries, flows, six sequences with failure paths | architecture §28 |
| P18 Connector and mock for every backend | GTE-INT-01, GTE-INT-02, GTE-INT-03, GTE-INT-06 | Pass | no new backend; CON-08 and the records mock changed together (CR-F015-03); live refused | `connector-impact.md` |
| P19 Nothing leaves on its own | GTE-INT-04 | Pass | nothing is sent outside the hub | — |
| P20 Records in approved homes | GTE-ARCH-02 | Pass | records only in Dataverse; the lens choice is not a record (browser session only) | `data-model.md` §3 |
| P21 A screen is built when it is seen | none in catalogue (review E06/G5) | Pass (plan) | screens, viewports (1440×900, 390×844), themes (light; dark and contrast for the main states) and named states listed; pictures from the started system compared with design §12.1 | `contracts/role-lens-ui.md` §6; TS-21 |

Additional controls: **GTE-SEC-03** (`threat-model.md`), **GTE-AGT-01** (approved tools only; no web access used),
**GTE-AGT-02** (no human-owned file edited; the Spec Kit agent-context update is skipped, as `AGENTS.md` requires).

**Post-design re-check**: no breach, no waiver needed. Open and not marked passed: P5 (Spectral run), P7 real-store
parts (DEC-F015-02, DEC-F015-03), P8 REG applicability (DEC-F015-05), P12 timing (WVR-PERF-01).

## Cross-feature dependencies

The brief says "Depends on: F-014". The spec adds F-016 as a hard dependency (now merged on the base) and lists F-005,
F-006, F-010, F-013, F-019, F-048 and F-051. F-015 consumes merged features only.

| Feature | Consumed | Gap, and how it is handled |
|---|---|---|
| F-014 | person and organisation pages; `LinkedLists`, `linked-records.ts` (`linkedListsOf`, 100 cut, `rollUpPeople` 300); Roles seen; reference doors (`role` list with `side`) | no lens on linked lists: new door `listLinkedRecords` (F-015's contract) and a keep-predicate in `linkedListsOf`; markers on F-014's read doors: **CR-F015-02 B, C** |
| F-016 | timeline and its role post-filter; `getTimeline`, `listRemovedInteractions`, `updateInteraction`, `confirmInteraction`; `confirm-rules.ts` and its sentences; `peopleWithoutRole`; `PeopleGrid`, `InteractionForm`; `srih_HasHiddenLinks` (ADR-F016-09) | no lens input (nor in the entry-kind contract), no suggestion input, hidden role-less link answered with the wrong sentence: **CR-F015-01**, **CR-F015-03 B** |
| F-013 | record-door conventions; `listRecords`; `ListFilterBar` slot; `RecordList`; proving pages; `startSystem`; served contracts; route inventory | no lens on list or search, no marker convention: **CR-F015-02 A** (RDC-14) |
| F-005 | CON-08, records mock, canonical schemas, change sets, `srih_aisuggestion` | no person column on a suggestion; access only from the target: **CR-F015-03 A, C** |
| F-006 | access reads and changes, the scope-change action, access log, ring-fencing pack, canary sweep | the action does not keep RS-31: **CR-F015-03 A**; new surfaces: **CR-F015-04 B, C** |
| F-004, F-008, F-009, F-012, F-028 | their served read doors | no `x-srih-role-lens` marker: **CR-F015-02 C** (marker lines only) |
| F-043 | `DoorRegistry` | new door ids: **CR-F015-04 A** |
| F-019 | AI field modes (`capture-item.people`, `capture-item.roles`), `readAiSwitch` | field-mode reader not exported: **CR-F015-05** |
| F-050, F-051 | `browser-marks.ts`, `FilterPills`, `EmptyState`, `Icon`, tokens, design system §12.1 | new session key; design system rows: **CR-F015-04 E, F** |
| F-010 | shell, sign-out path | none (sign-out already clears session marks) |
| F-048, F-016 pack | generator, cast, reconcile, writing audit, F-016's draft cases | role-lens cases: `role-lens-items.ts`, pack 2.25.0 |

**Needed from a dependency that it does not provide yet**: none beyond the five CRs above.

**Handed to later features**: F-018 (role choice in capture review uses `AiSuggestedMark`), F-020 (writes
`suggestedPerson`; OI-F015-06), F-021 to F-024 and F-026 (their list doors carry `x-srih-role-lens: required` and their
pages show `RoleLens`; the coverage check fails otherwise), F-023 (its own role filter combines with the lens, FR-022),
F-027 and F-028 (read suggestions under RS-31), F-030 (briefing role filter may reuse `RoleLensChoice`), the first
feature filling a six-type Home card (OI-F015-02).

**New shared modules named for later features**: `services/bff/src/role-lens/` (`lens-input.ts`, `lens-match.ts`,
`lens-choices.ts`, `role-suggestions.ts`, `suggestion-outcomes.ts`), `apps/web/src/shared/role-lens/` (`RoleLens`,
`RoleLensProvider`, `useRoleLens`, `RoleLensSummary`, `RoleLensEmpty`, `role-lens-words.ts`),
`apps/web/src/shared/components/AiSuggestedMark.tsx`, schema `RoleLensChoice`, convention RDC-14.

## Project Structure

### Documentation (this feature)

```text
specs/015-role-lens/
├── spec.md                       # unchanged at this stage
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── role-lens-bff.openapi.yaml
│   ├── role-lens-ui.md
│   └── role-lens-answer-key.schema.json
├── architecture/
│   ├── ADR-F015-01 … ADR-F015-06
│   └── CR-F015-01 … CR-F015-05
├── threat-model.md               # D04
├── nfr-verification-plan.md      # D05
├── test-strategy.md              # D07
├── connector-impact.md           # D11
├── privacy-assessment.md         # D12
├── cost-model.md                 # D13
└── ring-fencing-residency.md     # D14
```

### Source code (repository root)

```text
services/bff/src/
├── role-lens/
│   ├── lens-input.ts            # parse and check internalRole / externalRole / lens (side, not_on_list)
│   ├── lens-match.ts            # I-LENS-1 over links read as the user; matching sets for paged lists
│   ├── lens-choices.ts          # roles per side; retired roles held by a visible link
│   ├── role-suggestions.ts      # shown pending suggestions (S1–S4), AI settings read
│   └── suggestion-outcomes.ts   # role source and outcome writes for a save (I-SUG-3, I-SUG-4)
├── api/role-lens-doors.ts       # getRoleLensChoices, listLinkedRecords, listRoleSuggestions
├── api/interaction-write-doors.ts, api/interaction-doors.ts       # CR-F015-01 C, D, F; A
├── api/interaction-removed-door.ts, api/record-doors.ts           # CR-F015-01 B; CR-F015-02 A
├── timeline/entry-kinds.ts, timeline-merge.ts   # CR-F015-01 A (supportsLens; cursor bound to the lens)
├── interactions/interaction-entry-kind.ts, interaction-write-input.ts   # CR-F015-01
├── register/linked-records.ts   # keep-predicate before the cut (CR-F015-02 B)
├── access/record-facts.ts, api/scope-change-route.ts   # CR-F015-03 A
├── assistant/ai-controls-routes.ts   # CR-F015-05 export
└── server.ts                    # mount the three new doors

connectors/record-store/  mocks/record-store/          # CR-F015-03 (suggestedPerson, RS-31, scope change, hasHiddenLinks)
packages/canonical-model/schemas/ai-suggestion.schema.json, table-rules.ts   # CR-F015-03 A

apps/web/src/
├── shared/role-lens/  RoleLens.tsx  role-lens-session.tsx  RoleLensSummary.tsx  RoleLensEmpty.tsx  role-lens-words.ts  role-lens-client.ts  role-lens-types.ts
├── shared/components/AiSuggestedMark.tsx
├── shared/shell/browser-marks.ts                       # CR-F015-04 E
├── shared/records/ListFilterBar.tsx, RecordList.tsx, records-client.ts   # CR-F015-02 A
├── shared/timeline/timeline-client.ts, Timeline.tsx    # CR-F015-01 A
├── features/register/PersonRecordPage.tsx, OrganisationRecordPage.tsx, LinkedRecordsSection.tsx   # CR-F015-02 B
├── features/interactions/InteractionForm.tsx, PeopleGrid.tsx, interaction-client.ts, RemovedInteractionsPage.tsx   # CR-F015-01
└── features/framework-proving/ProvingListPage.tsx, ProvingTimelinePage.tsx   # CR-F015-02 A

data/synthetic/
├── role-lens-items.ts  role-lens-answer-key.ts  role-lens-volume.ts
├── config/role-lens-plan.json            # cases; placeholder client role name and draft texts under WVR-002
└── answer-key/role-lens-answer-key.json

design/design-system.md                   # CR-F015-04 F
scripts/local-system/served-contracts.ts  # CR-F015-04 D
mocks/ring-fence-probe/door-registry.ts   # CR-F015-04 A
tests/ contract/  system/role-lens-*.test.ts  security/rs21-*.test.ts  unit/role-lens-*.test.ts
      e2e/role-lens-*.spec.ts
```

**Structure decision**: BE-03 layering: `api/` (HTTP) → `role-lens/`, `interactions/`, `register/` (domain, no vendor
import) → F-006 access → CON-08. The web lens lives in `shared/` because every list page uses it.

## Architecture views

`docs/architecture/architecture.md` §28 (planned as §16, then §24; the base holds §24 to §26 and F-033 and F-035 take §27): context and container deltas, trust boundaries, data
flows and six text sequences, each with its failure path (S1 choose a role on a person page, S2 a paged list with the
lens, S3 open a draft with suggestions, S4 save decisions, S5 confirm with a hidden role-less link, S6 a scope change
that re-sets suggestions). §28 follows the base's sections. S4 now saves the links as the user and then the outcomes as the
log writer (ADR-F015-05, changed 11 Dec 2026).

## Integration decisions

| Touchpoint | Target | Connector | Pattern | Matrix row (IA-01) | Mock exists? | Sandbox | Contract file | Sequence |
|---|---|---|---|---|---|---|---|---|
| Lens reads (links, roles, records), roles offered | SYS-006 | CON-08 | BFF + connector, as the user | "hub access rules applied?" yes; "joins or reshapes?" yes; "ring-fenced?" yes | Yes (records mock) | UST tenant, a person | `role-lens-bff.openapi.yaml`; CR-F015-01, -02 | §16.4 S1, S2 |
| Role suggestions read | SYS-006 | CON-08 | BFF + connector, as the user | same; "AI output about a person?" yes | Yes, changed (RS-31) | a person, after DEC-F015-03 | `role-lens-bff.openapi.yaml`; CR-F015-03 A | §16.4 S3 |
| Scope or sensitivity change | SYS-006 | CON-08 (`changeScopeAndSensitivity`) | BFF + connector, as the user | same | Yes, changed | a person, after DEC-F015-03 | CR-F015-03 A | §16.4 S6 |
| Save with suggestion decisions | SYS-006 | CON-08 (`applyChangeSet`) | BFF + connector, as the user | same | Yes | a person | CR-F015-01 C; CR-F015-03 C | §16.4 S4 |
| Confirm with hidden-links question | SYS-006 | CON-08 (`hasHiddenLinks`) | BFF + connector, as the user | same | Yes, changed | a person, after DEC-F015-02 | CR-F015-03 B | §16.4 S5 |
| AI settings read | SYS-006 | CON-08 (F-019) | as F-019 | as F-019 | Yes | a person | CR-F015-05 | §16.4 S3 |

### Direct calls (NFR-INT-06)

None. The web app calls only the backend-for-frontend.

## Processing location

| Component | Catalogue or radar entry | Data classes | Region | In Australia? |
|---|---|---|---|---|
| `RoleLens`, form rows, session mark | radar frontend React + TypeScript | general (role ids), general-personal (suggested names) | browser; hosted per F-011 | Yes (local) |
| Lens and suggestion doors | radar backend runtime | general, general-personal | loopback; hosted per F-011 | Yes (local) |
| CON-08, records mock | SYS-006 | general, general-personal | loopback; Dataverse per catalogue | Yes |
| Pack, answer key, CI | F-001 pipeline | synthetic | as approved at F-001 | As approved |

## Access design

- **Lens reads**: F-006 role step `view` on each door; every store read as the user; I-LENS-1 over visible links; counts
  after the filter; "All contexts" equals the unfiltered door (FR-009); a record read by id ignores the lens.
- **Roles offered**: active roles from the reference list; a retired role only if a visible link holds it, or the
  caller has already chosen it.
- **Suggestions**: draft owner only (F-016's draft rule, RS-20); suggested person read as the user (S2); RS-31 in the
  store, on create and after every scope or sensitivity change; AI settings read as the user (S4). Not shown → not
  named, counted or blocking. At most 19 are shown at a time, fewer on a draft that already has links (research R-12).
- **Writes**: F-016's sequence unchanged (decide, log, one change set as the user, `If-Match`, `Idempotency-Key`); role
  source and outcomes derived in the backend; foreign, mismatched or doubled suggestion ids refused
  with one body.
- **Confirm**: order C1 to C4; one fixed sentence per rule; one yes-or-no store question, logged.
- **Web**: shows only what the backend returned; no scope word; lens choice never in the address.

Surface list and assessment: `ring-fencing-residency.md`.

## Threat model summary

Top threats (full list `threat-model.md`): T-02 a hidden link revealed by the difference between filtered and
unfiltered lists (links read as the user; TS-08); T-07 a suggestion naming a person the owner may not open (S2 + RS-31;
TS-16); T-17 a scope change leaving a suggestion too widely readable (TS-27); T-09 a body claiming "AI confirmed" (derived role source; TS-10); T-10 link saved without its outcome (one
change set; TS-10); T-12 refusal revealing hidden people (fixed sentence, yes or no only; TS-11); T-14 mock passes, real
store leaks (security lead review, sandbox by a person; evidence labelled early warning).

## Performance and reliability

| Budget or target ID | How it is met | How it is tested |
|---|---|---|
| NFR-001 (3 s, 95%) | bounded reads; lens off the first load | budgets TS-24 now; timing before F-036 (WVR-PERF-01) |
| Store-call budgets per door | `nfr-verification-plan.md` table | TS-24 |
| 5,000 links per role ceiling | `complete` / `lensComplete` false and W-15 beyond it | TS-06 |

| Dependency down | What still works | What the user is told |
|---|---|---|
| Records store down, slow, throttled | nothing partial; lens choice kept | W-10, "Try again" |
| AI settings unreadable, or suggestions not loaded | reading the draft; the edit form keeps what was typed, with no Save until "Try again" succeeds; save and confirm answer 503 | W-18; F-016's busy message |
| Hidden-links question unavailable outside simulated mode | all but confirming a draft | F-016's unavailable message |

## Cost, run and support impact

- **Cost model (D13)**: build and run cost classes zero new cash cost; three-year total 0; no new licence type
  (`cost-model.md`). Cost owner: DEC-F015-06.
- **Proposed build-or-run class**: engineering effort as build (finance confirms); no run line.
- **Support and monitoring**: existing backend logs and access log; each hidden-links question and each suggestion
  outcome is in the access log; no new alert.
- **Rollback**: revert the F-015 merge. The web lens, the three doors and the lens parameters disappear; F-016's
  contract returns to 1.0.0 (the CR fields are additive, so no stored data depends on them). The `suggestedPerson`
  column stays in the store (additive, unused); RS-31 and the scope-change change in the mock go with the revert (a real
  store that has the rule keeps it: it only narrows who reads a suggestion). Rebuild pack 2.12.0 with
  `npm run generate`. Links already created with `ai-confirmed` stay valid (F-005 enum). No data migration.

## Decisions and waivers

| ID | Summary | Owner | By | Status |
|---|---|---|---|---|
| ADR-F015-01 | lens is a backend filter over visible links | architect | G3 | Proposed |
| ADR-F015-02 | lens choice as a session mark | architect | G3 | Proposed |
| ADR-F015-03 | second yes or no from `srih_HasHiddenLinks` (OI-F015-04) | architect, security lead | G3 | Proposed |
| ADR-F015-04 | `suggestedPerson` + RS-31 (OI-F015-07) | architect, security lead, compliance owner | G3 | Proposed |
| ADR-F015-05 | suggestion decisions in F-016's save | architect | G3 | Proposed |
| ADR-F015-06 | lens coverage check | tech lead | G3 | Proposed |
| CR-F015-01 to CR-F015-05 | changes to F-016, F-013, F-014, F-005, F-006, F-043, F-050/51, F-019 artefacts | owners of those artefacts | G3 | Proposed |
| DEC-F015-01 | bring the base into `sdd/F-015` | coordinator | before tasks | **Done**: `9c46ed07` |
| DEC-F015-02 | security lead reviews the Dataverse rule for `HasHiddenLinksWithoutRole` before it is built; sandbox test by a person | security lead | before any sandbox build (G5 condition) | Open |
| DEC-F015-03 | security lead reviews the Dataverse RS-31 column, rule, write refusals and **scope-change action** before build; sandbox test by a person | security lead, compliance owner | before any sandbox build | Open |
| DEC-F015-04 | a six type with no record in the seed | — | — | **Closed**: all six have records in pack 2.12.0 (research R-14) |
| DEC-F015-05 | REG-003 and REG-004 applicability (profiling view) | compliance owner | G3 | **Open: the one item for the owner** |
| DEC-F015-06 | who holds the cost-owner role for the pilot (assumed product owner) | G3 approver | G3 | Default confirmed by the coordinator (plan feedback 1) |
| P-12 | count tiles follow the lens (research R-16) | product owner | G3 | Confirmed by the coordinator (plan feedback 1) |
| Defaults | ADR-F015-02; the 5,000 ceiling (R-06); fail closed (R-11); the placeholder client role (data-model §5); W-08's words | coordinator under DLG-001 | G3 | Confirmed (plan feedback 1) |
| WVR-PERF-01 | speed measured in the end-to-end pass before F-036 | product owner | recorded on the base | In force |
| WVR-002 | invented values in `role-lens-plan.json` written by the coding agent | product owner | in force | In force |
| OI-F015-01 | `features.yml` F-015 `depends_on` lacks F-016 | product owner | not blocking (G2 note) | Open |
| OI-F015-02 | Home lens pills with the first six-type Home card | product owner | that feature | Open |
| OI-F015-03 | Roles seen counts confirmed interactions only | product owner | not needed here | Open |
| OI-F015-04 | hidden role-less link | — | — | Answered by ADR-F015-03 (pending G3) |
| OI-F015-05 | room in the pack | — | — | Closed: 7 new interactions; reconcile counts pack items (R-14) |
| OI-F015-06 | F-020 writes `suggestedPerson`, never a role-less link | F-020 | F-020 specify | Carried |
| OI-F015-07 | suggestion access for every reader | — | — | Answered by ADR-F015-04 (pending G3) |
| OI-F015-08 | a CON-08 list option or OData `any()` for role-filtered lists at scale | architect | F-021 plan | New, not blocking |

No waiver is needed for this plan.

## Simplicity check

| Addition | Needed by (ID) | Simpler option considered |
|---|---|---|
| `services/bff/src/role-lens/` (5 small modules) | FR-001 to FR-003, FR-014, FR-015 | putting the rule in each door: rejected, one definition (P3) |
| `getRoleLensChoices` | FR-003 | reuse `listReferenceValues`: does not know which retired roles visible links hold |
| `listLinkedRecords` | FR-004 a, b | parameters on `getPersonRecord`: would mix filtered and unfiltered parts |
| `listRoleSuggestions` | FR-014 | a field on `getInteraction`: suggestions need the AI settings and owner rules; one door keeps F-016's read unchanged |
| `RoleLens` + session context | FR-002, FR-007 | one component per page: rejected (FR-005 "one shared part") |
| `AiSuggestedMark` | FR-014, NFR-AI-06 | text only: colour-free mark with icon is required (NFR-UX-04) |
| `suggestedPerson` + RS-31 | FR-014 access, P7 | backend-only check: does not bind reports and AI sources |
| `HasHiddenLinksWithoutRole` | FR-012 b | service identity: refused at F-016's gate |
| coverage check | FR-005 | manual checklist: not automated |
| `role-lens-items.ts`, answer key, `role-lens-volume.ts` | FR-018 to FR-021 | hand-written fixtures: forbidden (brief) |

Nothing is added without a requirement.

## Requirement-to-design map

| FR / NFR / SC | Plan section / component | Verification |
|---|---|---|
| FR-001 | `lens-match.ts` (I-LENS-1); timeline post-filter; `supportsLens` | TS-03, TS-04, TS-08 |
| FR-002 | `RoleLens` (two groups, "Any", "All contexts"); `RoleLensChoice` | TS-20, TS-02 |
| FR-003 | `getRoleLensChoices`, `lens-choices.ts` | TS-07 |
| FR-004 | surfaces LS-01 to LS-08 (research R-04); `listLinkedRecords`; lens before cut; W-07 | TS-04, TS-05, TS-06 |
| FR-005 | `RoleLens` shared; RDC-14 marker; coverage check | TS-14 |
| FR-006 | `RoleLensSummary` (W-05, W-06); counts after filter; tiles (P-12) | TS-05, TS-20 |
| FR-007 | session mark `srih.roleLens` (ADR-F015-02) | TS-19 |
| FR-008 | `RoleLensEmpty` (W-08, W-09) | TS-20, TS-08 |
| FR-009 | I-LENS-2; record reads ignore the lens | TS-08 |
| FR-010 | reads as the user; RS-31; probe, ring-fencing pack, canary sweep | TS-16, TS-18, TS-27 |
| FR-011 | F-016 rule kept; `suggestion_not_decided` | TS-10, TS-13 |
| FR-012 | confirm order C1 to C4; `HasHiddenLinksWithoutRole` | TS-11 |
| FR-013 | no new role form or link-creating route; F-016's form extended | TS-10, TS-23 (route inventory shows none) |
| FR-014 | `listRoleSuggestions`; `suggestion-outcomes.ts`; one change set; RS-31; cap | TS-09, TS-10, TS-16, TS-27 |
| FR-015 | S4 (field modes, switch); fail closed | TS-09 |
| FR-016 | words W-01 to W-21; busy handling | TS-17, TS-20, TS-26 |
| FR-017 | records mock; five faults; data class filter; request id; start path; probe | TS-17, TS-23, TS-18 |
| FR-018 | `role-lens-items.ts`, `role-lens-plan.json` (data-model §5) | TS-22 |
| FR-019 | `role-lens-answer-key.ts`; schema | TS-22, TS-08 |
| FR-020 | seed with scope, sensitivity, owner; pack 2.25.0; reconcile | TS-22 |
| FR-021 | cast only; simulated marker; WVR-002 writing audit; generation log | TS-22 |
| FR-022 | lens AND own filter; clear-all leaves the lens | TS-04 |
| NFR-001 | budgets; timing before F-036 | TS-24; WVR-PERF-01 |
| NFR-002 | `role-lens-ui.md` §7 | TS-20, TS-21 |
| NFR-003 | simulated only; labels | TS-25 |
| SC-001 to SC-009 | as their FRs | TS-08 (SC-001, 002), TS-10/11 (SC-003, 004), TS-14 (SC-005), TS-07 (SC-006), TS-21 + owner (SC-007), TS-22 (SC-008), TS-17/23 (SC-009) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
| `governance/approvals/015-role-lens/G2.yaml` | 8 Dec 2026 | `eef7c998f9b2` |
| `.specify/memory/constitution.md` on `b97e7df` | 1.5.0 | `78ee5719561f` |
| `governance/baseline/BASELINE-MANIFEST.md` | decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `.specify/presets/governed-sdd/templates/plan-template-governance.md` | governed-sdd | `623b16a9509b` |
| `prompts/plan-context.md` | unversioned | `11be95e967fb` |
| `prompts/author-self-check.md` | plan list | `1bc0523273b1` |
| `prompts/apply-feedback.md` | unversioned | `9f8c6b47dc2b` |
| `specs/015-role-lens/review/plan-feedback-1.md` | pass 1 | `7cc11b2f1797` |
| `specs/016-interaction-history/plan.md` on `b97e7df` | merged | `5e1481453895` |
| `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` on `b97e7df` | 1.0.0 | `8b321ef30e59` |
| `design/design-system.md` on `b97e7df` | version 2 | `36081df7bf72` |
| `docs/architecture/architecture.md` on `b97e7df` | base | `a973dedd96a9` |
| further code files | see `research.md` "Sources used" | — |
