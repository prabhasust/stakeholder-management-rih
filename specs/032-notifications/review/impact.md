# Impact of the spec changes (feedback 2)

**Ready for review.** Applies to feedback 1 as well (its notes below stay valid). No plan, tasks or analysis exist for F-032, so nothing downstream needs rework.

## What changed in feedback 2

- The notification entry now holds "Teams allowed: yes or no" (B10). The plan's data model and contract must carry it, with the rule that the request that reclassifies a record or moves it into a ring-fenced scope sets pending entries for that record to "no". F-006 / the record-change requests of F-021, F-022, F-023 and F-014 therefore need a hook to do this as the user making the change.
- The notification job stays record-blind for event-driven items; for reminders it uses the SYS-006 step 1 read already listed.
- Reminder entries are stored in the hub's own notification store (FR-002).
- Tests the plan must schedule: Story 5 scenario 12 (reclassified before send), Story 7 scenario 12 (send-back), Story 8 scenario 9 (in-hub entry only for the permitted viewer).

## What changed in feedback 3

- Consulted users are recipients of commitment notifications under the same rules as informed users (A-03, FR-001, FR-002; Story 1 scenarios 9 and 10). The plan's recipient list for the SYS-006 step 1 read must carry both the consulted and the informed relationships. F-021's RACI record must expose both.
- F-032 wires the "set to no" step in the access model's change path (F-006) (FR-046, A-01). The plan must name that hook in `packages/access-model/` and plan its tests, which also puts the access-model tests in the full run. F-021, F-022, F-023 and F-014 need no separate hook.
- Ring-fencing test pack (FR-041) gains Story 5 scenario 13 (moved into a ring-fenced scope after the event).
- Reminder: the job sets "Teams allowed" from SYS-006 step 1 in the same run that sends it (FR-002); the plan has no second path to design.
- For the plan, not the spec: the stored-decision check and the Teams call must meet at a single decision point (read the stored decision in the same step that sends), or the plan states the accepted window in plain words with a test. The most restrictive design wins.

## Artefacts in this feature

| Artefact | Impact |
|---|---|
| `checklists/requirements.md` | Iteration 4 added, counts updated (94 scenarios) |
| `clarifications-pending.md` | Header cites A-03 (no longer a Proposal) and the feedback 3 rulings |
| `governance/packs/032-notifications/G2-pack.md` | Human-owned path; not edited here. Needs a refresh (hashes, counts, A-03 now follows FS-COM-02, FS-COM-02 Covered) |
| `plan.md`, `data-model.md`, `contracts/` | Not started; see above |

## Earlier impact (feedback 1)

See the feedback 1 version in git history; its items (F-017 Decision Q4, F-008 security alert, F-043 `teams.meeting`, hand-over from F-014/F-021/F-022/F-023/F-018, F-034 settings screen, catalogue open items, ring-fencing test pack, synthetic pack version) still apply.

## Plan feedback 1 (plan gate, round 1)

No `tasks.md` or `analysis.md` exists yet, so nothing downstream needs rework. For the tasks stage:

- T-CTR-00 (contract parse) is the first task. The Spectral lint needs a person: a G5 entry condition, kept in the G4 pack.
- New tests: T-RULE-06 to T-RULE-09 (RS-47 refusals, no delete, the list window hides without deleting). T-HOOK-02 is F-049's.
- F-049 hand-over (DEC-F032-17): when F-049 opens the scope-change route, the RS-50 hook must fire through it, with a test.
- New open item OI-F032-RETENTION (compliance owner, before sandbox). OI-F032-SVC-TEAMS is closed by commit `19ea4778f`.
- Changed files: plan, data-model (RS-47), threat-model (S-06, S-07, C-01, RR-02), test-strategy, open-items, cost-model,
  privacy-assessment, research, CON-04, the Teams contract note and the settings schema description. The G3 pack is refreshed.

## pr-feedback 2, final part (2026-12-18): plan documents changed by tasks, for re-approval at G5

- `plan.md` (T122 line 476; DEC-F032-10 time zone wording), `data-model.md` (T123: eventKey, reminderTimes, the reminder key), `contracts/notification-settings.schema.json` (T123: description only), `test-strategy.md` (T124 T-PIC-01; T125 sandbox section), `nfr-verification-plan.md` (T113: a results section), `docs/architecture/architecture.md` section 32 (T116: status and 32.8).
- Earlier features' files touched: the eight `tests/fixtures/environment-profiles/*.json` (one added notice paragraph); `mocks/ring-fence-probe/door-registry.ts` and `tests/security/ring-fencing-surfaces.ts` (additive).

## pr feedback 3 (19 Dec 2026), for re-approval at G5

- F-005's `contracts/record-store-webapi.openapi.yaml`: version 1.8.0 to 1.9.0 for F-032 (1.8.0 stays F-031's). Pinned in `connectors/record-store/SPEC.md`, `mocks/record-store/SPEC.md`, `tests/contract/record-store-contract-file.test.ts` and `tests/unit/records-mock-description.test.ts`.
- New `docs/adr/ADR-008-optional-text-check-on-setting-definition.md` (Proposed). It concerns F-034's `kinds.ts`; F-034's owner decides at G5.
- F-022's `tests/system/f022-store-budgets.test.ts` fails on purpose (OI-F032-BUDGETS in `implementation-notes.md`); the budget is not raised.
- F-031's `tests/integration/data-quality-earlier-keys.test.ts` and `tests/unit/messaging-seed.test.ts` (with its fixture) name F-032's own changes; no earlier check was dropped.

## pr feedback 6 (19 Dec 2026), for re-approval at G5

- F-048's pack: nothing of F-032 is left in it. `specs/048-local-data-pack-at/contracts/plants.schema.json` equals the base; `sys-003.json` equals the base but for the pack version. F-032's Teams records are in `data/synthetic/generated/teams-notifications.json` (Reviewer note in `implementation-notes.md`). `tests/fixtures/messaging-seed/seeds-before.json` holds the base's fingerprint for `sys-003.json` again.
- F-032's `contracts/teams-answer-key.schema.json`: `recipient` is no longer required (the base plant has none). Plan document, re-approved at G5.
- F-013's `apps/web/src/features/framework-proving/ProvingPage.tsx` is split: titles stay, the content is the new lazy `ProvingContent.tsx`. Cause: the first-load budget (179,913 B against 180,000 B). Behaviour is the same, but the loading fallback sits outside the page frame. F-013's owner may want to look.
- F-018's `ProfilePage.tsx` and the shell's `UserMenu.tsx`, `Shell.tsx` load F-032's notification parts lazily; the notification session provider is gone and `App.tsx` is the base's.
- F-043's `scripts/start-background-simulated.ts`: the daily reminder check no longer runs at start-up (anchor 24 h ahead); the per-minute notification-send job covers the start. F-016's reminder reader reads informed and consulted together. `commitment-rules/canberra-date.ts` builds its formatter inside the function.
- Base failures left alone (no change): `document-store-calls` role-filter case, `role-lens-call-budget` nfr_001, `relationship-budgets`, `mock-boundary` T-13, `assistant-offline`, `assistant-outside-send`, and `local-start-simulation` FR-030 for `sys-016` (F-042's table row missing; Inferred).
- `tasks.md` T039, T043 and T055 still name port 3455; the code uses 3458 (CR-F032-10). Not edited: only ticks change in `tasks.md`.
