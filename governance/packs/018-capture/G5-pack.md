# G5 pack — 018-capture — prepared by agent for human review

**Needs input.** The agent prepared this pack and does not approve anything. Four things only a person can do are listed
in section 8; until they are done, 80 of 82 tasks are ticked and the pack stays at version 2.14.0.

## 1. What you are approving

The code, tests and documents of F-018 on branch `sdd/F-018`, built from the G4-approved `tasks.md`. Start with
`specs/018-capture/implementation-notes.md` → "How to read this change".

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/tasks.md` | 80 of 82 ticked; the only change since G4 is the boxes (**Observed**: a word diff shows only `[ ]` → `[x]`/`[X]`) | `9eb5a223b106` |
| `specs/018-capture/implementation-notes.md` | Closing | `29f53af19e56` |
| `specs/018-capture/contracts/capture-bff.openapi.yaml` | 1.0.0; per-operation `security` (T002) and F-006's Idempotency-Key on the two tick doors | `8604d58f9fbf` |
| `docs/runbook-f018.md`, `docs/release-notes/F-018.md` | T081 | `585b133559f9`, `e3b8c29f9c35` |
| `pipeline/proposed/ci-f018-additions.yml`, `F-018-handoff.md` | T080 (a person installs the CI job) | `63df8316ed28` (hand-off) |
| `specs/018-capture/evidence/pictures/` and `comparison.md` | 57 files; T074 | `7d072575c0d7` (comparison) |

Plan documents the tasks told the builders to update (G3 reports STALE for them; expected, re-approve here): `plan.md`
`425959970eeb`, `data-model.md` `06c4d69adbb6`, `contracts/capture-bff.openapi.yaml`, `contracts/capture-screens-ui.md`
`568a729363e8` (T002, T003). `test-strategy.md` `89732661a5f3` also changed (T003). `spec.md` is unchanged (`b7c507508356`).

## 2. Summary in five lines

1. A user who may capture saves an email or meeting, or pastes notes, into a capture inbox only they can see; they review it
   beside the original, then confirm it as one interaction or discard it. The 16 doors, the screens, the Teams package and
   the capture rate are built.
2. Capture records are owner-only in the records mock (RS-21) and in F-006; people are matched only over people the user may
   open; no mail or calendar body is stored (scanned by test).
3. Kept attachments are stored once through CON-05 with the interaction's label, wait as references only, and are retried
   while the user is signed in; up to 250 files fit by follow-up change sets.
4. As the plan's interims require: **no Outlook add-in** (DEC-F018-13), **calendar matching built and shipped off**
   (DEC-F018-27), **no hand-saved meetings** (DEC-F018-05). In a normal start only pasted notes and seeded items reach the inbox.
5. 36 pack cases and their answer key exist; the pack label is **held at 2.14.0** because 2.15.0 needs two review records
   (section 8).

## 3. Trace coverage

`check_traceability.py --feature 018 --stage implement` → **TRACEABILITY PASSED** (**Observed**, 9 Dec): 0 requirements
without a task, 0 tasks without an ID, 0 without a test. Six out-of-scope ids (FS-AIC-04, FS-ROL-03, FS-NOT-06,
FS-R2-08, NFR-PRV-01, NFR-UX-08) are carried to other features; `tests/unit/capture-release-notes.test.ts` checks that the
release notes name each with its carrier (seen failing once with a wrong carrier planted).

## 4. Review results

No independent review (E-prompts) has run on this code; a person starts it. The agent's own checks, all **Observed** in
simulated mode, 8–9 Dec:

| Check | Result |
|---|---|
| `npm run build`, `npm run lint`, `npm run type-check` | passed |
| Full `npm test -- --maxWorkers=3` (once, the closing round) | 1,039 files; 1,036 passed. 3 failed: `capture-pack` "every seed records the new pack version" (T020, expected) and `start-command`, `tls-web-dev-server`, which failed on this computer's ports in the full run and **passed alone** (2 files, 9 tests) |
| `npm test -- tests/security` | 114 files, 759 passed, 2 todo |
| Browser: full `npm run test:e2e` once | 1,442 passed, 3 failed (this feature's own faults, since fixed), 438 skipped; re-runs of the affected files passed (296 passed, 1 sign-in mock "busy" that passed alone) |
| Browser: capture-matching run | 53 passed, 41 skipped |
| Replies against the contract | `capture-responses-match-contract.test.ts`, 4 passed; seen failing with an undeclared property planted |
| Speed (quick only, WVR-PERF-01) | inbox p95 about 310 ms; bundle budget passed |
| `check_residency.py`, `check_graph_scopes.py` | passed (12 locations not recorded, as F-017) |
| `gitleaks` | **not run** (a person) |
| Spectral (T002) | **not run**: refused permission |

Mode: tests judged against **simulated** mocks only. Access rules, AI behaviour and report security have no evidence from
real services (AGENTS.md): early warning, never proof.

## 5. Assumptions and open questions

Every assumption is in `implementation-notes.md` "Decisions taken by default"; the ones that need an owner:

| # | Item | Owner |
|---|---|---|
| 1 | **Idempotency-Key on `runCalendarMatching` and `retryWaitingAttachments`.** The approved contract gave them none, but F-013's convention test (RDC-04) requires one on every write door. The builder met the convention in this feature's own contract instead of exempting the doors in another feature's test. Failed runs are never kept as repeatable replies. Needs G3 change-request confirmation | Tech lead |
| 2 | **RS-05 in the records mock** is now judged at the end of a change set (an interaction created as `confirmed` with its links in one set). A single create is still refused. The real store must behave the same: a sandbox check | Architect (sandbox, a person) |
| 3 | **Labels stand-in**: the local start wires the labels mock behind a second documents gateway (`documentStoreFor`) using the mock run's credential. Simulated only; absent otherwise, so files stay waiting | Security lead |
| 4 | Data-model §8 asks for scope and level in every capture query; CON-08 takes one `in` list, so queries ask `user eq me` and F-006's second check drops anything outside scope or level (OI-10, threat R-07) | Security lead |
| 5 | The mock's rule id RS-21 is also used by F-023 (append-only) | Tech lead |
| 6 | A throttled meeting save shows the contract's email sentence; meetings need their own words | Product owner |
| 7 | CAP-C07 (one address held by two people) has no pack data; TS-07's `shared_address` wording is not met by data | Product owner |
| 8 | A data steward holds the backend capture right but has no menu item | Product owner |
| 9 | The long-standing decisions stay open and are built only in their restrictive interims: DEC-F018-05, -13, -27, OI-02, OI-10 | Security lead |

## 6. Changes since last approval

This is the first G5. Against the approved G3 and G4: the four plan documents above (T002, T003), `tasks.md` boxes only,
and **edits to other features' files** listed with reasons and passing tests in `implementation-notes.md` "Every other
feature's file changed" (F-005, F-006, F-016, F-017, F-043, F-048 contract and test files, shared web components, the
shell palette and header). Their own suites pass.

## 7. Agent self-check

- Rules followed: tests first (first failing runs recorded per task); one change per task with the plan's words; no human-owned
  file edited; no commit, push or branch by the agent (a separate process took `wip` snapshot commits); no new dependency;
  no connector set to live; `CALENDAR_MATCHING_SWITCHED_ON` is `false`; synthetic data only.
- Delegations (G09): the `implementer` role built T004–T082 in nine bounded batches, each given its tasks, files and checks;
  the coordinator re-ran the capture test files after the first two and the closing checks after the last, and read the
  RS-05 diff. A reviewer was not delegated (a builder never arranges its own review).
- The pack label was held at 2.14.0 by restoring the version-stamped files, not by changing any review check; the reviewed
  directory seed files are byte-identical to the approved ones (**Observed**, empty `git diff` against the G4 commit).
- Stop events: T020 and T002 are open (section 8). Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Review the code with the reading order in the notes, then:

1. **Run Spectral** for T002: `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/018-capture/contracts/capture-bff.openapi.yaml --ruleset .spectral.yaml`; record the 0-error result, and tick T002.
2. **Merge the base** (`chore/sdd-factory-setup` has moved on, with theme v3): then retake the pictures with `npm run test:e2e:shots-capture` and look at them. The pictures here are in the older theme.
3. **Raise the pack (T020)**: write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-021.yaml` and `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R11.yaml` after checking the two seeds are version-only; set pack 2.15.0 in the six places listed under "Pack version held at 2.14.0" in the notes; `npm run generate`; run the whole suite; tick T020.
4. Run `gitleaks detect --source . --config .gitleaks.toml --no-banner`, install the CI job from `pipeline/proposed/`, and do the sandbox checks in the hand-off note.
5. Re-approve the stale plan documents and the key-on-tick-doors change (item 1, section 5).

Recommendation: **approve G5 once items 1 to 3 are done**; the build itself matches the approved plan except where section 5 says so.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `specs/018-capture/plan.md` | G3-approved, then T003 | `425959970eeb` |
| `specs/018-capture/data-model.md` | G3-approved, then T003 | `06c4d69adbb6` |
| `specs/018-capture/tasks.md` | G4-approved, boxes ticked | `9eb5a223b106` |
| `specs/018-capture/test-strategy.md` | G3 pack revision 3, then T003 | `89732661a5f3` |
| `specs/018-capture/contracts/capture-screens-ui.md` | G3-approved, then T003 | `568a729363e8` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `prompts/implement-guardrails.md`, `prompts/author-self-check.md` | Unversioned | not hashed |

## 9. Update at the gate (coordinator, 9 Dec 2026, about 18:40; DLG-001)

Sections 1 to 8 were written before the convergence gate. What changed since, all **Observed** by the coordinator:

| Item | Result |
|---|---|
| T002 / T083, Spectral | 0 errors, 20 warnings (`operation-tags`); ticked |
| T077 / T085, gitleaks | no leaks on this branch's 66 commits; ticked |
| T020 / T084, pack | base merged (`28e30c66`); pack 2.15.0 (`2d681d98`); product owner records GEN-021 and GEN-009-R11 (`0881e697`, byte-identical seeds to F-021's); generate, validate, reconcile pass; `capture-pack` passes; ticked |
| T086 | `start-command` and `tls-web-dev-server` passed in the whole run (9,852 tests, 9,824 passed; the other five were the F-009 label, fixed, and the size budget) and again on their own after the second base merge; ticked |
| T087, first-load budget | owner decision "Raise budget, follow-up": 180,000 bytes gzip (CR-F018-08, ADR-F018-07); measured 174,097; follow-up FU-F018-01; ticked |
| Second base merge | `b56277fb` (owner palette and navy sidebar, design-system 0.5 to 0.9); clean; type-check, lint, size, design-token and theme contract tests pass (177) |
| Pictures | capture pictures retaken on the merged code (42 passed); the coordinator looked at CAP-03 (1440) and CAP-04 (390): navy sidebar, white top bar, orange primary action, phone layout intact |
| Architecture | F-052 keeps section 17; F-018 is section 18 |

Follow-ups recorded at this gate: **FU-F018-01** trim the first load before F-036 G4; **FU-F018-02** the "Capture inbox"
item does not look current in the navy sidebar on the inbox page (check the current-item style on a feature page).
