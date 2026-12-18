# Independent review: pr gate

Pass: 7

Blocking findings: 2

First item (expected, not a finding): G3 is STALE for plan documents the approved tasks told the implementer to update (`plan.md`, `threat-model.md`, `contracts/`), and G4 is STALE for `tasks.md` (ticks T142, T143, T115). A person re-approves them at this gate. Ruling 3 of feedback 7 changed no plan document (the pack says none said 1.7.0; I did not search again, **Inferred**).

Evidence: **Observed** = I ran or read it this session. I read `git status`, `git diff` (working tree against HEAD and against `chore/sdd-factory-setup`), the G5 pack, feedback 7, the notes. My attempts to run `npm run type-check` were refused by the sandbox, so I did not run build, lint, type check, scan or any test this pass (**not run**). Earlier passes' test evidence (pass 6) is unchanged by this round's diff except where noted.

## Earlier findings (pass 6)
| Pass 6 finding | State |
|---|---|
| Tree not clean (`.f031-tmp/`, `scratch-f031/`, `test-results/`) | **Partly fixed.** Scratch folders removed in `6bee0031`. `test-results/interaction-store-calls.json` is modified again in the working tree (125 lines, 3 added, 122 removed). Not fixed, see blocking 2. |
| Guard strength (two named exceptions in earlier-keys test) | **Not fixed / not shown.** Ruling 8 said to remove every exception except F-031's ids and the counts that follow. `tests/integration/data-quality-earlier-keys.test.ts` is not in this round's diff, so the two exceptions (`rolesOffered.externalRoles` order; `recertify` refused to allowed) remain. The pack does not say so. Worth fixing. |
| DEC-F031-PACK-01 only in feedback | **Fixed** per the pack (recorded in `governance/decisions/DECISIONS.md`); I did not open that file (**Inferred**). |
| Worker crash / load | Not re-run. |
| Notice scope, `datesOnly`, CR-F031-03, T139, fail-first | **Fixed as reporting**: the pack lists them (rulings 7, 9, 10, 11). |

## Blocking
- Working tree, 15 files `apps/web/src/features/{accountability,activity,admin,capture,capture/ai,commitments,dashboards,documents,interactions,migration,register,relationships,risks}/*-types.ts`, `apps/web/src/shared/records/records-types.ts`, `apps/web/src/shared/role-lens/role-lens-types.ts` (Observed in `git status`): ruling 4 of feedback 7 required every `*-types.ts` other than `data-quality-types.ts` to be restored to the base. They are still modified (each adds `Problem.reason` and `discardPossible`; `admin-types.ts` and `role-lens-types.ts` more). This is generated output of other features, outside F-031's scope, and approving would put 15 other-feature files in the PR. The pack itself says it is Blocked for this. Fix: a person runs the `git restore` line in section 1 of the pack, then re-runs type check.
- `test-results/interaction-store-calls.json` (Observed: modified, 122 lines removed): the ruling said to keep `test-results/` unchanged against the base and commit nothing under it. A test run rewrote it. Fix: `git restore test-results/interaction-store-calls.json` before any commit. This is a different file from the generated types, so list it separately in the pack (the pack does not mention it).

## Worth fixing
- **The pack and the notes disagree on type check.** The pack says 2 errors (`record-cursor.test.ts:89`, `SettingEditor.tsx(35,85)`) and lists `CHANGED` as `tasks.md`, `framework-pack-items.test.ts`, `tsconfig.json`, the pack. But the working tree also holds edits to `tests/system/record-cursor.test.ts` (adds `simulated: true as const`) and `apps/web/src/features/admin/settings/SettingEditor.tsx` (`refused.some(...)` instead of `includes`), and `implementation-notes.md` says type check now passes. Neither file is in `CHANGED`. Ruling 4 says the base error is "known"; editing a base test file and a base web file for it goes beyond the rulings. The `SettingEditor` change only compensates for the regenerated `admin-types.ts`; once that file is restored it is unneeded, so revert it too. Decide `record-cursor.test.ts` knowingly (it is the base's own error). Update `CHANGED` and the check line.
- **`tests/unit/framework-pack-items.test.ts`**: the 30 s limit is as ruled, but the base's version of the test file differs (it has no `isF031Item` filter line), so the file still has the F-031 changes the earlier rounds recorded under DEC-F031-PACK-01. The pack says "12 of 12 pass, 4.2 s" (reported, not re-run by me). Fine.
- **Check results in the pack are thin.** Scan, smoke set, browser specs and `--changed` are `not run`; the `--changed` run was unusable because the types and `tsconfig.json` change touched nearly everything. After the restore, the coordinator's gate suite on a quiet machine is the real evidence. The status line shows `build ✔ lint ✔` (the pack's Observed), but type check ✘ and test partial: `STATUS: partial` is correct.
- **Open owner actions**: GEN-009-R25 (product owner), T136 (F-034's owner), T139 (F-015's owner), 16 blocked tasks under OI-F031-DEC01 with FR-016, FR-020, FR-022, SC-008, SC-009 not met. All stated in the pack. These are not met requirements: a person should decide knowingly that this PR is partial.
- **Commits**: nothing from this round is committed (ticks, test limit, tsconfig, pack, notes). Rulings require one task per commit (`T### [FR-###] summary`): T142 and T143 each need one.
- **Security lead at merge** reads: `register-facts.ts` `datesOnly`, the CR-F031-03 diff, the 500-row export alert (listed in the pack).

## Checked and found sound
- `tsconfig.json`: the `"jsx": "react-jsx"` line is gone; the file matches the base (Observed: no diff against `chore/sdd-factory-setup`).
- `data-quality-types.ts` (F-031's own) is the only types file that should differ from the base; it does (777 added lines against the base).
- `tasks.md` this round: only T142 and T143 boxes changed (Observed in the diff), as the rulings allow. T137, T138, T002 left open with reasons.
- No time limit raised; no test weakened in this round's diff. No secret, credential-like value, region change, Graph scope or connector set to live seen in the diff I read. No edit to `AGENTS.md`, `CLAUDE.md`, `.github/**`, or `governance/baseline/**` in the diff I read.
- T143 results in the pack (no diff after `npm run generate`; validate passes; reconcile 69 checks) are the pack's claims; I did not re-run them (**Inferred**).

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| Digest "7 days" | 7 Canberra calendar days | T014 |
| Door body limit | 2,000 characters | T021 |
| RS-46 judged on the write | `confirmedOn` only with status confirmed | T007 to T011 |
| Review state from the stored date only | no dependence on `review.months.*` | T061 |
| Lens keeps role-linked issues and positions, leaves people and organisations | F-015 FR-004 reading | T139 |

Verdict: Not ready, 2 blocking. Both are tree clean-up a person must do (`git restore` of the 15 generated types files and of `test-results/interaction-store-calls.json`); after that, re-run type check and the gate suite and commit by task.
