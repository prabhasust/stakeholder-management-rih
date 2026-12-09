# G5 pack — F-021 commitments and obligations — prepared by agent for human review

**Needs input.** Every task in `tasks.md` is built and ticked, but the full `npm test` is **not green** (14 failures, none a
threat control; section 3), and three things were **not run** (gitleaks, the `npm run start:local` timing, the sandbox
checks). Nothing is committed or pushed (the guardrails forbid it); the whole change is in the working tree.

Before you decide, in this order:

1. **Decide the F-016 timeline store-call budget** (section 3, item C): the new commitment entries take a person's timeline
   from 8 to 16 store calls and an organisation's from 14 to 33. The page is correct; the count is over F-016's budget.
2. **Add `commitment-history` to F-048's `local-pack.schema.json` kind list** (item A), so the one contract test goes green.
3. **Run the secret scan** (`gitleaks detect --source . --config .gitleaks.toml --no-banner`) and the sandbox checks in
   `sandbox-handoff.md`.
4. Free port 3000 and run `npm test -- tests/system/start-command.test.ts`, and time `npm run start:local`.
5. Commit the working-tree changes, then approve or reject G5. G3 and G4 will read STALE for the plan documents the
   tasks told me to update and for the ticks in `tasks.md` (section 4); a person re-approves them here.

## 1. What you are approving

Paths are under `specs/021-commitments-and-obligations/` unless they start with another folder. SHA-256, first 12 characters.

| File | SHA-256 (first 12) |
|---|---|
| `spec.md` (not changed) | `d393e45d836a` |
| `plan.md` (not changed) | `887669e06860` |
| `tasks.md` (ticks only) | `63b14ebd869a` |
| `implementation-notes.md` | `b0feaa1884fc` |
| `nfr-verification-plan.md` | `1d7e6d4da0bf` |
| `sandbox-handoff.md` | `bf43ae618ecf` |
| `runbook.md` | `97e69b645166` |
| `release-notes-draft.md` | `71b634ffcf52` |
| `contracts/commitment-bff.openapi.yaml` (T001: defect fix) | `bc3f4612a29b` |

The code is in the working tree: the 15 doors under `services/bff/src/api/commitment-*.ts` and `services/bff/src/commitments/`,
the screens under `apps/web/src/features/commitments/`, the Home hero registry and Due soon card, the Commitments tab on the
person and organisation pages, `packages/commitment-rules`, the reminder check job, the record-store connector and mock
changes (CR-F021-01), and the pack 2.15.0 items with the commitment answer key. `implementation-notes.md` has the
"How to read this change" table (14 groups, with the tests that prove each).

## 2. Checks (this session)

| Check | Result | Evidence |
|---|---|---|
| build (`npm run build`) | ✔ passed | **Observed**: "foundation: all placeholders build-accepted" |
| type check | ✔ passed | **Observed** (after one missing `.js` on a perf-test import) |
| lint | ✔ passed | **Observed**: token-use 0 findings |
| test (`npm test`, 4 workers) | ✘ **14 failed of 9,714** (9,595 passed) | **Observed**; section 3 |
| scan | foundation scan ✔ (6 passed); `tests/security/commitment-` ✔ (16 passed); **gitleaks not run** | needs approval; there is no npm script |
| residency, graph scopes | ✔ both passed | **Observed** (T087): no region, no service, no Graph scope added |
| offline (TS-37) | ✔ 7 passed (726 s) | **Observed**; the first run's two failures are explained in the notes |
| accessibility, display, home e2e | ✔ 51 + 11 passed | **Observed** |
| quick performance checks (WVR-PERF-01) | ✔ 3 passed | **Observed**; 95th percentile **not run**, deferred (T107) |
| sandbox checks (TS-05, 27, 33, RS-22, columns, roles, reminder read) | **not run** | a person; `sandbox-handoff.md` |

Mode: simulated. Mock results are early warning, never proof.

## 3. What is red, and why

| | Failure | Cause | Who |
|---|---|---|---|
| A | `tests/contract/local-pack.test.ts` (and the two wrappers "TS-31 earlier suites" and "T-OFF-01 register"/"T-OFF-01 F-005" that run it) | F-048's schema kind list has no `commitment-history` (F-023 added its kinds the same way) | a person, under CR-F021-10 or a new CR |
| B | `f009-pack.test.ts`: change records and scenario files "byte for byte" (2) | the committed F-009 files differ from a fresh build; **not shown to be caused by F-021** (not run at the previous commit) | pack owner |
| C | F-016 timeline store-call budgets (4) | the `commitment` kind adds one F-006 link decision read per commitment link: person 16 vs 8, organisation 33 vs 14 (`test-results/interaction-store-calls.json`). Recommended: skip the interaction read for a link whose artefact is a commitment (a change to F-006/F-016 code); or raise the budget | tech lead |
| D | `start-command.test.ts` "fr_002" | `EADDRINUSE 127.0.0.1:3000`: something else holds the port | environment |
| E | "throttled" fault cases of commitment, register and risk doors (3 in this run) | a 5-second wait in a loaded run; **passed alone** | none |

Seven tests of other features were changed so the suite stays honest about F-021's decisions; none is weakened (list in the
notes, "Existing tests changed by the full run"): F-012 port list, F-051 route rows, F-013 pack order, F-006 answer key and
parity (commitment archive is the Data Steward's), F-006 log test, F-014 sync timeout, F-016 idempotency case.

## 4. Stale approvals expected

G3 (plan documents I updated as the tasks said: `contracts/commitment-bff.openapi.yaml`, `docs/architecture/architecture.md` §18,
`nfr-verification-plan.md`) and G4 (`tasks.md` ticks). Re-approve at this gate.

## 5. Open items for owners (also in the notes)

OI-F021-01, -02, -03 and -06 stay **Open** until sandbox results are in. OI-F021-04, -05, -07, -09, -10 are in the release
notes draft. Also: `madeTo: none` needs a CR for `hasHiddenLinks`; F-014's contract has no `dueState`; F-051's
`families-answer-key.json` could be regenerated; the F-012 alert category `bad_data` is an assumption; the 62 pictures were
taken before the last CSS touch (retake with `COMMITMENT_SHOTS=take`).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/021-commitments-and-obligations/spec.md` | as in the branch | `d393e45d836a` |
| `specs/021-commitments-and-obligations/plan.md` | as in the branch | `887669e06860` |
| `specs/021-commitments-and-obligations/tasks.md` | as in the branch | `63b14ebd869a` |
