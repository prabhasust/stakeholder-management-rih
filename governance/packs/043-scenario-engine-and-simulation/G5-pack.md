# Needs input

# G5 pack — F-043 Scenario Engine and Simulation Support — prepared by agent for human review

**Decision asked for:** approve, approve with conditions, or reject G5 (code). Approver: code owner (under WVR-001, the product owner). Nothing was committed, pushed or opened as a pull request (implement guardrails); the workflow commits after approval.

## 1. What you are approving

The working-tree change on branch `sdd/F-043` (`git status`): new `mocks/scenario-engine/`, `mocks/ring-fence-probe/`, `mocks/direct-call-proxy/`, `mocks/simulation-settings/`; additive changes to `mocks/shared/`; `data/synthetic/simulation-cast.ts`, re-fitted onto F-048's generator, and the regenerated pack (`srih-local-pack` 2.1.0) with `data/synthetic/generated/simulation/`; the merge of the base branch (F-012 and F-048) resolved in `package.json`, `scripts/start-local.ts` and `docs/architecture/architecture.md`; `mocks/shared/parse-yaml.ts` in place of `js-yaml`; 14 samples and fixtures under `tests/`; `package.json` and `package-lock.json` (no `js-yaml`); proposed pipeline job under `pipeline/proposed/`; `docs/architecture/architecture.md`, `mocks/README.md`; `implementation-notes.md`; `tasks.md` (boxes ticked only; T125 is explained below).

## 2. Summary in five lines

1. The scenario engine reads YAML scenarios, refuses bad files before anything plays, plays the 12 event types in live, fast and step timing modes into the mocks or a test-only target, logs and reports.
2. The government side is the engine's event rules plus invented officials in `gov-sim.example`; one place owns the sender rule.
3. The retail-side probe makes 28 attempts (24 reads, 4 unsigned deliveries), classifies them, checks canaries and `access.denied` events, and writes a `security` report with identifiers only.
4. The direct-call proxy forwards only listed services and injects `error`, `throttled`, `slow` per scenario run; one command starts everything offline.
5. Only environment mode `simulated` is accepted; everything is loopback, synthetic and early warning, never evidence.

## 3. Trace coverage

`check_traceability.py --feature 043 --stage implement`: **passed**; no requirement without a task or a test; report `specs/043-scenario-engine-and-simulation/traceability.md`. Tasks T001 to T134 are ticked (T132 to T134 closed by pr feedback 1 decisions 1, 3 and 4); **T135 and T136 stay open for a person**. `check_traceability.py` was **not re-run** in this session.

## 4. Review results

No independent review (E-series) was run by the agent. **Checks run in this session (Observed):** `npm ci` passed; `npm run build` passed; `npm run lint` passed; `npm run type-check` passed; `npm test` passed (178 files, 851 tests, including F-012's and F-048's); `npm run generate`, `npm run validate` and `npm run reconcile` passed; `check_residency.py` passed (0 region problems, 12 unrecorded locations, as at baseline); `check_graph_scopes.py` passed (0 problems). `tests/security/mock-boundary.test.ts` T-13 ran dependency-cruiser with zero violations. **Not run:** `npx depcruise` as a command, `gitleaks` (the secret scan) and the Spectral lint of the contract files (the contract check): these stay open for a person (T135). The reference-week run (30 minutes, T125) was not repeated; its earlier result stands for the scenario as it was.
Quality of evidence: three test groups (User Stories 2, 4, 5) were written and first run *after* the code, not before; fail-first evidence for them is **Inferred** (T136, open for a person); this is stated in `implementation-notes.md`.
**Probe result (pr feedback 1, decision 1):** a probe `fail` or `incomplete` always stops a run passing, whatever a scenario expects (CR-F043-03). The 14 of 14 sample result holds on the test-only target. The probe attempt does not pass on the local profile until the door features build their refusals.

## 5. Assumptions and open questions

| # | Item | Owner |
|---|---|---|
| D-1 | Closed: the settings file stays at `mocks/simulation-settings/sim-local.json`; the plan, data model, quickstart and tasks name it (CR-F043-05) | Done |
| R-1 | Closed: the exemption is withdrawn (CR-F043-03) | Done |
| R-3 | Closed: the two simulated-today scripts are accepted and in the quickstart (CR-F043-06) | Done |
| T135 | Open for a person: import-rule command, secret scan and contract (Spectral) check were not run | Tech lead, security lead |
| T136 | Open for a person: fail-first evidence for US2, US4, US5 and T119 is inferred | Test lead |
| — | `npm ci` is answered: it passed in this session | Done |
| — | The cast's names now come from F-048's name lists and are screened against the test list only; a client showcase still needs the supplied-list build | Compliance owner |
| — | SC-008 sample review by a business analyst (table in `implementation-notes.md`) | Test lead |
| — | Human actions still open: glossary terms (CHK011), `features.yml` briefs, S1, O3 | As listed in the notes |

## 6. Changes since last approval

At pr feedback 1 the base branch (F-012, F-048) was merged by a person and its conflicts resolved here; F-048's design won. Changed files outside code, each listed in `implementation-notes.md` and `change-requests.md` (CR-F043-03 to 07): `plan.md`, `data-model.md`, `quickstart.md`, `tasks.md` (path text of T013 and T028; T132 to T134 ticked), `architecture/ADR-001-js-yaml-for-scenario-files.md` (change to `yaml`), `contracts/simulation-settings.schema.json` (title) and `contracts/simulation-cast.schema.json` (`packId` is `srih-local-pack`). **Stale approvals to re-approve with this gate:** G3 (plan documents and contracts above) and G4 (`tasks.md`).

## 7. Agent self-check

- Rules followed: synthetic data only; loopback only; no Graph scope, no deploy, no `live` or `sandbox` connector; no human-owned file edited; no secret printed; no new dependency (`js-yaml` removed, the declared `yaml` used; ADR-001 amended).
- **Reference week (NFR-001, T125):** Observed in the earlier implement session: 60 events, real clock, `result=pass`, 30.0 minutes (target 27 to 33). Not re-run in this session (it takes 30 minutes); the reference-week test that validates the file passed.
- Stop events: the two earlier stop notes (`governance/stops/2026-12-01-043-*.md`) described a stale G3 that no longer held when this run began (gate check passed). No new stop. No injection suspects.
- Blocked and worked around openly: `npm install`, `sed`, scripts and `depcruise` were not permitted; each was replaced by an edit or recorded as not run.

## 8. Recommendation (the agent's, not a decision)

Approve with conditions: run the SC-008 review and the open T135 and T136 checks (import-rule command, secret scan, contract lint, fail-first evidence); D-1, R-1, R-3 and `npm ci` are closed. The change is small per module, the tests assert what a caller sees, and nothing unsafe is reachable.

## Alignment review (per the user's standing practice)

- **Built:** everything in tasks.md; the 14 samples all pass in the `test-only-target` profile in about a minute.
- **Next:** F-004, F-008, F-012, F-017, F-032, F-037 each register an intake; the door features register adapters; F-048 brings canaries and the binding five-minute start.
- **Drift from intent:** the `local` profile reports most samples `incomplete` by design until those features land; the probe attempt does not pass there until the door features build their refusals (the probe is `incomplete`, and a probe `incomplete` or `fail` never gives a passing run).
- **Idea:** make `incomplete` samples in the pipeline's non-gating `local` job post a short table of which feature each missing intake waits for.

## Sources used

| Path | Version | Hash |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/tasks.md` | G4 approved; boxes ticked | not recomputed |
| `specs/043-scenario-engine-and-simulation/plan.md` | G3 re-hashed with PD-16 | not recomputed |
| `prompts/implement-guardrails.md`, `prompts/author-self-check.md` | Unversioned | not recomputed |
