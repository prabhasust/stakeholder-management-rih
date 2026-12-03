# G5 pack — 006-access-model — prepared by agent for human review

**Blocked**: 76 of 116 tasks are built and ticked (64 before this round, 12 in build round 5). What is still open is blocked, not skipped:
- **T035 and its chain** wait on the base merge (F-010, F-007) and the pack regeneration, which G4 note 5 forbids this run. The records mock carries no roles until T046. That also blocks the whole access-log reading side (T080, T081, T083, T084, T085, T087, T089), because RS-15's reviewer-only list needs the mock to know the reviewer.
- **The AM-16 restore** needs a decision (a source gap).

Everything built can be reviewed now.

## 0. Build round 6 addendum (2026-12-03)

**Blocked**, unchanged: still 76 of 116 ticked. The base is still not merged (**Observed**: latest merge `cc39da7`, pack 2.3.0).

- **T081 built, not ticked**: `tests/security/access-log-integrity.test.ts` (SHA-256 `0d68588a7a7f`). 58 of 59 cases pass (**Observed**). The one failing case is the service identity on the bound scope action, which the mock answers 404 until RS-14 (T074) exists. Fail-first was shown by a mutation check (store accepting a log change → 11 failures, reverted).
- Correction to the list above: T081 did not need the reviewer role. Only its bound action case waits on the T035 chain.
- New point for the reviewer (notes item 21): the backend has no route to change an entry, so the test expects 404 there; the 403 is the store's.
- Checks (**Observed**): `npm test` 3442 tests, 22 failed (round 5's 21 plus the T081 bound-action case); build, lint ✔; type-check: the one known fail-first error; residency, graph scopes ✔; traceability FAILED with the same six ids; scan not run (no command).
- Also changed: `implementation-notes.md` (`07d41c65d0b7`, "Build round 6"), `traceability.md` (`ff024a73d3c1`, regenerated). `tasks.md` unchanged (`1a46b8232912`).

## 1. What you are approving

Build round 5's changes. Hashes are SHA-256, first 12 characters (**Observed** with `shasum -a 256`, 2026-12-03). Nothing is committed: the coordinator commits (G4 note 6). Earlier rounds' files are in the round 4 pack and `implementation-notes.md`.

| File | SHA-256 |
|---|---|
| `services/background/src/domain/ports/access-decision-source.ts` (new port, port §6) | 5371dc1da4fa |
| `services/background/src/adapters/access-decision-source.ts` (new adapter) | cf8787d65c0a |
| `services/background/src/domain/trigger-policy.ts` (persons decided by F-006) | fbdc2690bdae |
| `services/background/src/domain/held-aside.ts` (send-back, discard decided by F-006) | bbfa2dd355ab |
| `services/background/src/domain/ports/caller-verifier.ts` (optional `groups`) | e1423e0235a7 |
| `services/background/src/main.ts` (option `access`) | 5fb83f41a8ff |
| `services/bff/src/access/refusal-log.ts` (optional `door`) | cfa26149613f |
| `data/synthetic/simulation-cast.ts`, `mocks/ring-fence-probe/door-registry.ts` (`background-service`) | e8efa4dbc014, ac8a5e211376 |
| `scripts/start-background-simulated.ts` (decision source, administrator groups) | 73c6b933ccde |
| `specs/006-access-model/test-strategy.md`, `threat-model.md` (T103; plan documents, re-approve here) | a4adb3f48e70, 25a6caf70b9c |
| `docs/architecture/architecture.md` (F-006 sequence 6, tests per sequence) | 0ed2a0442f7c |
| `docs/runbook-f006.md`, `docs/release-notes/F-006.md` (new drafts) | 4930955fa1ae, 3da83b9369c7 |
| `specs/006-access-model/tasks.md` (ticks only) | 1a46b8232912 |
| `specs/006-access-model/implementation-notes.md` | baaa32bfc3f2 |

**New tests**:
- `tests/unit/`: `background-access-decision`, `access-role-identifiers-usage`
- `tests/security/`: `access-one-decision`, `access-ring-fencing-pack` (with `ring-fencing-surfaces.ts`), `access-refusal-coverage`
- `tests/integration/access-offline` (with `vitest.access-offline.config.ts` and `tests/fixtures/offline/outbound-call.fixture.ts`)
- `tests/performance/access-decision-overhead`

**Changed tests and support**:
- `tests/support/background-harness.ts`, `tests/stand-ins/mock-token-caller-verifier.ts`, new `tests/support/seeded-access-settings.ts`
- `tests/integration/nothing-leaves.test.ts`: the port inventory gains the planned port (notes, item 20)

## 2. Summary in five lines

1. The background service decides manual trigger, send-back and discard with F-006's decision from the token's groups, not the caller kind. Only `hub_administrator` may take them, and refusals are logged with `door=background-service`. F-012's 77 background tests pass unchanged.
2. One decision: the BFF and the background service agree on all 44 answer-key job-action cases.
3. The ring-fencing pack lists 16 surfaces, each with its role rule. In the pack:
   - each team scope's users find no canary they may not see on any of the six record routes;
   - menu areas match the key;
   - only the requester ends their own elevation (nine roles refused with a logged 404).
4. Also built: refusal coverage (11 reasons), role identifiers and the new door, the offline run, the P-ACC-01 report, T103's two plan-document edits, the run book and release notes.
5. Checks (**Observed**):
   - pass: build, lint, residency, Graph scopes;
   - type-check: the one known fail-first error (T046);
   - tests: 3,383, of which 21 fail. These are the 20 known or blocked failures of round 4, plus T100's grant part, which fails only because of those;
   - traceability: 6 requirements without a test (was 11).

## 3. Trace coverage

**Observed** with `check_traceability.py --feature 006 --stage implement`:
- Every requirement has a task.
- 6 have no test: BRU-003 and FS-ACC-06 (carried by others, T111), FS-ACC-07 (T064, T068), FS-ACC-08 and FS-RPT-05 (T080), NFR-RF-05 (T083).

Ticked this round: T090, T091, T092, T094, T095, T096, T097, T099, T101, T103, T109, T110.

Built or written but open: T100, T104, T106, T107, T108, T111, T113, T114. The reason for each is in the notes ("Build round 5").

## 4. Review results

- No independent E-review was run in this round.
- The author self-check (implement list) found two gaps, now fixed:
  - T109 and T110 were recorded as ticked before they were;
  - F-012's port inventory test failed on the planned new port.
- No Critical or High finding is known.

## 5. Assumptions and open questions

| # | Item | Owner |
|---|---|---|
| 1 | **Needs input — AM-16 restore** (round 4): every restore is refused until a source for "the last valid version" is chosen | product owner, tech lead |
| 2 | **Base merge** (F-010, F-007) and the GEN-005 identity seed review, so T035, T045, T046 and their chain can run | coordinator, identity owner |
| 3 | `RS-14` used twice (F-008 table privileges, F-006 bound action) | tech lead |
| 4 | **Reviewer note**: a client environment must give the background service a decision source whose store reads as the caller. Without one, every person is refused (fail closed) | tech lead |
| 5 | **Reviewer note**: the adapter reuses the BFF's settings reader and refusal writer (`services/bff/src/access/`) to keep one settings read (R-02); no layering rule forbids it. The alternative is moving them to a package | architect |
| 6 | `ust_support_admin` appears in two test files as refusal fixtures; T111's search expects none | security lead |
| 7 | ADR-001 to ADR-006 still read "proposed"; accepting them is the architect's | architect |
| 8 | Door value `backend-for-frontend` vs F-008's `bff` registry (round 4), still open | security lead |
| 9 | Round 4 items 4–8 and the three other-feature schemas of round 3 remain open | as before |

## 6. Changes since last approval

G4 approved the tasks for a build round. Since then `tasks.md` has changed only by ticks (**Observed**: `git diff --word-diff=porcelain` shows only `[ ]` → `[X]`/`[x]`). G3 is stale only for:
- the six plan documents of round 4;
- this round's `test-strategy.md` and `threat-model.md` (T103, told by its task).

A person re-approves them at this gate.

## 7. Agent self-check

- No commit, push, branch or PR.
- No human-owned file edited. `AGENTS.md`'s agent-context step does not apply.
- No dependency added.
- No subagent.
- Fail-first evidence:
  - T090, T092 and T094 were observed failing first.
  - T099's fixtures show it reports a missing reason.
  - T091 was written after the adapter; that it would fail without it is Inferred.
  - T101 is a report with no pass/fail threshold.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Do not pass G5 yet. Instead:
1. Decide on the AM-16 restore and the RS-14 id.
2. Record the GEN-005 review and merge the base.
3. Run the next implement round from T035: T045 and T046, then the log reading side (T080 to T089), then the scope change (T064, T068, T074 to T078).

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/006-access-model/tasks.md` | this branch, ticks added | 1a46b8232912 |
| `specs/006-access-model/implementation-notes.md` | build round 5 | baaa32bfc3f2 |
| `specs/006-access-model/contracts/access-model-port.md` (§6) | G3 as re-approved | not re-hashed this round |
| `governance/approvals/006-access-model/G4.yaml` | build-round approval | not hashed (human-owned, read only) |
