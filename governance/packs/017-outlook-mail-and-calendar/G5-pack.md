# G5 pack — 017-outlook-mail-and-calendar — prepared by agent for human review

**Needs input.** 37 of 40 tasks are built and ticked. Three stay open for reasons a person must settle:
- **T016** (pack version 2.6.0) is blocked: three approved contracts of F-006 and F-009 pin `2.5.0`. Mid-build decision 2 leaves the version to the coordinator at this gate.
- **T039**'s test is "all commands exit 0", and `npm test` cannot exit 0 until T016 is decided.
- **T040**'s test, `check_traceability.py --stage implement`, fails on five IDs F-017 does not close.

Simulated mode only. Nothing is committed by the agent, pushed or deployed. The builder's snapshot commits on `sdd/F-017` are the driver's, not this run's.

## 1. What you are approving

Code and documents as left in the worktree on branch `sdd/F-017` (last snapshot `93662b3`; this run's later changes are uncommitted). The full list of new and changed files is `git diff --name-status 19b86a0` (F-017's starting commit): two connectors, two mocks, two gateways, the probe sub-doors, the generator extension, 39 `tests/*/outlook-*.test.ts` files and the shared files below.

| File | SHA-256 (12) |
|---|---|
| `specs/017-outlook-mail-and-calendar/tasks.md` (ticks only: 37 changed lines, all `[ ]` → `[X]`) | `f2b13437d587` |
| `specs/017-outlook-mail-and-calendar/implementation-notes.md` | `6a0dfffcd0c4` |
| `specs/017-outlook-mail-and-calendar/sandbox-handoff.md` | `136a648a3f4e` |
| `specs/017-outlook-mail-and-calendar/release-notes-draft.md` | `34185657078b` |
| `specs/017-outlook-mail-and-calendar/traceability.md` | `9e3591cd78ed` |
| `connectors/outlook-mail/outlook-mail-connector.ts` | `dde0da78bebc` |
| `connectors/outlook-calendar/outlook-calendar-connector.ts` | `de6eb5e730d4` |
| `connectors/outlook-calendar/settings.ts` | `f7114239b128` |
| `mocks/outlook-mail/server.ts` | `a35ba89e773a` |
| `mocks/outlook-calendar/server.ts` | `9f374c7550b1` |
| `data/synthetic/mail-calendar-forms.ts` | `503958ca120c` |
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
5. Everything passes offline except the T016 version case.

## 3. Trace coverage

- Covered: every FR and NFR in the tasks' table. Every NFR row and threat row maps to a passing test (notes, "NFR verification and threat mapping (T039)"), except **C-02**, whose test T-PAR-01 a person runs in sandbox.
- Not covered by an F-017 test (`check_traceability.py --stage implement` **fails**, **Observed**):
  - FS-CAP-06, FS-CAP-07, FS-CAP-09 and FS-CAP-10 (F-018's capture items);
  - NFR-PRV-01 (privacy review).
  - All five are carried in `sandbox-handoff.md`.
- Partial: NFR-002 headroom (F-036's, never marked passed); FS-CAP-03's 30-minute measure (F-018's).

## 4. Review results

No independent E-review has been run on this pack. The agent did not arrange its own review (A1 rule 11). The coordinator's mid-build review (`review/midbuild-decisions.md`, `a1a316dbddb5`) is the only review so far.

The agent's own findings, for the reviewer:
- **The mid-build decisions were not applied when written.** This run found them unrecorded at T039 and applied every item then (notes, "Mid-build decisions applied").
  - Item 3a reversed a T037 document change: the subscription lifetime is the setting `data-model.md` already named, not a fixed constant.
  - Items 3f and 3g each fixed a real gap, shown by a test that failed first.
- **Two older tests changed** to F-017's new outcome, with no assertion removed (D-22):
  - F-001's `foundation-scan` read invented delta values as secrets. The test values were renamed; the scan was not changed.
  - F-043's `local-start-simulation` now expects `outlook-mail` and `outlook-calendar` as the ready parts for `sys-002` and `sys-021`.
- **Load-timing failures:** one full run had seven non-F-017 load-timing failures (Bicep and proxy-log cases). They pass alone and did not recur in the final run.
- **Files over 300 lines (RD-04):** three files exceed the target. Reasons, and a PROPOSAL to split one, are under "How to read this change".

## 5. Assumptions and open questions (owners)

| Item | Owner |
|---|---|
| **T016 / mid-build decision 2**: pack version 2.6.0 and the `2.5.0` pins in F-006's and F-009's contracts (notes, "Blocked: T016") | Coordinator and tech lead, with F-006's and F-009's owners (and F-014, F-019) |
| Spec wording, Story 1 scenario 8 (notes, "Pending spec changes") | Product owner |
| DEC-F017-23 lookup time limit 1,000 ms (**Proposal**) | Architect, before G5 |
| DEC-F017-10 subscription lifetime 4,230 minutes, DEC-F017-11 vendor facts, DEC-F017-20 delta-token lifetime ([Confirm]) | Architect, before sandbox |
| D-9 (mock `down` mode = 503 from a live listener) stays a **PROPOSAL** (mid-build decision 1) | Tech lead |
| ASSUMPTIONS D-14 to D-23 (notes, "Decisions taken by default"). D-21c's PROPOSAL is a second file attachment so both probe users try all five doors both ways. D-23 keeps the version read in the seed tests until T016 is decided | Tech lead; F-003 owner for D-21c |
| Open items carried (OI-F017-03, P5 lint, OI-01, OI-03, OI-04, OI-05, OI-07, OI-08, OI-09) | See `sandbox-handoff.md` |
| PROPOSAL: move the calendar subscription operations into their own file after G5 | Reviewer |

## 6. Changes since last approval

G4 approved the tasks. Since then: the implementation; the plan-document changes in §1; the mid-build decisions applied. `tasks.md` changed by ticks only.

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
- Stop events: none new (the T016 stop note stands). Injection suspects: none.
- Agent context file update (Spec Kit step) skipped: `AGENTS.md` and `CLAUDE.md` are not the agent's to write.

## 8. Recommendation (the agent's, not a decision)

Do not approve G5 yet:
1. Decide the pack version and the F-006 and F-009 pins (T016). Then run `npm run generate` and `npm run validate`, and re-run `npm test` to close T039.
2. Re-approve the four G3 plan documents and the port contract change.
3. Run gitleaks with `.gitleaks.toml`.
4. Arrange an independent review.

The rest of the change can be reviewed now.

## How to read this change

Start with "How to read this change" in `specs/017-outlook-mail-and-calendar/implementation-notes.md`, which gives a reading order of about 40 minutes: ports → mapping → connectors → mocks → generator → probe → tests. Then read "Mid-build decisions applied", "Decisions taken by default" (D-1 to D-23) and "Blocked: T016" in the same file. `release-notes-draft.md` lists what a user and an operator see. `sandbox-handoff.md` lists what a person must run or decide before sandbox.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2, unchanged | `75e5dc642c22` |
| `specs/017-outlook-mail-and-calendar/tasks.md` | G4, boxes ticked | `f2b13437d587` |
| `specs/017-outlook-mail-and-calendar/review/midbuild-decisions.md` | coordinator, 5 December 2026 | `a1a316dbddb5` |
| `governance/approvals/017-outlook-mail-and-calendar/G4.yaml` | G4 | `65f0e52e4520` (read, not changed) |
| `specs/017-outlook-mail-and-calendar/implementation-notes.md` | this run | `6a0dfffcd0c4` |
