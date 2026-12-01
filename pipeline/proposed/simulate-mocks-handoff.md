# Hand-off: the F-043 simulation job

**For:** the repository owner, who installs it (agents never write `.github/`).

## What the job does
`simulate-mocks.yml` runs `npm run scenario:samples -- --profile test-only-target`. It plays every file in
`tests/scenarios/samples/` (14 files: the 12 event types, one probe scenario and one proxy scenario) in fast timing mode,
against the test-only target and the test-only probe doors. It exits 1 if any sample is a `fail` or `incomplete`
(FR-018, SIM-ENV-06). It needs no secret, no tenant and no network beyond loopback. It prints the result, the report path
and the pack identifier for each sample, and nothing else (FR-034).

## Which profile gates a merge (decision PD-11, option A)
- **Now:** the `test-only-target` profile gates the merge. It is the only profile whose samples can all pass today,
  because no target mock has an intake yet (each arrives with its own feature: F-004, F-008, F-012, F-017, F-032, F-037).
- **Early warning, not gating:** the same samples with `--profile local` report `incomplete` until those features land.
  A person may add a second, non-gating job for it.
- **Later:** F-036 (pilot readiness) moves the gate to the `local` profile.

## Install
1. Copy `pipeline/proposed/simulate-mocks.yml` to `.github/workflows/simulate-mocks.yml`.
2. Add `simulate-mocks` to the required checks (`pipeline/proposed/required-checks.md` lists the others).

## Not part of this job
The 30-minute reference week (`npm run scenario:reference-week`, NFR-001) is opt-in and is not run in the pipeline.
