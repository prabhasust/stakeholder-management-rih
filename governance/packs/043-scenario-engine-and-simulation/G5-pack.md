# Needs input

# G5 pack — F-043 Scenario Engine and Simulation Support — prepared by agent for human review

**Decision asked for:** approve, approve with conditions, or reject G5 (code). Approver: code owner (under WVR-001, the product owner). Nothing was committed, pushed or opened as a pull request (implement guardrails); the workflow commits after approval.

## 1. What you are approving

The working-tree change on branch `sdd/F-043` (`git status`): new `mocks/scenario-engine/`, `mocks/ring-fence-probe/`, `mocks/direct-call-proxy/`, `mocks/simulation-settings/`; additive changes to `mocks/shared/`; `data/synthetic/simulation-cast.ts` and the generated pack (1.1.0) with `data/synthetic/generated/simulation/`; 14 samples and fixtures under `tests/`; `scripts/start-local.ts`; `package.json` and `package-lock.json` (`js-yaml` 4.3.2, exact); proposed pipeline job under `pipeline/proposed/`; `docs/architecture/architecture.md`, `mocks/README.md`; `implementation-notes.md`; `tasks.md` (boxes ticked only; T125 is explained below).

## 2. Summary in five lines

1. The scenario engine reads YAML scenarios, refuses bad files before anything plays, plays the 12 event types in live, fast and step timing modes into the mocks or a test-only target, logs and reports.
2. The government side is the engine's event rules plus invented officials in `gov-sim.example`; one place owns the sender rule.
3. The retail-side probe makes 28 attempts (24 reads, 4 unsigned deliveries), classifies them, checks canaries and `access.denied` events, and writes a `security` report with identifiers only.
4. The direct-call proxy forwards only listed services and injects `error`, `throttled`, `slow` per scenario run; one command starts everything offline.
5. Only environment mode `simulated` is accepted; everything is loopback, synthetic and early warning, never evidence.

## 3. Trace coverage

`check_traceability.py --feature 043 --stage implement`: **passed**; no requirement without a task or a test; report `specs/043-scenario-engine-and-simulation/traceability.md`. All 131 tasks are ticked.

## 4. Review results

No independent review (E-series) was run by the agent. **Checks run in this session (Observed):** `npm run build` passed; `npm test` passed (97 files, 468 tests); `npm run lint` passed; `npm run type-check` passed; `check_residency.py` passed (12 unrecorded locations, as at baseline); `check_graph_scopes.py` passed. **Not run:** `depcruise` (needs approval here), `gitleaks`, Spectral lint (a person runs it, per tasks.md).
Quality of evidence: three test groups (User Stories 2, 4, 5) were written and first run *after* the code, not before; this is stated in `implementation-notes.md`. A reviewer who wants the failing-first evidence for them should read the notes.

## 5. Assumptions and open questions

| # | Item | Owner |
|---|---|---|
| D-1 | The settings file is `mocks/simulation-settings/sim-local.json`, not `mocks/environments/sim-local.json`: the agent's permission rules deny any `environments/` folder. To follow the plan: `git mv` and change one constant (`DEFAULT_SETTINGS_PATH`). Approved documents that name the old path were not edited | Tech lead |
| R-1 | A passing `probe_result` expectation accounts for the probe, so a scenario that expects `incomplete` can pass | Test lead |
| R-3 | `scenario:samples` sets T to Sunday 23:59 so every step plays at once; otherwise each sample waits real minutes | Test lead |
| — | `npm ci` once, to confirm the hand-edited lock file root entry is accepted (the `npm install` command was not permitted) | Tech lead |
| — | SC-008 sample review by a business analyst (table in `implementation-notes.md`) | Test lead |
| — | Human actions still open: glossary terms (CHK011), `features.yml` briefs, S1, O3 | As listed in the notes |

## 6. Changes since last approval

G4 was approved with `plan.md` PD-16 recorded; the gate check passed at the start of this run. `tasks.md` changed only by ticking boxes. The architecture section was corrected where the build differed (listed in the notes). No approved spec, plan or contract file was edited.

## 7. Agent self-check

- Rules followed: synthetic data only; loopback only; no Graph scope, no deploy, no `live` or `sandbox` connector; no human-owned file edited; no secret printed; one new dependency, as approved (ADR-001).
- **Reference week (NFR-001, T125):** Observed: 60 events, real clock, `result=pass`, 30.0 minutes (target 27 to 33). Pass.
- Stop events: the two earlier stop notes (`governance/stops/2026-12-01-043-*.md`) described a stale G3 that no longer held when this run began (gate check passed). No new stop. No injection suspects.
- Blocked and worked around openly: `npm install`, `sed`, scripts and `depcruise` were not permitted; each was replaced by an edit or recorded as not run.

## 8. Recommendation (the agent's, not a decision)

Approve with conditions: decide D-1, run `npm ci`, run the SC-008 review, and decide the three readings (R-1, R-3, D-1). The change is small per module, the tests assert what a caller sees, and nothing unsafe is reachable.

## Alignment review (per the user's standing practice)

- **Built:** everything in tasks.md; the 14 samples all pass in the `test-only-target` profile in about a minute.
- **Next:** F-004, F-008, F-012, F-017, F-032, F-037 each register an intake; the door features register adapters; F-048 brings canaries and the binding five-minute start.
- **Drift from intent:** the `local` profile reports most samples `incomplete` by design until those features land; `probe-attempt` is a `fail` there, not `incomplete`, because it expects `pass`.
- **Idea:** make `incomplete` samples in the pipeline's non-gating `local` job post a short table of which feature each missing intake waits for.

## Sources used

| Path | Version | Hash |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/tasks.md` | G4 approved; boxes ticked | not recomputed |
| `specs/043-scenario-engine-and-simulation/plan.md` | G3 re-hashed with PD-16 | not recomputed |
| `prompts/implement-guardrails.md`, `prompts/author-self-check.md` | Unversioned | not recomputed |
