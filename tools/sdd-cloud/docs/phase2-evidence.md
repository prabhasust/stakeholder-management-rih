# sdd-cloud phase 2 evidence (T036)

**Needs input.** The builder's phase 2 tasks are done (part A). T036 is the owner's: one real
feature, from its spec stage to its pr gate, in the cloud (parts B and C). The results go in part
D. Then phase 2 stops for the owner's review; phase 3 waits for that decision.

## A. Builder: what phase 2 added (Observed, 9 Dec 2026, at `53f442ca`)

| Tasks | What | Where |
|---|---|---|
| T021, T022 | each stage's result classified (FR-29); exit 0 except for an infrastructure fault (FR-30); the run environment recorded and printed by `pull` (FR-57) | `sdd_cloud/outcome.py`, `job/entrypoint.py` |
| T023, T024 | one stage retry when the time left allows (FR-31); a second attempt never replaces a result (FR-32) | `job/entrypoint.py` |
| T025, T026 | `run --merge <branch> --on-conflict stop\|builder` (FR-33) | `sdd_cloud/merge_refs.py` |
| T027, T028 | the credential removed from log, audit and outcome; gitleaks and a search for the credential on the job's commits and state archive; a finding goes to `quarantine/` as `secret-found` (FR-34) | `sdd_cloud/redact.py` |
| T029, T030 | commit guard on the feature's worktree while the cloud holds it (FR-25) | `hooks/pre-commit`, `sdd_cloud/commit_guard.py` |
| T061, T062 | laptop-only scripts denied to the agent, listed as pending, printed by `pull` (FR-58; the list is empty since Q13) | `job/entrypoint.py`, `sdd_cloud/outcome.py` |
| T031, T032 | `decide` and `records`; in a Claude Code session only the coordinator within DLG-001 (FR-46 to FR-48) | `sdd_cloud/cli.py`, `sdd_cloud/agent_context.py` |
| T033, T034 | `audit`, `lease break`, `cancel`, `hold`, `release` (FR-21, FR-26, FR-52) | `sdd_cloud/audit_trail.py`, `sdd_cloud/lease_commands.py` |
| T035 | the light job `sdd-step-light`; a log bucket in Australia with a sink and an exclusion on `_Default` (FR-07, NFR-05, NFR-10) | `terraform/jobs.tf`, `terraform/logging.tf` |
| T071, T072 | `pictures check` at the pr gate, and the reminder in `pull` (NFR-14, Q13) | `sdd_cloud/pictures.py`, `sdd_cloud/png.py` |

Checks, run by the builder on the laptop: `pytest tools/sdd-cloud/tests` 305 passed, 9 skipped;
`compileall` clean; in a scratch copy of the tracked Terraform files, `terraform fmt -check`,
`validate` and `test` (20 runs) pass; `gitleaks dir tools/sdd-cloud` and `gitleaks git` on every
phase 2 commit (`f39c88d2..HEAD`) find nothing. Choices and sources: `implementation-notes.md`, "Phase 2".

**Not run by the builder:** the image build, `terraform plan` and `apply`, anything against the
real project, and T062's in-image check that an agent's call to a listed script is refused (only
Claude Code applies the rule, and it needs a credential; the list is empty).

## B. Owner: before the real feature

1. **Bring the module into the base branch.** The job runs the driver from the base branch it
   restores (ADR-SDDC-07), and the base branch is `chore/sdd-factory-setup` (`sdd-cloud.yaml`).
   The driver adapter (T010) and this module are only on `chore/sdd-cloud`, so merge it into
   `chore/sdd-factory-setup` before T036. A trial merge made without changing anything
   (`git merge-tree`, 9 Dec 2026, `210910b7` with `53f442ca`) found no conflict. With none of
   `SDD_AUDIT_FILE`, `SDD_CLOUD_JOB` and `SDD_RUN_ENVIRONMENT` set and no lease copy in
   `.sdd/cloud/leases/`, the adapter leaves the driver as it was (`tools/sdd.py`, the adapter's
   comment), so features run on the laptop are not affected. Merging is your decision; the builder
   never merges.
2. **Choose the log retention** and add it to `tools/sdd-cloud/terraform/owner.tfvars` (a new
   required value, T035): `log_retention_days = <days>`.
3. **Build the image** (from `/Users/karansai/code/srih-sdd-cloud`, as in phase 1):
   `uv run tools/sdd-cloud/sdd-cloud.py image build --dry-run`, then without `--dry-run`.
4. **Apply and check residency:** `terraform apply -var-file=owner.tfvars` in
   `tools/sdd-cloud/terraform`. Before you answer yes, the plan should show `sdd-step` **moved** to
   `google_cloud_run_v2_job.step["heavy"]`, `sdd-step-light` and the three logging resources (log
   bucket, sink, exclusion) **to add**, and **nothing to destroy**; if it shows anything else,
   answer no and tell the builder (the move is Inferred from Terraform's documentation until this
   plan). Then `terraform show -json > /tmp/sdd-cloud-show.json` and
   `python3 tests/check_locations.py /tmp/sdd-cloud-show.json`.
5. **Choose the feature:** one that is not running locally and that changes a screen, at `ready`
   (its spec stage comes next). Write its ID in part D.

The helper `.local/sdd-cloud-t036.sh` (git-ignored, like phase 1's probe script) runs steps 3 and 4
(`bash .local/sdd-cloud-t036.sh prepare`) and each stage of part C, and writes run IDs, times, pull
reports, tree hashes and `sdd status` to `.local/sdd-cloud-t036/results-<date>.txt`. It reads the
project and bucket from Terraform's outputs unless they are exported, and never writes them to the
results file.

## C. Owner: the feature, stage by stage

From the main checkout (`/Users/karansai/code/stakeholder-management-rih`), with
`SDD_CLOUD_PROJECT`, `SDD_CLOUD_BUCKET` and `SDD_APPROVER_GITHUB` exported. Phase 2 has no
dispatcher, so each queued run is started by hand on the job for its class (`light` runs on
`sdd-step-light`, `heavy` on `sdd-step`); the helper reads the class from the lease copy.

1. **Spec stage:** `bash /Users/karansai/code/srih-sdd-cloud/.local/sdd-cloud-t036.sh stage <F-NNN>`
   runs `sdd-cloud run`, the execution on the job for the run's class, then `sdd-cloud pull`.
2. **Each gate:** read the review pack, then decide with
   `uv run tools/sdd-cloud/sdd-cloud.py decide <F-NNN> approve <gate> --by "$SDD_APPROVER_GITHUB"`
   (or `reject <gate> -m "<feedback>"`). `decide` records the decision and queues the next stage.
   Then run the same `stage` command again: it takes the run `decide` queued.
3. Repeat 2 at the spec, plan, tasks and convergence gates until `pull` shows `awaiting pr`.
   `pull` then prints the pictures reminder.
4. **At the pr gate:** `uv run tools/sdd-cloud/sdd-cloud.py pictures check <F-NNN>`, then read
   `.sdd/review/<F-NNN>/pictures-check.md` and its sheets before you decide the pr gate (Q13).
5. Run no `sdd` stage command for this feature on the laptop between these steps (T036: "no local
   process ran the feature's stages").
6. **While a stage runs** (from an image built after the owner decision of 9 Dec), from another
   terminal with `SDD_FEATURE` set:
   - `bash /Users/karansai/code/srih-sdd-cloud/.local/sdd-cloud-t036.sh peek` prints the step,
     the tasks ticked and the minutes since the last change, and fetches the newest checkpoint.
   - `... logs --follow` prints the stage log from the `sdd-cloud` log bucket as it grows.
   - Neither changes a branch, the worktree or `.sdd`.

If a stage ends in anything but a gate, `pull` says so (`failed at …`, `stopped`, `usage-limit`,
`merge-conflict`, `secret-found`); record it in part D and tell the builder. A run that never
started can be given back with `sdd-cloud cancel <F-NNN>`, then `pull`.

## D. Results (to fill in)

Feature: `F-021`, chosen because: `<reason>`.

| Stage ending at its gate | Run ID | Job | Result | Execution time | Pull clean | Tree hash | Decision (command) |
|---|---|---|---|---|---|---|---|
| spec | | | | | | | |
| plan | | | | | | | |
| tasks | | | | | | | |
| convergence (implement and converge) | | | | | | | |
| pr | | | | | | | (decided after the pictures check) |

- Pictures check at the pr gate: `<n> of <m> pictures differ`; differences worth a note: `<list>`.
- Peak memory of the heavy executions (Cloud Run console, execution metrics): `<values>`.
- Anything that needed a laptop step or a fix: `<notes>`.

### T036 findings

**Finding 1 (9 Dec 2026): F-021's spec stage reached its gate in the cloud, but the job crashed
after it, twice, and nothing came back.**

- **Observed (coordinator, Cloud Run and the `sdd-cloud` log bucket):**
  - The owner ran `.local/sdd-cloud-t036.sh stage F-021` at 06:43: run
    `F-021-20261208T194353-33e9`, class light, execution `sdd-step-light-hv58x`.
  - gcloud reported the execution failed after 1693 s.
  - The logs show two attempts (19:59:04Z and 20:12:31Z). Each printed `F-021: awaiting spec`,
    then exited 1 in `stage_status` (`sdd status --json` exit 1).
  - `sdd-cloud pull` refused: the lease stayed `running`.
- **Cause:** the job receives other features' state without their worktree path, because that
  path names a laptop folder. The driver's `run_state` (`tools/sdd.py`) reads `s["worktree"]` for
  every started feature, so `sdd status` stopped with `KeyError: 'worktree'`.
  - Observed by the builder in a reproduction on the laptop.
  - Inferred for F-021, whose error output was not logged: F-018 was started on the laptop.
  - The phase 1 probe and the tests had no other started feature.
- **Why the stage ran twice:** the crash came before the job wrote its outcome, so it counted as
  an infrastructure fault, and Cloud Run's one retry ran the whole stage again.
- **Fix** (`dd5981f8` failing tests, `0d203a2f` fix; suite 309 passed, 9 skipped):
  - In the job, each other feature's state names a worktree folder that is not there, so the
    driver reads it as having no run state.
  - If the status still cannot be read, the job logs the call's error output and sends the work
    back as `failed at status check (...)`. It exits 0 and does not retry the stage.
  - The fix is in the job image, so it takes effect only after the image is rebuilt and applied.
- **Recovery (owner):**
  - Nothing of the stage is in the bucket: the job commits and uploads only after the status
    check (Inferred from the code). The `break` step lists the run's folder; expect only `input/`.
  - So: break the lease, rebuild and apply the image, then run the spec stage again:
    1. `bash .local/sdd-cloud-t036.sh break`, with `SDD_FEATURE=F-021`.
    2. `bash .local/sdd-cloud-t036.sh prepare`. The plan should only change the two jobs' image.
    3. `bash .local/sdd-cloud-t036.sh stage`.
- **Still open:** any other fault after a stage has run (an upload failure, say) still makes Cloud
  Run run the whole stage again (`implementation-notes.md`, "T036 finding").

**Finding 2 (9 Dec 2026): a `secret-found` result has no release path for a confirmed false
positive.**

- **Observed (coordinator and owner):** run `F-021-20261208T222720-f970` was held as
  `secret-found`. The finding was a 36-character UUID used as a test key in
  `tests/system/commitment-create.test.ts:178`; the owner judged it a false positive.
- `lease break` gives the feature back to the laptop as it was sent and drops the stage's work.
  So the owner fetched the quarantined bundle from `quarantine/<run-id>/` by hand.
- **Open:** a command to release a quarantined result after a person confirms the finding is not
  a secret (PROPOSAL: `sdd-cloud release-quarantine F-NNN --reason "..."`, which pulls the held
  outputs and records who released them and why). Not built; FR-34 has no release step, so this
  needs the owner's decision first.

**Finding 3 (9 Dec 2026): owner records and the helper's pull message.**

- `records: []` in `sdd-cloud.yaml`, so `sdd-cloud records` cannot place the seed review records.
  The destinations are the owner's to name (plan section 3); until then a record goes in by hand.
- The T036 helper stopped without logging why when `pull` refused. Fixed in
  `.local/sdd-cloud-t036.sh` on 9 Dec: a refusal's message now goes to the results file before
  the helper stops.

**Finding 4 (9 Dec 2026): a revise round ran without the product's packages.**

- **Observed (coordinator):**
  - F-021's pr-gate revise round ran as execution `sdd-step-c8v82` (run
    `F-021-20261209T112210-fa1b`, heavy, about 238 s) and made commit `af113fe56e`.
  - Its log: `node_modules` was missing, `npm install` needed approval, and `npm test` stopped at
    "vitest: not found". It changed one test line and stopped.
- **Cause (Inferred):** only the build loop's test command (`npm ci ...`) installed the packages.
  `workflows/sdd-revise.yml` has no step that runs it before its agent.
- **Owner decision (9 Dec, about 22:35, via the coordinator):** "Fix sdd-cloud, then re-run".
- **Fix (`9f128669` failing tests, `fca8b423` fix; suite 332 passed, 9 skipped):**
  - Before every revise round and every heavy stage, the job runs `npm ci` in the feature's
    worktree.
  - If that fails, no stage runs, and the result is `failed at package set-up (npm ci exited N)`.
  - It takes effect after the image is rebuilt and applied.
  - Details are in `implementation-notes.md`, "T036 finding 4".
- **Re-run (owner):** `prepare`, then send F-021's revise round again.
- **Open, for a person:** `prompts/apply-feedback.md` asks for `npx vitest run --changed`, but
  `npx` is not in the agent's allowed tools (Inferred from `agent.env` and
  `.claude/settings.json`).

### Owner decision, 9 Dec 2026: progress tracking before more cloud builds

The owner's words (coordinator session, about 18:00): "need to add this as a requirement to track
progress in cloud delegated feature builds".

- **Why:** F-021's implement stage (run `F-021-20261209T012751-a8c0`, execution `sdd-step-drccp`,
  heavy job, running since 01:28 UTC) showed nothing while it ran. There were no Cloud Logging
  lines for the execution, the run folder held only `input/`, and the lease had not changed since
  `running`. "How far has it got?" had no answer until the stage ended.
- **Decision:** FR-35 (a progress record while the stage runs) and FR-45 (`sdd-cloud peek`) are
  required before more cloud-delegated feature builds. T039, T041 and the part of T043 that reads
  Cloud Logging while a stage runs (FR-42) are built now, ahead of the rest of phase 3. The
  builder's notes record the order (`implementation-notes.md`, "Phase 3, pulled ahead");
  `tasks.md` and plan section 16 are unchanged.
- **The running F-021 job cannot gain this:** its image is fixed. Progress shows from the first
  execution after the owner rebuilds and applies the image.

T036 is verified when: every gate up to pr was reached and decided with `decide`; each `pull` was
clean; no local process ran the feature's stages; the cloud's pictures were compared with the
laptop's at the pr gate and each difference listed. **STOP for owner review.**

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `tools/sdd-cloud/docs/tasks.md` | `53f442ca` | `a584656a675b` |
| `tools/sdd-cloud/docs/plan.md` | `53f442ca` | `f17137b5d575` |
| `tools/sdd-cloud/implementation-notes.md` | `53f442ca` | `f80c976b3a73` |
