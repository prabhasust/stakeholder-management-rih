# Test strategy (D07): Role lens (F-015)

**Rules**: a failing test is written before the code that makes it pass (constitution P10); each test asserts what a
caller observes (a reply, a refusal, a value, a screen); data only from the pack and the answer key (FR-018, FR-019); no
tenant, no internet (NFR-003); every new or changed door reached through `npm run start:local` (P10). Mock results are
early warning only, never evidence that the real store enforces a rule (NFR-INT-11): every security result on the mock
is labelled so in the G5 pack.

**Runners**: Vitest `4.0.15` (unit, contract, system, security) via `npm test`; on this Mac use
`npx vitest run --maxWorkers=3` for full-suite evidence. Playwright `1.65.1` for e2e, axe and pictures. No new package.

| Id | Level | File | What a caller observes | Covers |
|---|---|---|---|---|
| TS-01 | contract | `tests/contract/role-lens-bff-contract.test.ts` | the new contract and the CR deltas parse; every `$ref` resolves; every operation declares security and has 401, 403, 429, 503, problem bodies, `additionalProperties: false`, limits. **First task** | P5; FR-017 |
| TS-02 | unit | `tests/unit/role-lens-input.test.ts` | wrong side → 400 `role_side_mismatch` naming the parameter; not a role → `not_on_list`; neither on `listLinkedRecords` → 400 `internalRole` | FR-002; T-01 |
| TS-03 | unit | `tests/unit/role-lens-match.test.ts` | I-LENS-1: any visible link; pair across two links; role-less link, pending suggestion and hidden link never match; a person in two roles listed once | FR-001; Edge Cases |
| TS-04 | system | `tests/system/role-lens-timeline.test.ts` | `getTimeline` with `lens` on LS-02, LS-04, LS-08; with the timeline's own role filter both apply; "Clear all filters" leaves the lens; **a registered kind that does not declare `supportsLens` adds its entries under All contexts and none with a role chosen**; an empty page with a next page shows no W-08; a cursor made with one lens is refused with another | FR-001, FR-004, FR-008, FR-022; Story 1 sc. 10 |
| TS-05 | system | `tests/system/role-lens-linked-records.test.ts` | `listLinkedRecords`: filter before the 100 cut (101 rows from `role-lens-volume.ts`, all 100 shown match, `more` true); organisation 301 people → `rollUpComplete` false; tiles = filtered counts; Roles seen unchanged; W-07 shown | FR-004, FR-006; Story 3 sc. 2 to 5, 8 |
| TS-06 | system | `tests/system/role-lens-lists.test.ts` | removed list, proving lists **and their keyword search**: lens before paging, the list's own order across pages, no record repeats or goes missing, more than 1,000 role links all counted, `complete`/`lensComplete` false at the ceiling; non-six table → 400; a cursor used with another lens → 400 | FR-004 c; T-05 |
| TS-07 | system | `tests/system/role-lens-choices.test.ts` | active roles per side in order; a role added through F-014's reference door is offered on the next call; retired role held by a visible link offered last with `retired`; held only by a hidden link and not chosen → not offered; a chosen role retired meanwhile is returned with `retired`, held by no link | FR-003; SC-006; Edge Cases; T-06 |
| TS-08 | system | `tests/system/role-lens-answer-key.test.ts` | for every answer-key entry: each seeded user × surface × each stakeholder role, each client role, one pair, All contexts → listed equals the key; All contexts equals the list without the lens; direct links unaffected | SC-001, SC-002; Story 2 |
| TS-09 | system | `tests/system/role-suggestions-read.test.ts` | `listRoleSuggestions`: S1 to S4; `role: null` for retired and wrong-side; people mode off / roles mode off / AI off → empty; settings unreadable → 503; non-owner → 404; at most the cap of research R-12 with `more` set when rows are held back, and 0 on a draft with 38 or more links | FR-014, FR-015; Story 5 sc. 1, 6, 7, 9, 10 |
| TS-10 | system | `tests/system/role-suggestion-save.test.ts` | accept → link `ai-confirmed`, `accepted`; change → `user`, `edited`; remove → no link, `rejected`; leave → 400 W-19 sentence, nothing saved, still pending; foreign or not-shown id, **a row for a different person, one id on two rows, an id both kept and rejected** → each 400 `suggestion_not_shown`, nothing saved; `suggestion` on create → 400; two rows same pair → one link `ai-confirmed`, both outcomes recorded; later save keeps `ai-confirmed`; store fails mid change set → no link and pending; **store applies, reply lost, same key again → `outcome_unknown`**; **25 pending rows made at test time: 19 shown, `more` true, a save keeping all 19 with a new date and 20 topic writes succeeds (at most 60 writes), then the other 6 are shown and a confirm waits for them** | FR-011, FR-014; Story 5 sc. 2 to 5, 8, 9; T-09 to T-11, T-18 |
| TS-11 | system | `tests/system/role-lens-confirm.test.ts` | order C1 to C4: visible role-less → role sentence; shown pending → role sentence; RL-DRAFT-HIDDEN-ROLELESS → role sentence word for word, no name or count; other hidden link → F-016 sentence; not-shown pending → confirms; every pack draft meeting the rules confirms | FR-012; SC-003; T-12 |
| TS-12 | system | `tests/system/role-change-reflected.test.ts` | a role changed through F-016's form on a confirmed interaction shows on the lens and Roles seen at the next read | Story 4 sc. 5 |
| TS-13 | unit (web) | `apps/web/src/features/interactions/suggested-rows.test.tsx` | rows with mark and "Confirm"; row with no role; on 503 W-18 with "Try again", no Save offered, typed input kept, and a successful retry brings the rows and Save; W-19 on an undecided row; W-21 when `more`; body sends `suggestion` and `rejectedSuggestions`, never a role source | FR-014; Story 5 sc. 1, 4 |
| TS-14 | system | `tests/system/role-lens-coverage.test.ts` | the FR-005 check passes on the base; **its fixture door with no marker fails and is named**; its fixture page without the lens fails; fixture with lens + own filter passes | FR-005; SC-005 |
| TS-15 | contract | `tests/contract/record-store-contract.test.ts` (extended) | `suggestedPerson` column; `{HasHiddenLinks, HasHiddenLinksWithoutRole}` reply; the question runs as the user; RS-31 refuses a role suggestion with no person, a changed person or target, and a changed outcome | CR-F015-03 |
| TS-16 | security | `tests/security/rs21-suggestion-access.test.ts` | per seeded user, rows of a not-openable person hidden before and after the outcome (RL-CAPTURE-OUTCOME-HIDDEN: its owner network-cleared reads the row; **network-general** opens the interaction and gets no row, person, link or count); another user's draft's rows hidden | FR-010, FR-014; Story 5 sc. 11; SC-004 |
| TS-17 | system | `tests/system/role-lens-faults.test.ts` | for each new or changed door and store operation: down, slow (10-second delay), throttled (429), bad data, duplicate → plain busy reply, nothing partial, no change lost; data class filter test; request-id test (one id web → mock log) | FR-016, FR-017; SC-009 |
| TS-18 | security | probe, ring-fencing pack, canary sweep | `npm run probe` over the new doors and lens variants; ring-fencing pack with LS-01 to LS-08; canary sweep with each role chosen → 0 canaries out of scope | FR-010; IT-30 |
| TS-19 | unit (web) | `apps/web/src/shared/role-lens/role-lens-session.test.tsx` | choice kept across pages and a reload; cleared at sign-out; a chosen role retired meanwhile stays chosen with "Retired"; an id that is no role is removed; never in the address | FR-007; T-15 |
| TS-20 | unit + e2e | `RoleLens.test.tsx`, `tests/e2e/role-lens-a11y.spec.ts` | words W-01 to W-17 (W-18 to W-21 in TS-13); keyboard (arrows, Tab); `aria-checked`; live summary; axe clean; 390 px wrap with every pill reachable | NFR-002; Story 3 sc. 6, 9 |
| TS-21 | e2e | `tests/e2e/role-lens-screenshots.spec.ts` | pictures of `contracts/role-lens-ui.md` §6 from the started system, compared with design §12.1 | P21; SC-007 |
| TS-22 | unit | `tests/unit/role-lens-pack.test.ts` | two builds identical; every FR-018 case present with its key entry; key written before items (generation-log order); 7 new interactions; split 7/6/3/4 over the links on **every** record the step creates; every added link meets the eligibility rule of data-model §5; reconcile passes; cast only; simulated marker; writing-audit entries under WVR-002; seed counts match the pack; every six type has a record | FR-018 to FR-021; SC-008 |
| TS-23 | system | `tests/system/role-lens-served.test.ts` | each new door and each changed door reached through `startSystem` in simulated mode | FR-017; P10 |
| TS-24 | system | `tests/system/role-lens-call-budget.test.ts` | store calls per door within the budgets of `nfr-verification-plan.md` | NFR-001 (budget part) |
| TS-25 | system | existing offline suite configs | the whole simulated suite passes with no tenant and no internet | NFR-003 |
| TS-26 | unit (web) | `apps/web/src/shared/role-lens/RoleLensBusy.test.tsx` | on 503, 429 or no answer: W-10, "Try again", the chosen role still chosen | Story 1 sc. 9; FR-016 |
| TS-27 | security | `tests/security/rs21-scope-change.test.ts` | with suggestion rows **created through the store** (not seeded), pending and decided: after the **interaction** is moved or raised the row still has the stricter values of both ends; after the **person** is moved to Retail-facing or raised to restricted, a user who may open the interaction but not the person no longer gets the row; the reply counts it | FR-010, FR-014; SC-004; T-17 |

**Speed**: no long speed run here (WVR-PERF-01); the 3-second target is measured in the end-to-end pass before F-036.

**Evidence labels**: results on the records mock are **Observed (simulated, early warning)**. RS-31 and the second
hidden-links answer are proved only by a person's sandbox run (connector-impact.md).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
