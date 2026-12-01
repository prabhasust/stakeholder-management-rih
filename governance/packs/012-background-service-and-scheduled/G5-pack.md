Ready for review

# G5 pack — F-012 Background Service and Scheduled Work — prepared by agent for human review

Approver: code owner (held by the product owner under WVR-001). All 98 tasks are ticked. Everything ran in simulated mode: no tenant, no live connector, no sandbox run, no deploy. The agent did not commit, push or open a pull request (implement guardrails): the workflow commits after this gate. Open questions for you are in section 5.

## 1. What you are approving

The change is the working tree of branch `sdd/F-012` against `main` (about 130 files, not yet committed). Key files and hashes:

| File | SHA-256 |
|---|---|
| `specs/012-background-service-and-scheduled/tasks.md` (ticks only) | `fbcd122761e5e7e6c714e4e8ed635822f02e5bfbf0b715b28b16501e7cf32556` |
| `specs/012-background-service-and-scheduled/implementation-notes.md` | `b7093ec15a8bb4b243f75f0f6028cc6ef348ed5316ef50c8ce8dba0787b02445` |
| `docs/architecture/architecture.md` (section F-012 checked and updated) | `202e669262bd3b50de904b753c7b867734422714a964f68017b5c697f6d92864` |

New code: `services/background/src/` (service), `connectors/power-automate/` (CON-09), `mocks/flows/` (flows mock), `contracts/background/` and `contracts/power-automate/` (byte copies of the approved contracts), `data/synthetic/` (flow runs, fault fixtures, answer key, pack version 1.1.0), `scripts/start-background-simulated.ts`, `tests/` (92 test files).
Small changes to existing files: `mocks/shared/persona.ts` (one persona added), `mocks/shared/status.ts` and `run-manager.ts` (a circular type import removed), `scripts/start-local.ts` (starts the flows mock too), `data/synthetic/*.ts` (generator), `package.json` (one script), and three existing tests extended.

**Read first:** the "How to read this change" section of `implementation-notes.md` (T096). It gives the reading order and two decisions worth a second look.

## 2. Summary in five lines

- A background service runs one synthetic test job on a schedule and by manual trigger, records every run with no person in it, retries without losing items, holds aside what keeps failing with one support alert, recovers after a stop, and tells hub users only.
- CON-09 (the flow connector) and the flows mock were built on the F-002 framework, sharing one contract file; the flows seed is rebuilt by script from six new flow-run items with two fault fixtures and an access plant.
- `main.ts` takes the caller verifier as a required argument and refuses to start in a client environment, or with no profile, on the mock-token verifier or the `simulation` rule (T-21).
- The stand-ins for F-004, F-006 and F-008 live in `tests/stand-ins/` and nothing under `services/` imports them.
- Open and not claimed as done: durable stores (DEC-F012-02), confirming the copied Power Automate interface (OI-02), the real request and time limits (DEC-F012-01), and every sandbox check (list in T090).

## 3. Trace coverage

`python3 governance/scripts/check_traceability.py --feature 012`: PASSED. No requirement without tasks, no task without trace IDs. Requirements covered by tests: FR-001 to FR-019, NFR-001 to NFR-004, SC-001 to SC-008; the NFR table with evidence labels is under T092 in the notes. Baseline IDs not carried, with reasons: T097.

## 4. Review results

No E-review has run on this code yet. Recommended before you decide: E06 (code), E03 (security: start-up refusal, trigger rule, audit), E05 (test adequacy), E12 (connector and mock), E13 (ring-fencing and privacy). E07 applies if you answer "declare js-yaml" below.

## 5. Assumptions and open questions

| Item | Owner |
|---|---|
| **Stale G3 at the start.** `check_gate.py --gate G4` reported G3 STALE for `plan.md` and `data-model.md` before any edit. The G4 approval note says those two files were approved as changed by tasks feedback 1, and their hashes matched the ones in `tasks.md`. I carried on on that basis and recorded it. This stage did not change either file. Re-approve G3 for those two files with this gate. | You |
| **`js-yaml` is used and not declared.** The contract check and the contract-shape validator read YAML with `js-yaml`, which comes with ESLint. It is used only from `tests/support/contract-shape.ts`. Declaring it needs an ADR and a G3 change request. Decide: declare it, or replace the YAML reading. | You |
| **`.dependency-cruiser.cjs` has no rule for `tests/stand-ins/`** (human-owned file). Add `product-code-never-imports-stand-ins`; until then two tests are the check. | You |
| **A secret scanner was not run** (none is set up in the repository). The F-001 foundation scan test passes. | You, or the pipeline |
| **Spectral was not run** (T001: no download at run time). Run it per `.spectral.yaml` before approving. | You, or the pipeline |
| **F-002 change.** `mocks/shared/status.ts` and `run-manager.ts` were changed to remove a circular type import that the dependency-cruiser test found (T064). No behaviour changed. | You, to accept |
| **Held-aside content condition (P20).** No business job may use hold-aside until DEC-F012-02 closes at F-011 G3. | Architect |
| **Tests that passed before their code** (so they show existing behaviour, not a new failure): T057, T065, parts of T067, T071, T080, and T085. Listed in the notes. | You, to judge |
| **ASSUMPTION:** a catalogue row marked `<confirm …>` records no location, so the residency check at registration does not refuse it (CON-13 refuses at F-008). | Architect |
| **ASSUMPTION:** a held-aside item whose failure came after the connector's own retries is not retried again by the runner. | Tech lead |

Alignment review (what is built, what is next, drift, ideas):
- **Built:** the first "no one waiting" slice: scheduled and manual runs, safe failure handling, an access rule that is the same on every surface, nothing sent outside.
- **Next:** F-011 (hosting and durable adapters, closes DEC-F012-02 and P20); F-004, F-006 and F-008 replace the stand-ins; F-036 runs the whole check.
- **Drift to watch:** the real token check is still a stand-in, so SC-008 is proved only in the test configuration. A held-aside item keeps content with no time limit until a durable home is approved.
- **Idea:** show a job's last run and any held-aside count on an administrator screen (F-010), using only the run history fields, so support sees trouble before an alert is needed.

## 6. Changes since last approval

G4 approved `tasks.md` (hash `c0d211e3b59c…`). It has since been changed by ticking boxes only; its hash is above. Plan documents `plan.md` and `data-model.md` are unchanged by this stage. `docs/architecture/architecture.md` section F-012 changed (T091).

## 7. Agent self-check

- Rules followed: A1, A4, A6; implement guardrails; one change per task in the working tree, **not committed** (the workflow commits); no human-owned file edited; no dependency added; synthetic data only; no secret in code.
- Checks run in this session (**Observed**): build, test (92 files, 256 tests), lint, type check, `npm test -- tests/security` (4 files, 17 tests), residency, Graph scopes, generate, validate, traceability: all passed. Spectral and a secret scanner: not run. Sandbox mode: not run.
- Test-first: each new behaviour's test was run and seen to fail before its code, except the cases listed in section 5 and in the notes.
- Self-check list for "Implement" (`prompts/author-self-check.md`) was run; it found a missing check that every job-control reply matches the contract (added) and a long function (split). Details: the notes, "Author self-check".
- Stop events: none. Injection suspects: none. Delegations: none.

## 8. Recommendation (the agent's, not a decision)

Approve with conditions: (1) re-approve G3 for `plan.md` and `data-model.md`; (2) decide on `js-yaml` and the `.dependency-cruiser.cjs` rule; (3) run Spectral and a secret scan before merge; (4) keep the P20 condition for hold-aside. Reject back to implement if the E03 review finds the start-up refusal incomplete.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/tasks.md` | G4-approved, ticked | `fbcd122761e5` |
| `specs/012-background-service-and-scheduled/implementation-notes.md` | this stage | `b7093ec15a8b` |
| `prompts/implement-guardrails.md` | Unversioned | not hashed |
| `prompts/author-self-check.md` | Unversioned | not hashed |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | template |
| `governance/templates/G5-change-review-gate-checklist.md` | 2.7.0 | template |
