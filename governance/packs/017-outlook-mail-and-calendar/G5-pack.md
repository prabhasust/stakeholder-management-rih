# G5 pack — 017-outlook-mail-and-calendar — prepared by agent for human review

**Ready for review.** All 40 tasks are ticked. On 6 Dec 2026, convergence feedback 1 (`review/convergence-feedback-1.md`, `808d62318865`) recorded the product owner's decision "One bump, F-014 first", written by the coordinator under DLG-001 as the G10 answer to the converge stop note. That decision closed the last three tasks:
- **T016**: F-014 alone takes pack 2.6.0. F-017 keeps 2.5.0 on this branch, and the F-006 and F-009 pins are unchanged. pr feedback 1 then set F-017's version: 2.7.0, at the rebase on the merged F-014 (DEC-F017-14). Two named version tests fail on this branch until then: `all-seeds-pack-version`, and the `outlook-mock-seed` case "puts both Outlook seeds at the base's pack version raised by one minor version".
- **T039**: every check passes except those two version tests (**Observed**, §7). gitleaks is **not run** because it is not installed.
- **T040**: `check_traceability.py --stage implement` still fails on five IDs. F-017 records them and does not claim them: FS-CAP-06, -07, -09 and -10 are carried to F-018, and NFR-PRV-01 is Partial (§3).

**pr feedback 1** (`review/pr-feedback-1.md`, `fe0815199037`; 6 Dec 2026) is the written code gate decision the pr review's blocking finding asked for. F-017 takes pack **2.7.0**, set only when it is rebased on the merged F-014; the F-006 and F-009 pins move under **CR-F017-05** (`change-requests.md`, Proposed). This round stayed on 2.5.0 and did items (a) to (j) of the feedback (notes, "Code gate decision 1"). The two pack-version tests still fail on this branch, as item 4 accepts; the offline run now passes.

Simulated mode only. Nothing is committed by the agent, pushed or deployed. The builder's snapshot commits on `sdd/F-017` are the driver's, not this run's; they are squash-merged as `feat(F-017)` (pr feedback 1 item 4).

## 1. What you are approving

Code and documents as left in the worktree on branch `sdd/F-017` (last snapshot `565ffc7`; the later changes of the convergence and pr feedback rounds are uncommitted). The full list of new and changed files is `git diff --name-status 19b86a0` (F-017's starting commit): two connectors, two mocks, two gateways, the probe sub-doors, the generator extension, 39 `tests/*/outlook-*.test.ts` files and the shared files below.

| File | SHA-256 (12) |
|---|---|
| `specs/017-outlook-mail-and-calendar/tasks.md` (ticks only: 40 changed lines, all `[ ]` → `[X]`) | `67715f0d6509` |
| `specs/017-outlook-mail-and-calendar/implementation-notes.md` | `30bdee65d567` |
| `specs/017-outlook-mail-and-calendar/sandbox-handoff.md` | `22c0c8c4a08f` |
| `specs/017-outlook-mail-and-calendar/release-notes-draft.md` | `3f615d3efd4a` |
| `specs/017-outlook-mail-and-calendar/change-requests.md` (new: CR-F017-05, Proposed) | `1f26cbca35f0` |
| `specs/017-outlook-mail-and-calendar/traceability.md` | `9e3591cd78ed` |
| `connectors/outlook-mail/outlook-mail-connector.ts` | `dde0da78bebc` |
| `connectors/outlook-calendar/outlook-calendar-connector.ts` | `f4806e68c4b3` |
| `connectors/outlook-calendar/subscription-operations.ts` (new, pr feedback 1 item f) | `1796a9018d87` |
| `connectors/outlook-calendar/settings.ts` | `f7114239b128` |
| `mocks/outlook-mail/server.ts` | `a35ba89e773a` |
| `mocks/outlook-calendar/server.ts` | `9f374c7550b1` |
| `data/synthetic/mail-calendar-forms.ts` | `5b049c16eb68` |
| `data/synthetic/mail-forms.ts`, `calendar-forms.ts`, `outlook-seed-common.ts` (new, pr feedback 1 item e) | `f810aca97065`, `1df1dd9bc5c8`, `22ccf6ce4256` |
| `mocks/ring-fence-probe/door-registry.ts` (F-043, five sub-doors added) | `9f64ff5c9ed9` |
| `mocks/ring-fence-probe/outlook-door-run.ts` | `dbbb4ac12f1f` |
| `mocks/ring-fence-probe/probe.ts` (F-043, Outlook doors run after the document doors) | `236f53c1670f` |
| `scripts/local-system/system-definition.ts` (F-013, CR-F017-02) | `8939076abcfd` |

**Plan documents changed in implement, to re-approve here.** Each was asked for by an approved task or by the mid-build decisions.

| File | SHA-256 (12) | Why |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/plan.md` | `ef189b1e3dd4` | T002, T003 |
| `specs/017-outlook-mail-and-calendar/data-model.md` | `999def9f1a29` | T003 |
| `specs/017-outlook-mail-and-calendar/threat-model.md` | `339804c2f221` | T003 |
| `specs/017-outlook-mail-and-calendar/test-strategy.md` | `ee896220f738` | T003 |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-ports.md` | `c43f33d27c64` | T003; mid-build decision 1 (health) |
| `specs/017-outlook-mail-and-calendar/connector-specifications/CON-02.md`, `CON-03.md` | `4e655284dfa0`, `a8ee99e1f33f` | T037 (corrected against the code); decision 3a (lifetime setting) |
| `docs/architecture/architecture.md` | `1b45d9d91241` | T037: §10.4 S3, the engine has no cancel action |

`check_gate.py --feature 017 --gate G4` (**Observed**, this run): fails only with "G3: STALE" for `data-model.md`, `plan.md`, `threat-model.md` and `contracts/outlook-ports.md`. That is the expected staleness above (AGENTS.md, "Stale approvals"). `spec.md` is unchanged (`75e5dc642c22`); one wording change waits for the product owner (notes, "Pending spec changes").

## 2. Summary in five lines

1. CON-02 reads one saved message and its file attachments. CON-03 reads the user's own events and changes, and manages change subscriptions. Both act only as the signed-in user on `/me` paths, with no service identity and nothing stored.
2. Both run against two new Graph-copying mocks on loopback 3445 and 3446. These replace the generic `mock-SYS-002` and `mock-SYS-021` parts (ADR-F017-02) and take in the scenario engine's mail and meetings.
3. Each call has one request id from gateway to mock, one payload-free diagnostic, a per-user limiter before the breaker, and a real `health()`. Calendar bodies pass the data-class filter.
4. The generator adds the mail and calendar items, owners, privacy markings, plants and answer key. Five probe sub-doors show each item reachable by its owner and refused to others.
5. The offline run passes. The two pack-version tests fail on this branch until the rebase sets 2.7.0 (pr feedback 1 items 1 to 4).

## 3. Trace coverage

- Covered: every FR and NFR in the tasks' table. Every NFR row and threat row maps to a passing test (notes, "NFR verification and threat mapping (T039)"), except **C-02**, whose test T-PAR-01 a person runs in sandbox.
- Not covered by an F-017 test (`check_traceability.py --stage implement` **fails**, **Observed**):
  - FS-CAP-06, FS-CAP-07, FS-CAP-09 and FS-CAP-10 (F-018's capture items);
  - NFR-PRV-01 (privacy review).
  - None is claimed. FS-CAP-06, -07, -09 and -10 are **carried to F-018** (Capture). NFR-PRV-01 is **Partial**: it is a review, not a behaviour a test can show. `privacy-assessment.md` is drafted, and the compliance owner signs the review before pilot go-live. See notes, "Carried and partial IDs"; `release-notes-draft.md`; `sandbox-handoff.md`.
- Partial: NFR-002 headroom (F-036's, never marked passed); FS-CAP-03's 30-minute measure (F-018's).

## 4. Review results

- Independent pr review, pass 1 (`reviews/pr-review.md`, `6aad6da5a072`, E06 2.4.0): **1 blocking** finding (pack version and pins undecided), answered by pr feedback 1 items 1 to 3. Its "worth fixing" items are done (pr feedback 1 items c to i) or accepted at this gate (commit history, item 4; gitleaks and Spectral, item 5).
- The coordinator's mid-build review (`review/midbuild-decisions.md`, `a1a316dbddb5`).
- The agent did not arrange its own review (A1 rule 11).

The agent's own findings, for the reviewer:
- **The mid-build decisions were not applied when written.** This run found them unrecorded at T039 and applied every item then (notes, "Mid-build decisions applied").
  - Item 3a reversed a T037 document change: the subscription lifetime is the setting `data-model.md` already named, not a fixed constant.
  - Items 3f and 3g each fixed a real gap, shown by a test that failed first.
- **Ten existing test files and one test helper changed** to F-017's new outcome, with no assertion removed (notes: T015 line, D-5 to D-7, D-22, decision 3e, "Code gate decision 1"):
  - generator and seeds (T015): `tests/contract/access-answer-key.test.ts`, `tests/contract/seed-routing.test.ts` (also `schemaCheckFor`, pr feedback 1 item g), `tests/unit/f008-pack.test.ts`, `tests/unit/flows-seed-reconcile.test.ts`, `tests/unit/framework-pack-items.test.ts`, `tests/unit/generator-access-users.test.ts`;
  - seeds and version (T011): `tests/integration/mock-seed-loader.test.ts`, `tests/unit/all-seeds-pack-version.test.ts` (expected version now from data, pr feedback 1 item d);
  - started system (T019, D-22b): `tests/integration/local-start-simulation.test.ts` now expects `outlook-mail` and `outlook-calendar` as the ready parts for `sys-002` and `sys-021`; helper `tests/helpers/started-system.ts`.
  - F-001's `foundation-scan` read invented delta values in F-017's own tests as secrets (D-22a). Those test values were renamed; `foundation-scan` itself was not changed.
- **Load-timing failures:** some full runs fail tests outside F-017 that pass when run alone:
  - 2026-12-05: Bicep and proxy-log cases;
  - 2026-12-06 run 1: `use-shell-session` 429 case;
  - 2026-12-06 run 2: six `tests/infra/hosting-template-*` cases. Each takes about 4.2 s against the 5 s timeout.

  F-017 changes none of these tests or what they cover. **Inferred**: load timing. They are worth a look by the owners of the web shell and the hosting templates.
- **Files over 300 lines (RD-04):** after pr feedback 1 items e and f, two files exceed the target: `outlook-calendar-connector.ts` (502) and `mocks/outlook-calendar/server.ts` (414). `mail-calendar-forms.ts` is split into mail and calendar halves, and the subscription operations have their own file. Reasons are under "How to read this change".

## 5. Assumptions and open questions (owners)

| Item | Owner |
|---|---|
| **Pack version (decided, pr feedback 1 items 1 to 3)**: 2.7.0 at the rebase on the merged F-014. Before merge: rebase; `pack.json` 2.7.0 and CR-F017-05's three pins; `npm run generate`, `npm run validate` and `npm test` pass; the coordinator reviews the regenerated `sys-002`, `sys-021` and answer-key diff; the product owner records the `sys-001` version-only directory review (notes, "Code gate decision 1") | Coordinator; product owner (`sys-001` review, human-only) |
| CR-F017-05 (`change-requests.md`, **Proposed**): F-006 and F-009 pins to 2.7.0 at the rebase | A person re-approves at G5 |
| Spec wording, Story 1 scenario 8 (notes, "Pending spec changes") | Product owner |
| DEC-F017-23 lookup time limit 1,000 ms (**Proposal**) | Architect, before G5 |
| DEC-F017-10 subscription lifetime 4,230 minutes, DEC-F017-11 vendor facts, DEC-F017-20 delta-token lifetime ([Confirm]) | Architect, before sandbox |
| D-9 (mock `down` mode = 503 from a live listener) stays a **PROPOSAL** (mid-build decision 1) | Tech lead |
| ASSUMPTIONS D-14 to D-22 (notes, "Decisions taken by default"). D-21c's PROPOSAL is a second file attachment so both probe users try all five doors both ways. D-23 is superseded by pr feedback 1 item d | Tech lead; F-003 owner for D-21c |
| Open items carried (OI-F017-03, P5 lint, OI-01, OI-03, OI-04, OI-05, OI-07, OI-08, OI-09) | See `sandbox-handoff.md` |
| F-018 takes the gateway `reference` only from the validated token's `oid` (`sandbox-handoff.md` §5) | F-018 |

## 6. Changes since last approval

G4 approved the tasks. Since then:
- the implementation;
- the plan-document changes in §1;
- the mid-build decisions applied;
- on 6 Dec 2026, convergence feedback 1. T016, T039 and T040 are ticked, and the notes, release notes and sandbox hand-off record the decisions. No code, seed or contract changed in that round.
- on 6 Dec 2026, pr feedback 1 (items a to j). Code changed with no behaviour change: the generator split (`mail-forms.ts`, `calendar-forms.ts`, `outlook-seed-common.ts`) and the subscription operations file (`subscription-operations.ts`). Tests changed: the T-CAN-01 owner assertion, the version read from data, `schemaCheckFor`, and the offline run's version-case exclusion. New: `change-requests.md` (CR-F017-05). No seed, generated file, answer key or other feature's contract changed (`npm run generate` left them byte-identical).

`tasks.md` changed by ticks only.

## 7. Agent self-check

- **Rules:**
  - no commit, push or pull request by this run;
  - no human-owned file edited (only this pack under `governance/`);
  - no dependency added;
  - no test deleted, skipped or weakened (D-22 and decision 3e keep every assertion);
  - synthetic data only (`evo-sim.example`, `gov-sim.example`);
  - no Graph scope string in code (DEC-F017-17);
  - no connector set to `sandbox` or `live`.
- **Implement list** of `prompts/author-self-check.md` applied:
  - Counts come from the produced seeds (T-SEED-03).
  - Behaviour is followed to the caller's result: limiter, health, diagnostics, lifetime.
  - Each test failed first. Where one passed first, a mutation check or the reason is recorded (notes, "First failing run" and decision 3h).
  - Contract replies are validated with undeclared properties refused.
  - Live mode, non-Australian locations, http and service identities are refused.
  - `tasks.md` changed by ticks only.
- **Checks** (**Observed**, 2026-12-05 20:27–20:31):
  - passed: `npm run build`, `npm run lint`, `npm run type-check`, `check_residency.py` (12 unrecorded, OI-03), `check_graph_scopes.py`;
  - `npm test`: 625 files, 5,354 passed, 3 failed, all three the T016 version cases;
  - offline run: 313 passed, 1 failed (T016);
  - security scan (gitleaks): **not run**, because the command needs a permission this session lacks.
- **Continuation run** (**Observed**, 2026-12-05, after 20:32): build, lint and type check exit 0. Full `npm test`: 622 of 625 files pass, and the 3 that fail are the same T016 files. Residency and Graph scope checks pass. Traceability fails on the same five IDs. No code changed in this run; only the notes and this pack.
- **Resume run for convergence feedback 1** (**Observed**, 2026-12-06 11:34–11:49):
  - Passed: `npm run build`, `npm run lint`, `npm run type-check`, `check_residency.py` (12 unrecorded, OI-03) and `check_graph_scopes.py`.
  - `npm test` run 3: 625 files, 5,354 passed, 3 failed. The failures are the two named version tests and `outlook-offline`, whose child run failed only on the same version case. Runs 1 and 2 had extra failures outside F-017 that pass alone (§4).
  - `sha256 data/synthetic/seeds/sys-001.json` = `e325f29b242c…`, the reviewed GEN-010 seed.
  - Traceability fails on the five recorded IDs only.
  - gitleaks: **not run** (not installed).
  - `check_gate.py --gate G4`: only the expected four G3 STALE plan documents.
- **pr feedback 1 round** (**Observed**, 2026-12-06 11:55–12:12):
  - Passed: `npm run lint`, `npm run type-check`, `npm run build`, `npm run generate` (no tracked data file changed), `npm run validate`, `check_graph_scopes.py`, `check_residency.py` (12 unrecorded, OI-03). PATH could not be changed in this session, so the session's `python3` (a uv environment with PyYAML) ran both checks.
  - `npm test`: 625 files, 623 passed, 2 failed; 5,356 tests passed. The 2 are the accepted pack-version cases only. `outlook-offline` passes.
  - T-CAN-01 calendar owner assertion: a mutation (owner reads a copy the mock does not hold) made it fail; reverted.
  - `sha256 data/synthetic/seeds/sys-001.json` = `e325f29b242c…` (GEN-010).
  - gitleaks and Spectral: **not run** (not installed); a person runs them (pr feedback 1 item 5).
  - `check_gate.py --gate G4`: only the four G3 STALE plan documents that pr feedback 1 item 4 re-approves.
- Stop events: the 2026-12-05 T016 and converge stop notes are answered by convergence feedback 1. Injection suspects: none.
- Agent context file update (Spec Kit step) skipped: `AGENTS.md` and `CLAUDE.md` are not the agent's to write.

## 8. Recommendation (the agent's, not a decision)

Ready for review. Before approving G5:
1. Re-approve the four G3 plan documents and the port contract change (pr feedback 1 item 4).
2. Re-approve CR-F017-05 (`change-requests.md`).
3. Run gitleaks with `.gitleaks.toml`, and Spectral on the two Graph slices (pr feedback 1 item 5).
4. Arrange the independent review's second pass.

Before merge (pr feedback 1 item 3): F-014 merges first; then rebase F-017, set 2.7.0 with CR-F017-05's pins, run `npm run generate`, `npm run validate` and `npm test`, review the regenerated `sys-002`, `sys-021` and answer-key diff, and record the `sys-001` version-only directory review. After that, the two version tests are expected to pass.

After G5 is merged, run `/speckit-converge`, as the converge stop note's option 1 says.

## How to read this change

Start with "How to read this change" in `specs/017-outlook-mail-and-calendar/implementation-notes.md`, which gives a reading order of about 40 minutes: ports → mapping → connectors → mocks → generator → probe → tests. Then read "Mid-build decisions applied", "Decisions taken by default" (D-1 to D-23), "Blocked: T016" with "T016 decided", and "Carried and partial IDs" in the same file. `release-notes-draft.md` lists what a user and an operator see. `sandbox-handoff.md` lists what a person must run or decide before sandbox.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2, unchanged | `75e5dc642c22` |
| `specs/017-outlook-mail-and-calendar/tasks.md` | G4, boxes ticked | `67715f0d6509` |
| `specs/017-outlook-mail-and-calendar/review/midbuild-decisions.md` | coordinator, 5 December 2026 | `a1a316dbddb5` |
| `specs/017-outlook-mail-and-calendar/review/convergence-feedback-1.md` | coordinator for the product owner, 6 December 2026 | `808d62318865` |
| `governance/approvals/004-sign-in-with-entra/directory-review-GEN-010.yaml` | GEN-010 seed review (read, not changed) | seedSha256 `e325f29b242c` |
| `governance/approvals/017-outlook-mail-and-calendar/G4.yaml` | G4 | `65f0e52e4520` (read, not changed) |
| `specs/017-outlook-mail-and-calendar/review/pr-feedback-1.md` | coordinator under DLG-001, code gate decision 1, 6 December 2026 | `fe0815199037` |
| `specs/017-outlook-mail-and-calendar/reviews/pr-review.md` | independent pr review, pass 1 | `6aad6da5a072` |
| `specs/017-outlook-mail-and-calendar/change-requests.md` | CR-F017-05, Proposed | `1f26cbca35f0` |
| `specs/017-outlook-mail-and-calendar/implementation-notes.md` | this run | `30bdee65d567` |
