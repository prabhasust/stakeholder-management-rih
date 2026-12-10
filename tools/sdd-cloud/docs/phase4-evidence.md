# sdd-cloud phase 4 evidence (T050)

**Needs input.** Draft mode (T048, T049) is built, tested in simulation and applied. Delegated
mode (T051, T052) is built and tested in simulation, and **not deployed**: the owner asked for it
to be built before the T050 review and deployed only after it ("Yes, build now", 10 Dec 2026).
T050 is the owner's: judge real drafts against the decisions the owner would make, then say
whether to deploy delegated mode.

**Do not run `prepare` before the verdict.** `sdd-cloud.yaml` on the base branch already says
`mode: delegated`, so the next image turns delegated mode on. The image applied at 12:42 only
drafts, whatever that setting says, so the T050 review runs on it. If an image is needed sooner
for another fix, commit `mode: draft` on the base branch first.

## A. Builder: what phase 4 adds (Observed, 10 Dec 2026)

| Tasks | What | Where |
|---|---|---|
| T048 | the coordinator's prompt: read the gate's review pack, the independent review and the gate pack; draft approve, reject with feedback, or a question for the owner; anything on DLG-001's `not_delegated` list goes to the owner | `prompts/coordinator-draft.md` |
| T049 | the dispatcher queues one draft per gate waiting in the cloud, for the features DLG-001 names; the `coordinate` job kind rebuilds the gate and runs Claude Code with Read, Grep and Glob only; `status`, `watch` and `sdd-cloud draft` give the exact `decide` command | `sdd_cloud/coordinate.py`, `sdd_cloud/dispatch.py`, `job/entrypoint.py`, `sdd_cloud/cli.py`, `sdd_cloud/monitoring.py` |
| T049 | the `sdd-coordinate` job and the dispatcher's right to start it | `terraform/jobs.tf`, `terraform/iam.tf` |
| T051 | failing tests: a draft instead of an approval after DLG-001 expires, for a feature it does not name, for a gate or change it does not delegate, and with blocking checks; otherwise an approval as `claude-coordinator`, logged, with the next stage queued | `tests/test_delegated.py` |
| T052 | delegated mode: after the draft, the same job approves through the driver, queues the next stage from the cloud state and logs the decision; `pull` adds the decision to `.sdd/coordinator/overnight-decisions.md`. No Terraform change | `sdd_cloud/delegated.py`, `job/entrypoint.py`, `sdd_cloud/cli.py`, `sdd_cloud/monitoring.py` |

Checks, run by the builder on the laptop on 10 Dec:
- `pytest tools/sdd-cloud/tests`: 392 passed, 9 skipped (draft mode); 414 passed, 9 skipped (with
  delegated mode);
- `pyflakes` on the files T052 changed: clean;
- `compileall`: clean;
- in a scratch copy of the tracked Terraform files, `terraform fmt -check`, `validate` and `test`
  (34 runs): pass;
- `gitleaks git` on the phase 4 commits and `gitleaks dir tools/sdd-cloud`: nothing found.

Choices and sources: `implementation-notes.md`, "Phase 4".

**Not run by the builder:** the image build, `terraform apply`, and Claude Code itself on a real
gate. The first real drafts are this review's input. Delegated mode has run only against the
folder bucket and the test driver.

## B. Owner: getting real drafts

1. Rebuild the image and apply (the first apply adds `sdd-coordinate` and one binding).
   - **Done 10 Dec 2026.**
     - The first build (12:25) failed: the image's ignore file did not send the prompt folder
       (fixed in `a7c5784d`).
     - The owner's second `prepare` built the image in 356 s and applied in 30 s, finishing at
       12:42. The owner reports that the plan matched (2 to add, 4 to change, 0 to destroy).
     - The residency check lists `google_cloud_run_v2_job.coordinate[0]` and
       `google_cloud_run_v2_job_iam_member.dispatch_launches_coordinate[0]` in
       australia-southeast1 (Observed in the helper's results file).
2. Send features that DLG-001 names to their next gate through the queue (`sdd-cloud run --ready`,
   or `sdd-cloud decide` after a gate). Features the T036 helper started get no drafts: the helper
   pulls them back at once, so their gate never waits in the cloud.
3. Within about 10 minutes of a gate, `sdd-cloud status` shows the draft's `decide` command, and
   `sdd-cloud draft F-NNN <gate>` prints the draft.

## C. Owner: drafts against your own decisions

Decide each gate yourself first, then read the draft.

| Feature | Gate | Draft's decision | Your decision | Same? | What the draft missed or got wrong |
|---|---|---|---|---|---|
| | | | | | |
| | | | | | |
| | | | | | |

## D. Owner's verdict

- Deploy delegated mode (T051, T052, built): yes / no / after these changes:
- Changes to the prompt or the rules first:
- Decided by, and date:

## Sources used

| Path | Version |
|---|---|
| `tools/sdd-cloud/docs/spec.md` (FR-49, FR-50, Q8) | as on `chore/sdd-cloud` |
| `tools/sdd-cloud/docs/plan.md` (sections 12, 13) | as on `chore/sdd-cloud` |
| `governance/decisions/agent-delegation.yaml` (DLG-001) | as on the base branch, which the job reads from the run |
