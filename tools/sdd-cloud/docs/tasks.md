# sdd-cloud: tasks

**Needs input.** Ordered, small, test-first tasks for the module in [`spec.md`](spec.md) and
[`plan.md`](plan.md), with the owner's answers of 8 December 2026 applied. Nothing here starts until
the owner has signed ADR-SDDC-16 (01 to 15 are accepted; see [`adr/`](adr/README.md)) and said to
start. Spec Q13 is decided at the phase 1 stop, from the T020 screenshot comparison.

**Size:** 62 tasks in six phases. T059 to T062 were added after the first draft; they sit in their
phases out of number order, so that earlier references to task numbers stay valid. Phase 1 (T001 to T020) proves one real stage round trip and ends
with a **STOP** for the owner. Each later phase also ends with a STOP. No phase starts before the
owner accepts the one before it.

**How each task is written:** `T### [ID] what to do. — files — verified by`. A task that changes
behaviour comes after a task that writes its failing test; the test must fail before the code
makes it pass. One task is one commit, with the message `T### [FR-##] short summary`.
Tasks marked **(owner)** are run by the product owner (cloud changes, secret values, real runs);
the builder prepares the commands and the evidence file.

**Checks before a task is called done** (the five checks of `AGENTS.md`, for this module):

| Check | Command |
|---|---|
| build | `python3 -m compileall -q tools/sdd-cloud` and, for image tasks, `docker build -f tools/sdd-cloud/image/Dockerfile .` |
| test | `uv run --with pytest pytest tools/sdd-cloud/tests` and, for Terraform tasks, `terraform -chdir=tools/sdd-cloud/terraform test` |
| lint | `terraform -chdir=tools/sdd-cloud/terraform fmt -check -recursive` (no new Python lint tool: plan section 15) |
| type check | `terraform -chdir=tools/sdd-cloud/terraform validate` (after `init -backend=false`); none for Python |
| security scan | `gitleaks dir tools/sdd-cloud` and `gitleaks git` on the task's commit |

**Rules for every task:** follow `governance/standards/code-readability-standard.md` (the
`readable-code` skill); never edit a human-owned file; never run `terraform apply`, a deploy or a
push; no real data, only synthetic fixtures; never use a bypass permission mode; write anything
that is not a ticked box in `implementation-notes.md`.

---

## Phase 0: owner decisions (no code)

The owner answered spec Q1 to Q14 on 8 December 2026 (spec section 9). State of phase 0:

- **Done:** ADR-SDDC-01 to 15 accepted by the owner on 8 Dec 2026 (text at `1715b684`). The Google
  Cloud project and billing are ready (owner, 8 Dec 2026: "project is ready"); their IDs stay in the
  owner's own variables file, not in this repository (Q3). Q14 is decided (Playwright's Chromium,
  D16).
- **Before T001:** the owner signs ADR-SDDC-16 (Q14, written after the others were signed), and
  says to start.
- **The owner's to manage, not a blocker:** the $25 budget alert (Q3; "do not worry about budget
  yet, I will manage"). Note: nothing is spent before T020, when the owner first applies the
  Terraform, so the owner may want the alert in place by then. The owner decides.
- **Before T051 (phase 4b) only:** the owner extends DLG-001 in the human-owned
  `governance/decisions/agent-delegation.yaml` (Q8).
- **At the phase 1 stop:** Q13, decided from the T020 screenshot comparison; until then the
  screenshot scripts run on the laptop.

None of these are tasks for the builder. The build
folder the path guard accepts is done: the worktree `../srih-sdd-cloud` on branch `chore/sdd-cloud`
(plan risk K1).

## Phase 1: prove one real stage round trip (T001 to T020)

- [ ] T001 [FR-53] Write the failing tests for reading `sdd-cloud.yaml`: every key in plan section 3 is read; a missing required key, an unknown key, a stage in both classes, and a region-free file are refused with a plain message; defaults apply where the plan gives one. — `tools/sdd-cloud/tests/test_config.py`, `tools/sdd-cloud/tests/fixtures/sdd-cloud.*.yaml` — verified by: the tests fail (no module yet)
- [ ] T002 [FR-53] Build `config.py` and write this repository's `sdd-cloud.yaml` at the repository root with the plan's values; the `records` destinations stay as placeholders until the owner names them. — `tools/sdd-cloud/sdd_cloud/config.py`, `sdd-cloud.yaml` — verified by: T001 passes
- [ ] T003 [FR-13, FR-14, FR-19, FR-20, FR-22] Write the failing tests for manifests and git work on temporary repositories with real git: every file hashed; a changed byte is caught; the manifest is written last; the `wip` commit takes tracked and untracked changes but not `snapshot_exclude` paths and lists the files in its message; a bundle holds the feature and base branches; fetch into `refs/remotes/cloud/<id>`; fast-forward refused when the local branch moved or the worktree is dirty; tree hash equal after a round trip. — `tools/sdd-cloud/tests/test_manifest.py`, `tools/sdd-cloud/tests/test_gitops.py` — verified by: the tests fail
- [ ] T004 [FR-01, FR-02, FR-03, FR-04, FR-05] Write `image/self-test.sh` first (it fails with no image). Then write the Dockerfile with the pins of plan section 11, the regional `cloudbuild.yaml`, and the non-root user. Choose the Claude Code install method (a pinned release checked against its published checksum; never a piped shell script) and confirm on the Claude Code environment-variable page the names that turn off auto-update and non-essential traffic; record both, with the page address, in `implementation-notes.md`. — `tools/sdd-cloud/image/Dockerfile`, `image/cloudbuild.yaml`, `image/self-test.sh`, `tools/sdd-cloud/implementation-notes.md` — verified by: `docker build` succeeds; `self-test.sh` in the image prints every pinned version, shows a non-root user, passes `python3 governance/scripts/test_hooks.py`, finds no Claude credential variable, shows Roboto as the default sans-serif font (`fc-match sans-serif`; spec R15, Q13), prints the Playwright Chromium version, shows no Google Chrome installed and `SRIH_BROWSER_CHANNEL` not set (spec Q14, D16), and `gitleaks dir /` on the image finds nothing
- [ ] T005 [FR-13, FR-14, FR-19, FR-20, FR-22] Build `manifest.py` and `gitops.py`. — `tools/sdd-cloud/sdd_cloud/manifest.py`, `sdd_cloud/gitops.py` — verified by: T003 passes
- [ ] T006 [FR-16, FR-17] Write the failing tests for the state archive: the files of plan section 5.3 are packed; context state files go to the job but are never unpacked back on the laptop; `worktree` is rewritten each way; the git-ignored worktree files come back byte for byte; an archive with a path outside the expected folders is refused. Also confirm on the Cloud Run container contract page the variables that name the execution and the attempt (spec ASSUMPTION A3) and record them in `implementation-notes.md`. — `tools/sdd-cloud/tests/test_state_archive.py`, `implementation-notes.md` — verified by: the tests fail; the variable names are recorded with the page address
- [ ] T007 [FR-16, FR-17] Build `state_archive.py`. — `tools/sdd-cloud/sdd_cloud/state_archive.py` — verified by: T006 passes
- [ ] T008 [FR-07, FR-09, FR-10, FR-12, NFR-02, NFR-05] Check the current Google Cloud documentation and record, with page addresses, in `tools/sdd-cloud/docs/verification-notes.md`: the permission names to run a job with overrides, and whether the caller needs `actAs` on the job's service account; whether a job can be created referencing a secret that has no version (plan risk K9); the location of Cloud Logging's `_Default` bucket and how to route logs to a regional bucket; Cloud Build's default source-staging and log buckets and how to keep them in Australia; Cloud Scheduler support for `australia-southeast1`; the address of the Cloud Storage volume mounts page that ADR-SDDC-01 relies on. No code. — `tools/sdd-cloud/docs/verification-notes.md` — verified by: each item has a page address or is marked "not found"
- [ ] T009 [FR-21, FR-25, FR-28, FR-57] Write the failing driver adapter tests (plan section 9, A1 to A6; A6: with `SDD_RUN_ENVIRONMENT` set, the pack states it in its header and, in a pr pack, above the verification log; without it, the pack text is exactly today's) with a temporary `SDD_HOME`, a one-feature `SDD_MANIFEST` and a stub `specify` on `PATH`: `SDD_AUDIT_FILE` receives the audit lines; with `SDD_CLOUD_JOB=1`, `reconcile()` and `entry_checks_due()` do nothing; a lease copy makes `status_of` return `cloud`, makes `approve`, `retry`, `merge`, `advance` and `start` refuse through their status checks, and makes `reject`, `reset`, `rebind` and `mark-merged` refuse with the `sdd-cloud pull` message; with no lease copy every result equals today's. — `tools/sdd-cloud/tests/test_driver_adapter.py` — verified by: the tests fail
- [ ] T010 [FR-21, FR-25, FR-28, FR-57] Make the adapter change in `tools/sdd.py`: A1 to A6, about 25 lines, each with a comment that names this plan. Nothing else in the driver changes. — `tools/sdd.py` — verified by: T009 passes; `git diff --stat tools/sdd.py` shows only these lines; `uv run tools/sdd.py validate` in a temporary clone prints the same as before
- [ ] T011 [FR-23, FR-24, FR-54] Write the failing tests for the lease and the object store interface: the moves of plan section 5.2 and no others; create refused when a lease exists; every change refused when the generation moved; the lease is `held`, not deleted, when a job ends. One shared contract test suite for `ObjectStore` (create-only, compare-and-swap, list by prefix, read, delete) runs against the folder backend now and against Google Cloud Storage in T019. — `tools/sdd-cloud/tests/test_lease.py`, `tools/sdd-cloud/tests/contract_object_store.py` — verified by: the tests fail
- [ ] T012 [FR-23, FR-24, FR-54] Build `backends/base.py` (`ObjectStore`, `JobRunner`, `EventBus`), `backends/localfs.py`, and `lease.py`. — `tools/sdd-cloud/sdd_cloud/backends/base.py`, `backends/localfs.py`, `sdd_cloud/lease.py` — verified by: T011 passes
- [ ] T013 [FR-07, FR-09, FR-10, FR-11, FR-12, NFR-05] Write the failing Terraform tests with a mock Google provider: a region outside Australia is refused; no `google_secret_manager_secret_version` exists; `max_retries` is 1; the image is set by digest; the bucket is single-region in Australia with public access prevention and versioning; every resource that takes a location has one. Also write the post-apply residency check that lists each created resource's location and fails on anything outside `australia-*`. — `tools/sdd-cloud/terraform/tests/phase1.tftest.hcl`, `tools/sdd-cloud/terraform/tests/check_locations.py` — verified by: `terraform test` fails (no configuration yet)
- [ ] T014 [FR-06, FR-07, FR-08, FR-09, FR-10, FR-11, FR-12] Write the phase 1 Terraform: provider pins and lock file, validated variables, APIs, Artifact Registry repository, state bucket with lifecycle, the credential secret without a version, the `sdd-agent` service account with resource-level bindings, the `sdd-step` job, outputs, `examples/owner.tfvars.example` with placeholders only, and a `.gitignore` that keeps the owner's own `*.tfvars` (project and billing values, spec Q3) out of git. — `tools/sdd-cloud/terraform/{versions,variables,apis,registry,storage,secrets,iam,jobs,outputs}.tf`, `.terraform.lock.hcl`, `examples/owner.tfvars.example`, `tools/sdd-cloud/terraform/.gitignore` — verified by: T013 passes; `fmt -check` and `validate` pass; `git check-ignore` lists `owner.tfvars`
- [ ] T015 [FR-27] Write the failing tests for choosing the action and the class from `sdd status --json` fixtures: `ready` → `start`, `approved` and `rejected` → `advance`, `failed` → `retry`; `awaiting`, `done`, `closed`, `cloud` and a running local process are refused with the reason; the class follows `stage_classes` for every gate. — `tools/sdd-cloud/tests/test_actions.py`, `tests/fixtures/status-*.json` — verified by: the tests fail
- [ ] T016 [FR-27] Build `actions.py`. — `tools/sdd-cloud/sdd_cloud/actions.py` — verified by: T015 passes
- [ ] T017 [FR-13, FR-14, FR-15, FR-17, FR-18, FR-19, FR-27, SC-01] Write the failing round-trip test with the folder backend and a stub agent: `run` refuses a dirty main checkout under `driver_inputs`, commits the worktree, uploads, takes the lease; the entrypoint (plan section 6 steps 1 to 5, 8, 11, 13 to 15) restores, runs the stub stage, commits, uploads, writes the result once and leaves the lease `held`; `pull` fast-forwards, restores state and log, stores audit events, removes the lease; the worktree tree hash and `sdd status` equal those of the same stub stage run locally; a second `pull` reports "already pulled". — `tools/sdd-cloud/tests/test_round_trip.py` — verified by: the test fails
- [ ] T018 [FR-13, FR-14, FR-15, FR-17, FR-18, FR-19, FR-27] Build `cli.py` (`run`, `pull`), `job/entrypoint.py` (the phase 1 steps) and the `sdd-cloud.py` launcher with pinned dependencies. — `tools/sdd-cloud/sdd_cloud/cli.py`, `tools/sdd-cloud/job/entrypoint.py`, `tools/sdd-cloud/sdd-cloud.py` — verified by: T017 passes
- [ ] T019 [FR-04, FR-54] Build `backends/gcp.py` (object store with generation preconditions, job runner that executes with overrides and lists executions) and the credential mapping for the three auth modes. Run the T011 contract suite against a real bucket only when `SDD_CLOUD_TEST_BUCKET` is set (the owner sets it after T020's apply); otherwise it is skipped and says so. — `tools/sdd-cloud/sdd_cloud/backends/gcp.py`, `tools/sdd-cloud/tests/test_gcp_contract.py` — verified by: unit tests pass; the contract suite passes against the owner's bucket
- [ ] T020 [SC-01, FR-57, FR-58] **(owner)** Prove the round trip. The builder first runs T017's test inside the built image (`docker run` with a mounted folder as the bucket and a stub agent). The builder also runs one owner screenshot script (`npm run test:e2e:shots-after`) on the same commit inside the built image and on the laptop, puts the pictures side by side in the evidence, lists each difference, and records which browser each run used (spec Q13, Q14, R17, R18). Then the owner: applies the phase 1 Terraform, builds and pushes the image, adds the secret value, makes a separate clone of the repository, sets `SDD_HOME` to it and `SDD_MANIFEST` to a one-feature probe manifest (`F-900`), marks the constitution with `sdd constitution --skip` in that clone, runs `sdd-cloud run F-900` (spec stage), `pull`, compares with the expectations, approves locally, runs the plan stage and pulls again. No real feature, branch or `.sdd/` folder is touched. — `tools/sdd-cloud/docs/phase1-evidence.md` — verified by: the evidence shows SC-01 twice (tree hashes, `sdd status`, review packs, approval files), the peak memory of each execution, the time each step took, and the screenshot comparison with each run's browser. **STOP: the owner reviews phase 1, and decides Q13 from the comparison, before anything else is built.**

## Phase 2: safe for real features (T021 to T036)

- [ ] T021 [FR-29, FR-30, FR-57] Write the failing tests for classifying a result from fixture logs, status files and stop notes: each result kind in spec FR-29, and its exit code (0 for all but `infrastructure-error`); the outcome records the run environment (operating system, browser name and version, default sans-serif font); the entrypoint removes `SRIH_BROWSER_CHANNEL` and sets `SDD_RUN_ENVIRONMENT` for the stage; `pull` prints the environment and changes no pack file. — `tools/sdd-cloud/tests/test_outcome.py`, `tests/fixtures/outcome/*` — verified by: the tests fail
- [ ] T022 [FR-29, FR-30, FR-57] Build `outcome.py`, wire it into the entrypoint (steps 5, 10 and 15), and print the environment in `pull`. — `sdd_cloud/outcome.py`, `job/entrypoint.py`, `sdd_cloud/cli.py` — verified by: T021 passes
- [ ] T023 [FR-31, FR-32] Write the failing tests: one stage retry when time remains and none when it does not; a second attempt writes under its own number and cannot replace a finished result. — `tools/sdd-cloud/tests/test_retry.py` — verified by: the tests fail
- [ ] T024 [FR-31, FR-32] Build the stage retry and the attempt handling (steps 9 and 13). — `job/entrypoint.py` — verified by: T023 passes
- [ ] T025 [FR-33] Write the failing tests for merging refs first: a clean merge is committed; `stop` aborts and reports the files; `builder` is refused unless the gate is rejected, adds the files to the feedback, and fails if a conflict marker remains after the stage. — `tools/sdd-cloud/tests/test_merge_refs.py` — verified by: the tests fail
- [ ] T026 [FR-33] Build the merge step (step 7) and `run --merge <ref> --on-conflict stop|builder`. — `job/entrypoint.py`, `sdd_cloud/cli.py` — verified by: T025 passes
- [ ] T027 [FR-34, NFR-03] Write the failing tests with a planted fake credential and a planted fake secret (synthetic values only): the credential's value is removed from the log, audit and outcome files; a commit holding the fake secret sends every output to `quarantine/` and gives `secret-found`. — `tools/sdd-cloud/tests/test_redact.py` — verified by: the tests fail
- [ ] T028 [FR-34, NFR-03] Build `redact.py` and step 12. — `sdd_cloud/redact.py`, `job/entrypoint.py` — verified by: T027 passes
- [ ] T029 [FR-25] Write the failing tests for the commit guard: a commit in a worktree with a lease copy is refused with the `pull` message; other worktrees commit as before; `run` sets the per-worktree hooks path and `pull` removes it. — `tools/sdd-cloud/tests/test_commit_guard.py` — verified by: the tests fail
- [ ] T030 [FR-25] Build `hooks/pre-commit` and its wiring in `run` and `pull`. — `tools/sdd-cloud/hooks/pre-commit`, `sdd_cloud/cli.py` — verified by: T029 passes
- [ ] T061 [FR-58] Write the failing tests for laptop-only scripts: the job writes one deny rule per `laptop_only` script into a user-level Claude Code settings file in a temporary home, and never changes the repository's `.claude/settings.json`; an empty list writes no rule; the outcome lists the scripts as laptop steps pending; `pull` prints the command for each. Confirm on the Claude Code settings page that a user-level deny rule applies alongside the project's settings, and record it with the page address. — `tools/sdd-cloud/tests/test_laptop_only.py`, `implementation-notes.md` — verified by: the tests fail; the settings rule is recorded
- [ ] T062 [FR-58] Build the deny rules (entrypoint step 5), the pending list in the outcome, and the `pull` message. — `job/entrypoint.py`, `sdd_cloud/outcome.py`, `sdd_cloud/cli.py` — verified by: T061 passes; in the built image, an agent stub's call to a listed script is refused
- [ ] T031 [FR-46, FR-47, FR-48] Write the failing tests for `decide` and `records`: `decide` pulls first when needed, passes `--by` to `sdd approve` or `sdd reject` unchanged, then runs; in an agent session it accepts only `claude-coordinator`, only for a feature DLG-001 names, only before DLG-001 expires (reusing `sdd_governed.delegated_agent`); `records` refuses while the cloud holds the feature and in an agent session, places files by the configured destinations and makes one commit. Confirm on the Claude Code environment-variable page which variable marks a Claude Code shell, and record it. — `tools/sdd-cloud/tests/test_decide_records.py`, `implementation-notes.md` — verified by: the tests fail
- [ ] T032 [FR-46, FR-47, FR-48] Build `decide`, `records` and `agent_context.py`. — `sdd_cloud/cli.py`, `sdd_cloud/agent_context.py` — verified by: T031 passes
- [ ] T033 [FR-21, FR-26, FR-52] Write the failing tests for `audit` (merges `.sdd/audit.jsonl` and `.sdd/audit.d/*.jsonl` by time without rewriting either), `lease break` (asks, refuses while running, logs who), and `hold`, `release` and `cancel`. — `tools/sdd-cloud/tests/test_audit_lease_cmds.py` — verified by: the tests fail
- [ ] T034 [FR-21, FR-26, FR-52] Build those commands. — `sdd_cloud/cli.py` — verified by: T033 passes
- [ ] T035 [FR-07, NFR-05, NFR-09, NFR-10] Extend the Terraform tests first, then add: the `sdd-step-light` job; the regional log bucket, sink and `_Default` exclusion; the Cloud Build settings that keep staging and logs in Australia (from T008). — `tools/sdd-cloud/terraform/tests/phase2.tftest.hcl`, `terraform/{jobs,logging,build}.tf` — verified by: `terraform test`, `fmt -check`, `validate` pass
- [ ] T036 [SC-02, SC-05, NFR-14] **(owner)** Run one real feature that the owner chooses (one not running locally, and one that changes a screen) from its spec stage to its pr gate in the cloud, deciding each gate with `sdd-cloud decide`. — `tools/sdd-cloud/docs/phase2-evidence.md` — verified by: every gate reached and decided; `pull` clean each time; no local process ran the feature's stages (laptop steps pending under spec FR-58 excepted); if the owner accepted cloud pictures (spec Q13), the cloud's P21 pictures compared side by side with laptop pictures of the same commit, each difference listed; otherwise the screenshot scripts ran on the laptop after each `pull`. **STOP for owner review.**

## Phase 3: scheduling and monitoring (T037 to T047)

- [ ] T037 [FR-36, FR-37, FR-38] Write the failing dispatcher tests with the folder backend and a fake job runner: total and heavy slot limits; priority, then queue time; one dispatcher at a time; a `running` lease whose execution ended with no result becomes `failed` with an event. — `tools/sdd-cloud/tests/test_dispatch.py` — verified by: the tests fail
- [ ] T038 [FR-36, FR-37, FR-38] Build `dispatch.py`; `run` queues and dispatches once inline; the `dispatch` job kind in the entrypoint. — `sdd_cloud/dispatch.py`, `sdd_cloud/cli.py`, `job/entrypoint.py` — verified by: T037 passes
- [ ] T059 [FR-56] Write the failing tests for `run --ready` with `sdd status --json` fixtures: every `ready` feature that is not on hold is queued once; a `blocked` feature is never queued; a held feature is skipped; a feature that fails one of `run`'s checks (for example a dirty main checkout) is skipped with its reason and the others are still queued; a second call queues nothing new. — `tools/sdd-cloud/tests/test_run_ready.py`, `tests/fixtures/status-ready-*.json` — verified by: the tests fail
- [ ] T060 [FR-56] Build `run --ready`. — `sdd_cloud/cli.py`, `sdd_cloud/actions.py` — verified by: T059 passes
- [ ] T039 [FR-35, FR-45] Write the failing tests for progress and checkpoints: `progress.json` holds the step and task counts; a checkpoint is built from a temporary index and leaves the branch and the worktree unchanged; `peek` fetches into a read-only ref and changes no branch or state. — `tools/sdd-cloud/tests/test_progress.py` — verified by: the tests fail
- [ ] T040 [FR-32] Find out whether `specify workflow resume` (0.12.11) continues a run whose process was killed mid-step: run a real Spec Kit workflow with a stub agent, kill it, resume. Record the result. If it works, add a test and a setting to retry from the newest checkpoint; if not, record that retries start from the stage's inputs. — `tools/sdd-cloud/tests/test_resume_after_kill.py`, `implementation-notes.md` — verified by: the recorded result, and the test if added
- [ ] T041 [FR-35, FR-45] Build `progress.py`, step 6 of the entrypoint, and `peek`. — `sdd_cloud/progress.py`, `job/entrypoint.py`, `sdd_cloud/cli.py` — verified by: T039 passes
- [ ] T042 [FR-39, FR-41, FR-42, FR-43] Write the failing tests for events (an object for each; no push notification, spec Q6), `status` and `status --json` listing what needs action first, `logs` from the bucket after a run, and `watch` printing the next command for each event. — `tools/sdd-cloud/tests/test_monitoring.py` — verified by: the tests fail
- [ ] T043 [FR-39, FR-41, FR-42, FR-43] Build `events.py`, `status`, `logs` (Cloud Logging while running, bucket after) and `watch`. — `sdd_cloud/events.py`, `sdd_cloud/cli.py`, `sdd_cloud/backends/gcp.py` — verified by: T042 passes
- [ ] T044 [FR-40] Write the failing nightly tests: a commit with a clean result is skipped; a result is stored per commit; `pull --nightly` copies it to `.sdd/coordinator/nightly/`; `sync-base` uploads the base bundle. — `tools/sdd-cloud/tests/test_nightly.py` — verified by: the tests fail
- [ ] T045 [FR-40] Build the `nightly` job kind, `sync-base` and `pull --nightly`. — `job/entrypoint.py`, `sdd_cloud/cli.py` — verified by: T044 passes
- [ ] T046 [FR-07, FR-37] Extend the Terraform tests first (including: no Pub/Sub topic, alert policy or notification channel exists, spec Q6), then add: `sdd-dispatch` and `sdd-nightly` jobs with their service accounts and the job launcher role (names from T008), and the two Scheduler entries. — `tools/sdd-cloud/terraform/tests/phase3.tftest.hcl`, `terraform/{jobs,iam,scheduler}.tf` — verified by: `terraform test`, `fmt -check`, `validate` pass
- [ ] T047 [SC-02, SC-10] **(owner)** Run three features overnight with the laptop asleep, using the queue; next morning check that `status` lists each result and anything that needs action first; check the nightly result. Then decide spec Q7 again (keep or end the test waivers). — `tools/sdd-cloud/docs/phase3-evidence.md` — verified by: all three reached their next gate or a reported failure; `status` showed them all; the nightly result is present. **STOP for owner review.**

## Phase 4: coordination (T048 to T052)

- [ ] T048 [FR-49, FR-50] Write `prompts/coordinator-draft.md` (read the pack and the independent review; draft approve or reject with feedback and reasons; read-only tools; DLG-001's "not delegated" list always becomes a question for the owner) and the failing tests for the `coordinate` job kind: it restores the run's output read-only, writes the draft, changes no lease and records no decision, and `status` and `watch` show the exact `decide` command. — `tools/sdd-cloud/prompts/coordinator-draft.md`, `tools/sdd-cloud/tests/test_coordinate.py` — verified by: the tests fail
- [ ] T049 [FR-49, FR-50] Build the `coordinate` job kind, the dispatcher's queueing of coordinate runs on gate events, `sdd-cloud draft`, and the `sdd-coordinate` job in Terraform (tests first). — `job/entrypoint.py`, `sdd_cloud/dispatch.py`, `sdd_cloud/cli.py`, `terraform/jobs.tf`, `terraform/tests/phase4.tftest.hcl` — verified by: T048 passes; `terraform test` passes
- [ ] T050 [FR-50] **(owner)** Review the drafts against the decisions the owner would make, before delegated mode is turned on. — `tools/sdd-cloud/docs/phase4-evidence.md` — verified by: the owner's verdict. **STOP for owner review.**
- [ ] T051 [FR-50] (The owner answered yes to spec Q8.) Write the failing tests for delegated mode: no approval, and a draft instead, after DLG-001 expires, for a feature it does not name, for a gate or change it does not delegate, and when the review has blocking findings; otherwise the approval is recorded as `claude-coordinator`, logged, and the next stage is queued from the cloud state. — `tools/sdd-cloud/tests/test_delegated.py` — verified by: the tests fail
- [ ] T052 [FR-50] Build delegated mode. — `job/entrypoint.py`, `sdd_cloud/dispatch.py` — verified by: T051 passes

## Phase 5: portability and hardening (T053 to T058)

- [ ] T053 [FR-53, SC-09] Write the `sdd-cloud.yaml` reference and a failing test that runs the round trip on a small synthetic sample repository (fixture) with its own `sdd-cloud.yaml` and no code change; then fix whatever repository-specific value the test exposes. — `tools/sdd-cloud/docs/sdd-cloud-yaml.md`, `tools/sdd-cloud/tests/test_portability.py`, `tests/fixtures/sample-repo/` — verified by: the test passes
- [ ] T054 [FR-54, NFR-13] Write the Azure adapter notes: how `ObjectStore`, `JobRunner` and `EventBus` map to Azure Blob Storage (leases and conditional writes), Container Apps jobs (manual trigger with overrides) and Event Grid; what stays the same. No code. — `tools/sdd-cloud/docs/azure-adapter.md` — verified by: every interface method has a named Azure counterpart or a stated gap
- [ ] T055 [FR-07] Optional, off by default: a Cloud Build trigger behind `enable_build_trigger` (tests first). — `terraform/build.tf`, `terraform/tests/phase5.tftest.hcl` — verified by: `terraform test` with the variable on and off
- [ ] T056 [NFR-02] Optional, off by default and only if the owner asks: an egress allow list behind a variable (tests first). — `terraform/network.tf`, `terraform/tests/phase5.tftest.hcl` — verified by: `terraform test`
- [ ] T057 [NFR-15] Write the runbook: set up, add and rotate secret values, build the image, break a lease, recover a failed run, restore an object from a bucket version, tear down. — `tools/sdd-cloud/docs/runbook.md` — verified by: the owner follows it once on the probe clone
- [ ] T058 [SC-06, SC-07, SC-08] **(owner)** Final checks: `terraform plan -detailed-exitcode` returns 0 after apply; gitleaks finds nothing in the Terraform state, the image and a sample of run outputs; the T013 residency check passes. — `tools/sdd-cloud/docs/phase5-evidence.md` — verified by: the three results recorded

## Traceability

| Requirement | Tasks |
|---|---|
| FR-01 to FR-05 (image) | T004, T019 |
| FR-06 to FR-12 (Terraform) | T008, T013, T014, T035, T046, T049, T055 |
| FR-13 to FR-22 (transport and state) | T003, T005, T006, T007, T009, T010, T017, T018, T033, T034 |
| FR-23 to FR-26 (lease) | T009 to T012, T029, T030, T033, T034 |
| FR-27 to FR-35 (job) | T015 to T018, T021 to T028, T039 to T041 |
| FR-57, FR-58 (run environment and browser, laptop-only scripts) | T004, T009, T010, T020, T021, T022, T061, T062 |
| FR-36 to FR-45 (scheduling, monitoring) | T037, T038, T041 to T047 |
| FR-56 (`run --ready`) | T059, T060 |
| FR-46 to FR-52 (coordination) | T031 to T034, T048 to T052 |
| FR-53 to FR-55 (portability) | T001, T002, T011, T012, T013, T014, T053, T054 |
| NFR-01 to NFR-05 (security, residency) | T004, T008, T013, T027, T028, T035, T056, T058 |
| SC-01 | T017, T020 |
| SC-02, SC-03, SC-05, SC-10 | T036, T047 |
| SC-06, SC-07, SC-08 | T013, T058 |
| SC-09 | T053 |

## Sources used

As listed in `spec.md` and `plan.md` ("Sources used"). Task format checked against an existing
task list in this repository (`specs/051-*/tasks.md`).
