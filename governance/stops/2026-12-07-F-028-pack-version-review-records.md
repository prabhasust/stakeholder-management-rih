# G01 stop note: F-028 T007 needs two review records only a person can write

**Needs input.** STATUS: stopped. STAGE: implement. FEATURE: 028-ask-in-plain-english. Date: 2026-12-07.

## What I was doing
T007 (set the pack version to the next free minor, `2.9.0`, as DEC-F028-01 and T001 say; regenerate every seed). T001 to T006 are done and ticked.

## What blocked me
Raising `packVersion` to `2.9.0` changes two directory seeds, because each carries the pack version:

| Seed | Generation id | Review record a person must write | State in `data/synthetic/directory/generation-log.json` |
|---|---|---|---|
| `data/synthetic/seeds/sys-001.json` | `GEN-015` | `governance/approvals/004-sign-in-with-entra/directory-review-GEN-015.yaml` | `pending` |
| `data/synthetic/seeds/sys-001-changes.json` | `GEN-009-R5` | `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R5.yaml` | `pending` |

`mocks/shared/seed-review-check.ts` (FR-033, threat T-30) refuses to load a generated seed without an approved review record that names the seed's hash. Both paths are under `governance/approvals/`, which is human-owned, and the record is a named reviewer's attestation. I did not write them, and I did not bypass or edit the check.

**Observed:** `npm test -- tests/integration/assistant-start.test.ts` fails in `startSystem()` with `The seed GEN-015 has no review record yet. A person must review it and write the record at governance/approvals/004-sign-in-with-entra/directory-review-GEN-015.yaml.` The same refusal stops `assistant-mock`, `assistant-permission-pack` and `f009-every-change-kind`. So **every test that starts the system is blocked**: T007's own start-up check (T-PACK-04), and in practice T008 and everything after it (mock, route, pane, e2e).

**Observed:** `git diff --stat` against the last snapshot before the bump shows one changed line in each of the two seeds (the file is a single line); the earlier precedent is `GEN-014` and `GEN-009-R4` (F-019, "version-only", `directory-review-GEN-014.yaml`). The reviewer should confirm that the two seeds differ from `GEN-014` and `GEN-009-R4` only in `generationId` and `packVersion`; I did not prove it.

## Options
1. **A person writes the two records** (same form as `directory-review-GEN-014.yaml`, with `seedSha256` equal to the hash of each seed as it is now), then runs `npm run generate` so the log picks up the record hashes. Work then restarts at T007's start-up check. Consequence: none for scope. Recommended, and what F-019 did for 2.8.0.
2. **Keep `2.8.0` and change the plan.** Rejected: DEC-F028-01 and T001/T007 say the next free minor, and tests now read the version from `data/synthetic/config/pack.json`. It would be a plan change (G03).

## Who decides
The product owner as named reviewer of the directory seed (WVR-001), then the tech lead restarts under G10.

## Last safe state
Branch `sdd/F-028` at the latest snapshot commit. It **builds**: `npm run lint`, `npm run type-check`, `npm run generate`, `validate` and `reconcile` pass (**Observed**, run by the T005/T006 work). It is **not green end to end**: every test that calls `startSystem()` fails on the missing review record until option 1 is done.

## Work not done, and why
T007 (unticked: start-up check cannot run) and T008 to T036 (T008, T010, T012, T015, T020, T022, T027 and the rest start the system or depend on it; the pure-document tasks T031 to T036 report on work that does not exist yet). I did not build code for these without being able to run their tests.
