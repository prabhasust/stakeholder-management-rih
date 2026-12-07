# sdd-cloud: specification

**Ready for review.** A draft for the product owner. Nothing is built until the owner confirms this
document, `plan.md` and `tasks.md`.

| | |
|---|---|
| Module | `tools/sdd-cloud/`: run the SDD driver's feature stages as Google Cloud Run jobs |
| Status | Draft 1.1, 8 December 2026 (draft 1 brought up to date with the new base) |
| Base | branch `chore/sdd-cloud`, cut from `chore/sdd-factory-setup` at `7203d19`: constitution 1.5.0 (adds P21) and DEC-F016-CR10. Draft 1 was written at `16097cf`; "Sources used" lists what changed since |
| Owner | Product owner. Drafted by a coding agent |
| Companion documents | [`plan.md`](plan.md) (how), [`tasks.md`](tasks.md) (build order) |

## How to read this document

- **Source:** a fact taken from a named file or web page. The table at the end lists every source.
- **ASSUMPTION:** something taken to be true that no source states.
- **PROPOSAL:** a suggestion for the owner to accept or change. Numbers such as CPU sizes and slot
  counts are proposals, never facts.
- `[NEEDS CLARIFICATION: ...]` marks a decision only the owner can make. Each has a recommended default.
- IDs (`SC-`, `FR-`, `NFR-`, `US-`) are local to this module. They do not refer to the product's
  requirement IDs.

---

## 1. Problem

**Source (coordinator brief, 8 Dec 2026; WVR-E2E-01 "Why the rule cannot be met now"):**

- One 8-core, 16 GB laptop runs the SDD driver (`tools/sdd.py`) for up to three features at once.
  The machine reached a load of 14. Full test runs time out under load and are run again.
- Features take too long. F-051 took about 25 hours.
- The coordinator's background scripts (snapshots, keep-alive, resume after a usage limit) stop
  when the session or the laptop sleeps.
- A stage that has finished its work still holds the machine while a person decides at a gate.

The owner wants each feature stage to run in its own Cloud Run job, with the result brought back
and merged into the local checkout, which stays the single source of truth.

## 2. Users and actors

| Who | What they do here |
|---|---|
| **Product owner** (the only human user) | Decides every gate that is not delegated, under their own GitHub login. Creates the Google Cloud project, runs `terraform apply`, builds the image, adds secret values, and starts or stops runs. |
| **Coordinator agent** | Runs in Claude Code desktop on the laptop and uses the `sdd-cloud` command line as its tools. It can also run as a cloud job that reads a gate's review and drafts a decision (or decides, within DLG-001, if the owner allows it; see Q8). |
| Builder agents | Claude Code, started by Spec Kit inside a job. Not users of this module; they see no difference from a local run. |
| SDD driver | `tools/sdd.py`, unchanged apart from a small adapter (`plan.md` section 9). |

## 3. Success criteria

| ID | Success criterion |
|---|---|
| SC-01 | One real stage of a feature runs in a Cloud Run job. After `sdd-cloud pull`, the local branch, the worktree content (compared by git tree hash), `sdd status`, the review pack and the approval files match what the same stage would have left on the laptop. This is the exit test for phase 1. |
| SC-02 | While a feature's stage runs in the cloud, the laptop runs no agent and no test process for it, and the laptop may sleep. |
| SC-03 | No job waits for a person. Each execution stops at the next gate, at a failure, or at the end of the run, and frees its slot. |
| SC-04 | Every execution leaves a complete record (inputs, outputs, log, audit events and outcome, each with a SHA-256). `pull` adds them to the local record. |
| SC-05 | Nothing is lost or silently overwritten. A local change made while the cloud holds a feature is refused or detected. A retry never replaces a result that was already completed. |
| SC-06 | `terraform plan` run twice with the same variables shows no changes after the first apply. A destroy and a re-apply give the same setup; only the secret values must be added again by the owner. |
| SC-07 | No secret value is found in Terraform state, the image, the repository, a log, a bundle or a state archive (secret-scan evidence for each). |
| SC-08 | Every resource and every stored object is in an Australian region. The only exception is where Claude processes prompts, which the owner decides (Q5). |
| SC-09 | Another repository that uses the same SDD driver can use the module by editing only its `sdd-cloud.yaml` and the Terraform variables. |
| SC-10 | One command shows, for every feature in the cloud, its stage, progress, last outcome and the next action, at most one refresh interval old. |

## 4. User stories and acceptance scenarios

### US-01 Run one stage in the cloud and get it back (priority P1)

The owner (or the coordinator agent) sends a feature's next stage to the cloud and later brings
the result back, as if it had run on the laptop.

1. **Given** feature F-NNN is `ready`, `approved` or `rejected` in `sdd status`, **when** the owner
   runs `sdd-cloud run F-NNN`, **then** the command uploads the feature branch, the base branch and
   the feature's driver state, takes the feature's lease, starts one job execution, and prints the
   run ID and the commands to follow it.
2. **Given** the job finished at the next gate, **when** the owner runs `sdd-cloud pull F-NNN`,
   **then** the local branch fast-forwards to the job's result, the driver state, review pack,
   approval files, Spec Kit run state, verification output, log and audit events are restored, the
   lease is released, and `sdd status` shows `awaiting <gate>`.
3. **Given** F-NNN is `awaiting`, `running` locally or `done`, **when** the owner runs
   `sdd-cloud run F-NNN`, **then** it refuses and says why (decide first, a local process is
   running it, or merging is done locally).
4. **Given** the local worktree has uncommitted changes, **when** `run` starts, **then** it commits
   them as one `wip(F-NNN)` commit that lists the files, so the cloud starts from exactly what the
   laptop holds.

### US-02 Decide a gate and continue (P1)

1. **Given** F-NNN waits at a gate after a pull, **when** the owner runs
   `sdd-cloud decide F-NNN approve plan --by <login>`, **then** the decision is recorded locally
   through `sdd approve` under the owner's identity, and the next stage is sent to the cloud.
2. **Given** the owner rejects with feedback (`-m`), **then** the next execution runs the revise
   workflow first and stops again at the same gate, as `sdd advance` does today.
3. **Given** the feature is still held by the cloud, **when** the owner decides, **then** `decide`
   pulls first.

### US-03 See status, progress and logs (P2)

1. **When** the owner runs `sdd-cloud status`, **then** they see each cloud feature's lease state,
   stage, current Spec Kit step, tasks ticked out of total, last outcome, age, queue position, and
   the slots in use.
2. **When** they run `sdd-cloud logs F-NNN --follow`, **then** they see the running execution's
   log as it is written.
3. **When** they run `sdd-cloud watch`, **then** they see each gate, failure and finish as it
   happens, with the exact next command.

### US-04 Queue many features within limits (P2)

1. **Given** the total-slot or heavy-slot limit is reached, **when** a feature is sent with `run`,
   **then** it is queued by priority and starts when a slot frees, without the laptop being on.
2. **Given** two features have the same priority, **then** the one queued first starts first.

### US-05 Failures retry once and are reported (P2)

1. **Given** a job fails for an infrastructure reason (network, upload, container crash), **then**
   it is retried once from the same inputs and the owner is alerted if the retry fails too.
2. **Given** a Spec Kit step fails inside the job (an agent error), **then** the job runs
   `sdd retry` once in the same execution, and reports `failed at <step>` if that fails too.
3. **Given** the agent reports a usage or rate limit, **then** the job stops without retrying,
   reports `usage-limit`, and the feature is held until the owner or a set time releases it.

### US-06 Merge a ref before the builder starts (P2)

1. **Given** the owner runs `sdd-cloud run F-NNN --merge <ref>`, **then** the job merges `<ref>`
   into the feature branch before the stage starts and commits the merge.
2. **Given** the merge conflicts, **then** by default the job aborts the merge, runs no stage, and
   reports the conflicting files.
3. **Given** the owner chose `--on-conflict builder` and the feature is at a rejected gate, **then**
   the conflicting files are added to the feedback, the revise round resolves them, and the job
   commits the merge only when no conflict markers remain.

### US-07 Owner records between rounds (P2)

1. **Given** a builder round needs owner records (for example the GEN data-review records each
   pack version needs), **then** the round is split: the job regenerates and stops, the owner adds
   the records locally with `sdd-cloud records F-NNN <files>`, and a later run continues.
2. **Given** `records` is run from an agent session, **then** it refuses: only the owner places
   owner records.

### US-08 Nightly full browser suite (P3)

1. **Given** the nightly schedule fires and the base branch in the bucket has changed since the
   last clean run, **then** `sdd-nightly` runs the full `npm run test:e2e` on it and stores the
   result for `.sdd/coordinator/nightly/` (WVR-E2E-01 compensating control).
2. **Given** the nightly run fails, **then** the owner is alerted with the commit tested and the
   failing files.

### US-09 Coordinator agent at a gate (P3)

1. **Given** a feature reaches a gate, **then** the coordinator job reads the review pack and the
   independent review, and drafts a decision: approve, or reject with feedback.
2. **Given** draft mode (the default), **then** the draft is stored and the owner is notified with
   the exact `decide` command.
3. **Given** the owner has allowed cloud decisions (Q8), the feature is named in DLG-001, DLG-001
   has not expired, the gate is not excluded by DLG-001 and the review has 0 blocking findings,
   **then** the coordinator job approves as `claude-coordinator`, logs the decision, and queues the
   next stage.

### US-10 Repeatable setup (P1)

1. **Given** a Google Cloud project and a variables file, **when** the owner runs
   `terraform apply`, **then** the artifact registry, state bucket, secrets (without values),
   service accounts, jobs, schedules, event topic, log routing and alerts exist as described.
2. **When** they run `terraform plan` again with the same variables, **then** no change is shown.

### US-11 Choose the Claude credential (P1)

1. **Given** `auth_mode = api_key` (the default), **then** jobs read the Anthropic API key from
   Secret Manager at run time and pass only that credential to Claude Code.
2. **Given** `auth_mode = oauth_token`, **then** jobs pass `CLAUDE_CODE_OAUTH_TOKEN` instead.
3. **Given** `auth_mode = vertex`, **then** jobs use Claude on Vertex AI through the job's own
   service account, with no secret.
4. **In every mode,** no credential is in the image, the repository or Terraform state.

### US-12 Use the module in another repository (P3)

1. **Given** another repository with the same driver, **when** its owner copies `tools/sdd-cloud/`,
   writes `sdd-cloud.yaml` and sets the Terraform variables, **then** a stage round-trip works
   with no code change.

## 5. Functional requirements

### Container image (owner capability 1)

| ID | Requirement |
|---|---|
| FR-01 | One image carries everything a stage needs: git, Python with uv, the Spec Kit CLI (`specify`), Node and npm at the versions in `.nvmrc` and `package.json`, the Playwright browsers for the version in `package-lock.json`, the fonts for screen pictures (constitution P21; section 10, R15; Q13), the Claude Code CLI, gitleaks, openssl, and the `sdd-cloud` job entrypoint. Every tool is pinned to a version, and the base image to a digest. |
| FR-02 | The job runs the driver (`tools/sdd.py`, `tools/agent_stage.py`), the workflows, the prompts, `.specify/` and `.claude/` from the commit it restored, not from copies in the image, so a change merged into the base takes effect without a new image. The image also holds a pinned copy of the SDD package for its self-test and for a repository that lacks one; each run records which copy it used. (This refines the owner's ask; see section 10, R4.) |
| FR-03 | The image pre-fills the npm cache for the lock file it was built from, and the Node modules are built for Linux. |
| FR-04 | The Claude credential is a run-time setting with three modes (`api_key` default, `oauth_token`, `vertex`). Secret values come from Secret Manager at run time and are never baked into the image. |
| FR-05 | The image runs as a non-root user, and the project's `.claude/settings.json` permissions and hooks apply inside it exactly as on the laptop. The image's self-test runs `governance/scripts/test_hooks.py`. |

### Infrastructure (owner capability 2)

| ID | Requirement |
|---|---|
| FR-06 | Terraform creates the setup once. Runs are started by the CLI, Cloud Scheduler or the dispatcher, never by Terraform. |
| FR-07 | Terraform creates: an Artifact Registry repository; a Cloud Build configuration for the image; the state bucket with versioning and lifecycle rules; Secret Manager secrets without versions; least-privilege service accounts; the jobs `sdd-step` (heavy), `sdd-step-light`, `sdd-dispatch`, `sdd-coordinate` and `sdd-nightly`; Cloud Scheduler entries; a Pub/Sub event topic; regional log storage; and alerts to a notification channel. |
| FR-08 | Variables include project, region (default `australia-southeast1`), job sizes, task timeouts, slot limits, the auth mode, the notification channel and the schedules. Repository specifics live only in `sdd-cloud.yaml`. |
| FR-09 | The same variables always give the same setup: pinned provider versions with a committed lock file, the image referenced by digest, and no time-based or random values without a fixed key. |
| FR-10 | A region outside Australia is refused by a Terraform validation rule. |
| FR-11 | The jobs retry a failed task at most once (`max_retries = 1`). |
| FR-12 | No Terraform resource holds a secret value. The owner adds each value with `gcloud secrets versions add`, reading from standard input. |

### Transport and state (the round trip)

| ID | Requirement |
|---|---|
| FR-13 | `run` uploads to the state bucket: a git bundle with the feature branch and the base branch, a state archive, and an input manifest that lists every file with its SHA-256. The manifest is written last. |
| FR-14 | Before uploading, `run` commits any uncommitted change in the feature's worktree as one `wip(F-NNN)` commit that names the files, leaving out paths listed in `sdd-cloud.yaml` (for example `test-results/`). |
| FR-15 | `run` stops if the main checkout has uncommitted changes to files the driver reads from it (`features.yml`, `workflows/`, `prompts/`, `tools/`, `agent.env`, `.specify/`, `.claude/`, `governance/`), and names them. |
| FR-16 | The state archive holds: `.sdd/state/F-NNN.json`; read-only copies of the other state files the start check reads (constitution, waves, dependencies); `.sdd/approvals/F-NNN/` (including the `*.approved.md` copies used for stale checks); `.sdd/review/F-NNN/` (including `.pending-*` markers); and the git-ignored files in the worktree that the driver needs: `.specify/feature.json`, `.specify/workflows/runs/`, `.sdd-verify/`. |
| FR-17 | The job restores the base branch as the driver root and the feature branch as its worktree under `.sdd/worktrees/F-NNN`, rewrites the `worktree` path in the state file, and checks that the restored tree matches the manifest before it starts. |
| FR-18 | After the stage, the job commits the worktree's changes as one `wip(F-NNN): cloud <stage> <execution> (<outcome>)` commit, then uploads a bundle of the feature branch, a state archive with only this feature's files, the execution's log, its audit events and an outcome file. A result marker is written last and only once per run. |
| FR-19 | `pull` fetches the bundle into `refs/remotes/cloud/F-NNN`, checks that the local branch has not moved since the upload, fast-forwards it, restores the state archive (rewriting the worktree path to the local one), appends the log to `.sdd/logs/F-NNN.log`, and stores the audit events. |
| FR-20 | `pull` never overwrites a local change. If the local branch moved or the worktree has changes since the upload, it stops and shows both sides. |
| FR-21 | Audit events from a job go to one file per execution. They are merged with `.sdd/audit.jsonl` when read (`sdd-cloud audit`). The local `.sdd/audit.jsonl` is never rewritten. |
| FR-22 | Every uploaded object and every restored file is checked against its SHA-256. A mismatch stops the run or the pull. |

### Lease (one writer at a time)

| ID | Requirement |
|---|---|
| FR-23 | A feature has one lease object in the bucket. `run` creates it only if none exists (an atomic create). It records the run ID, who started it, when, and its state: `queued`, `running`, `held` (in the cloud, waiting for a decision or a pull) or `failed`. |
| FR-24 | The lease is not released when a job ends. Ownership stays with the cloud until `pull` brings the result back, so nothing can change the branch in between. (Refinement; see section 10, R2.) |
| FR-25 | While a lease exists, the local driver refuses `approve`, `reject`, `advance`, `retry`, `rebind`, `reset` and `merge` for that feature, `sdd status` shows it as `cloud`, and a commit in its worktree is refused by a guard hook. |
| FR-26 | `sdd-cloud lease break F-NNN` releases a stuck lease. It asks for confirmation, refuses while an execution is still running, and logs who broke it. |

### Job behaviour

| ID | Requirement |
|---|---|
| FR-27 | One execution runs one driver action and stops at the next gate: `start` for a ready feature, `advance` for an approved or rejected gate, `retry` for a failed step. The CLI chooses the action from `sdd status`. |
| FR-28 | The job never merges into the base branch, never runs the constitution, replanning or wave entry checks, never pushes, and holds no GitHub credential. |
| FR-29 | The job classifies its result as one of: `awaiting <gate>`, `failed at <step>`, `done`, `stopped` (the agent left a stop note), `usage-limit`, `merge-conflict`, `secret-found` or `infrastructure-error`. |
| FR-30 | The job exits with status 0 for every classified result except `infrastructure-error`, so Cloud Run's single retry is used only for infrastructure faults. |
| FR-31 | For `failed at <step>`, the job runs `sdd retry` once in the same execution if enough of its time remains. |
| FR-32 | A retry attempt starts again from the same inputs and writes its outputs under its own attempt number. It never overwrites a completed result. |
| FR-33 | The job accepts `MERGE_REFS` (refs to merge into the feature branch first) and `MERGE_ON_CONFLICT` (`stop`, the default, or `builder`), as in US-06. |
| FR-34 | Before uploading, the job removes the Claude credential's literal value from every log and file it uploads, and runs gitleaks on the commits it made. If a secret is found, the outputs go to a quarantine folder, the result is `secret-found`, and the owner is alerted. |
| FR-35 | While the stage runs, the job writes a progress record at a fixed interval: the Spec Kit step, the tasks ticked and the time since the last change. |

### Scheduling and monitoring (owner capability 3)

| ID | Requirement |
|---|---|
| FR-36 | The dispatcher starts queued runs within a total-slot limit and a heavy-slot limit, by priority and then queue time. A stage is heavy or light by the class set for it in `sdd-cloud.yaml` (for example implement and convergence rounds are heavy). |
| FR-37 | The dispatcher runs when the CLI queues a run and on a Cloud Scheduler interval, so queued work starts while the laptop is off. Only one dispatcher acts at a time. |
| FR-38 | The dispatcher compares leases with Cloud Run's list of executions, marks a lease whose execution ended without a result as `failed`, and alerts. |
| FR-39 | Each execution publishes events (started, gate reached, failed, done, usage limit) to the Pub/Sub topic and writes the same event as an object in the bucket. |
| FR-40 | `sdd-nightly` runs the full browser suite on the newest base in the bucket, skips a commit that already has a clean result, and stores the result for `.sdd/coordinator/nightly/`. |
| FR-41 | `sdd-cloud status` shows the table in US-03. `--json` gives the same data for the coordinator agent. |
| FR-42 | `sdd-cloud logs F-NNN [--follow] [--execution <name>]` shows an execution's log from Cloud Logging while it runs, and from the bucket afterwards. |
| FR-43 | `sdd-cloud watch` prints events as they arrive, with the next command for each. |
| FR-44 | An alert reaches the notification channel when an execution fails, a lease is marked failed, a secret is found, a usage limit is hit, or the nightly suite fails. A gate reached is also notified. |
| FR-45 | `sdd-cloud peek F-NNN` fetches the newest progress checkpoint of a running execution into a read-only ref for inspection. It changes no local branch or state. |

### Coordination and approvals (owner capability 4)

| ID | Requirement |
|---|---|
| FR-46 | `sdd-cloud decide F-NNN approve|reject <gate> [-m ...] [--by ...]` pulls if needed, records the decision locally through `sdd approve` or `sdd reject` with the same identity rules, and then queues the next stage unless `--no-run` is given. |
| FR-47 | When run from an agent session, `decide` accepts only `--by claude-coordinator`, only for a feature named in DLG-001, only before DLG-001 expires, and never for a gate or change that DLG-001 does not delegate. |
| FR-48 | `sdd-cloud records F-NNN <files>` places owner records into the feature's worktree at the destinations set in `sdd-cloud.yaml` and commits them under the owner's git identity. It refuses while the cloud holds the feature, and refuses in an agent session. |
| FR-49 | `sdd-coordinate` runs after a gate event for a feature listed for coordination. It writes a decision draft (approve or reject, with the feedback text and its reasons) to the bucket. |
| FR-50 | In draft mode (default) the owner is notified with the exact `decide` command and the draft's location. In delegated mode (only if the owner allows it, Q8) the coordinator job approves as `claude-coordinator` within DLG-001 and queues the next stage. Every coordinator decision is logged like `.sdd/coordinator/overnight-decisions.md` and in the audit events. |
| FR-51 | `sdd-cloud run|pull|status|logs|watch|decide|records|audit|lease|image|nightly` work the same for the owner in a terminal and for the coordinator agent in Claude Code desktop, which uses them as its tools. |
| FR-52 | `sdd-cloud hold F-NNN` and `release F-NNN` stop and allow automatic next runs for a feature; `cancel F-NNN` cancels a queued or running execution and leaves the lease `held` for a pull. |

### Portability

| ID | Requirement |
|---|---|
| FR-53 | Everything specific to this repository is in one `sdd-cloud.yaml`: base branch, driver paths, stage classes, paths left out of snapshots, owner-record destinations, the nightly command, features open to coordination, and tools the image must add. |
| FR-54 | Cloud calls go through two small interfaces (object store and job runner). Google Cloud is one implementation. An Azure Container Apps jobs implementation can be added later without changing the CLI or the job entrypoint. |
| FR-55 | The Terraform module takes no value from this repository except through its variables. |

## 6. Non-functional requirements

| ID | Area | Requirement |
|---|---|---|
| NFR-01 | Security | Never use `--dangerously-skip-permissions` or any bypass mode. Jobs run Claude Code with the repository's permission flags (`agent.env`) and hooks. |
| NFR-02 | Security | Each service account has only the permissions its job needs. Agent jobs cannot start or change jobs, and can read only their own credential secret. |
| NFR-03 | Security | No secret in the image, the repository, Terraform state, a log, a bundle or an event. Secret values are added only by the owner. |
| NFR-04 | Security | The state bucket is private, with uniform access and public access prevention. Versioning keeps overwritten and deleted objects for the retention period. |
| NFR-05 | Residency | Every resource and every stored byte is in an Australian region: the bucket, registry, jobs, secrets' replicas, event message storage, logs, the build and its staging files. The repository's residency check knows only Azure regions, so the module checks Google Cloud regions itself (Terraform validation and a test). |
| NFR-06 | Residency | Where Claude processes prompts is the owner's decision (Q5). The default keeps today's behaviour: the Anthropic API, outside Australia. |
| NFR-07 | Reliability | Every upload is checked by SHA-256. A run and a pull can each be repeated safely: the second attempt finds the first one's result and does not duplicate it. |
| NFR-08 | Reliability | A job that dies without a result is found by the dispatcher within one scheduler interval and reported. |
| NFR-09 | Observability | Every execution writes structured log lines with the feature, run ID, execution, attempt, stage and step. Logs are kept for a set retention period in an Australian log bucket. |
| NFR-10 | Cost | Light stages run on a small job size and heavy stages on a large one. Slot limits cap parallel spend. A budget alert on the project is set by the owner (Q3). |
| NFR-11 | Governance | No change to a human-owned file. `tools/sdd.py` changes are limited to the adapter in `plan.md` section 9. Merges into the base stay local and need the human code-owner review (G5). |
| NFR-12 | Readability | Code follows `governance/standards/code-readability-standard.md`: plain Python, glossary names, comments that say why, one task per commit. |
| NFR-13 | Portability | The cloud-specific layer stays thin (FR-54), so an Azure adapter is a new file, not a rewrite. |
| NFR-14 | Fidelity | A stage in the cloud follows the same tests-to-run rules as on the laptop (`prompts/implement-guardrails.md`, WVR-E2E-01 while it is in force, Q7) and the same screen rule (constitution P21: pictures of the started system compared with the design reference; Q13). |
| NFR-15 | Operability | Every command prints what it did and the next command. Every refusal says why and how to fix it. |

## 7. Out of scope

- Running the constitution (`C-0`), replanning (`R-*`), wave replanning or wave entry checks in
  the cloud. They are short and they merge into the base, which stays local.
- Merging a feature into the base, pushing to GitHub, opening pull requests, releases (G7).
- Deploying or testing the product in Azure, any live connector, any client tenant.
- Building the Azure Container Apps adapter (only the interface is designed).
- Changing `tools/sdd.py` beyond the adapter, or any human-owned file (`AGENTS.md`, `CLAUDE.md`,
  `.claude/**`, `.github/**`, `governance/**` registers and decisions, `features.yml`, `prompts/**`).
- A web dashboard. The command line and notifications are the interface.
- More than one human owner, or approvals from outside the laptop under the owner's identity.

## 8. Assumptions

- ASSUMPTION A1: The owner creates the Google Cloud project, links billing and holds the admin role.
- ASSUMPTION A2: The laptop has `gcloud`, `docker`, `terraform` and `uv`. **Observed** on 8 Dec
  2026: Google Cloud SDK 577.0.0, Docker 29.6.1, Terraform 1.14.5, uv 0.9.18.
- ASSUMPTION A3: Cloud Run gives each task the execution name and the attempt number in
  environment variables (`CLOUD_RUN_EXECUTION`, `CLOUD_RUN_TASK_ATTEMPT`). Not verified in this
  session; task T006 checks it.
- ASSUMPTION A4: Spec Kit's run state holds no absolute paths. **Observed** for one run
  (`F-023`, run `b9d9293e`: `state.json` and `inputs.json` contain none). Only
  `.sdd/state/F-NNN.json` holds one (`worktree`).
- ASSUMPTION A5: The tests do not depend on macOS. Source (brief): no pixel screenshot assertions
  in `tests/e2e`; certificates use `openssl`. **Observed:** the browser suite runs with one worker
  (`tests/e2e/playwright.config.ts`), so more CPUs do not make it faster.
- ASSUMPTION A6: The main checkout stays on the base branch, as `merge_branch` requires.
- ASSUMPTION A7: Only `F-*` feature runs go to the cloud in the first version.
- ASSUMPTION A8: One owner and one laptop. The lease protects against the laptop and the cloud
  writing at once, not against two laptops.

## 9. Open questions for the owner

Each has a recommended default. The plan is written for the defaults.

1. **Q1 Transport.** `[NEEDS CLARIFICATION: GCS bundles or GitHub branches?]` Recommended: **git
   bundles and a state archive in a private bucket in Australia**. The cloud then needs no GitHub
   token, the coordinator agent never pushes (DLG-001), code stays in Australia, and the laptop
   stays the source of truth. The alternative, feature branches on GitHub, needs a write token in
   the cloud and puts every intermediate state on GitHub.
2. **Q2 Claude credential.** `[NEEDS CLARIFICATION: API key, subscription token or Vertex AI?]`
   Recommended: **an Anthropic API key from the owner's account** (`auth_mode = api_key`). A
   subscription token (`claude setup-token`) is documented for CI and scripts but shares the
   plan's usage limits, which have already paused builds (`resume-1601.sh`, 4 Dec). Vertex AI needs
   no secret but bills through Google Cloud and needs Claude enabled in the project.
3. **Q3 Project and billing.** `[NEEDS CLARIFICATION: Google Cloud project ID, billing account and
   budget alert amount]`. No default; the plan uses placeholders.
4. **Q4 Policy.** `[NEEDS CLARIFICATION: does UST policy allow Google Cloud for build tooling, and
   storing this repository's content in it?]` Note: the baseline names the real client (finding in
   the techno-functional architecture hand-over note), so the bucket would hold that name.
   Recommended default: no build until this is confirmed in writing.
5. **Q5 Where Claude processes prompts.** `[NEEDS CLARIFICATION: Anthropic API outside Australia
   (as today), or Claude on Vertex AI in australia-southeast1?]` Source (Google Vertex AI
   locations page, read 8 Dec 2026): `australia-southeast1` is listed for partner models, but the
   page also says endpoints "don't guarantee data residency". Per-model availability there was not
   checked. Recommended: keep the Anthropic API (no change from today) and test Vertex in
   Australia as a later option.
6. **Q6 Notifications.** `[NEEDS CLARIFICATION: email or Google Chat, and the address?]`
   Recommended: **email** to the owner (no webhook secret needed).
7. **Q7 Test waivers.** `[NEEDS CLARIFICATION: keep WVR-E2E-01 and DEC-TEST-LOAD-01 for cloud
   runs, or end them?]` Both expire by their own words "when builds move to a machine or CI runner
   that runs each feature's suites on their own". Cloud jobs are such machines. Ending them brings
   back a full `npm test` and full `npm run test:e2e` every round: slower and dearer rounds, but
   better evidence. Recommended: keep both until phase 3 has run three features in the cloud, then
   decide. The owner edits those files; this module does not.
8. **Q8 Coordinator decisions in the cloud.** `[NEEDS CLARIFICATION: may the coordinator job
   approve delegated gates in the cloud, or only draft?]` DLG-001 names the coordinator agent and
   eleven features and expires on 9 Dec 2026. It does not say where the agent runs. Recommended:
   **draft only** until the owner extends DLG-001 to cover a cloud job.
9. **Q9 Decision record for new services and dependencies.** `[NEEDS CLARIFICATION: is the
   owner's confirmation of these three documents the decision record, or are formal ADRs and a G3
   change request needed?]` `AGENTS.md` requires an ADR and a G3 change request for new external
   services and dependencies. This module adds Google Cloud, Terraform's Google provider and the
   Google client libraries for Python. Recommended: the plan's decision section (plan section 18)
   becomes `docs/adr/ADR-0xx` files that the owner signs before phase 1.
10. **Q10 Who runs what.** Recommended: the owner runs `terraform apply`, image builds and secret
    values. The coordinator agent may run `run`, `pull`, `status`, `logs`, `watch`, and `decide`
    within FR-47.
11. **Q11 Slots and sizes.** PROPOSAL: 3 total slots (today's parallelism) and 2 heavy slots;
    heavy jobs 8 vCPU and 16 GiB, light jobs 2 vCPU and 4 GiB; a 24-hour task timeout for heavy
    stages and 6 hours for light ones. The binding limit is likely Claude usage, not CPU.
12. **Q12 Nightly time.** PROPOSAL: 01:00 Australia/Sydney.
13. **Q13 Screen pictures taken in the cloud (constitution P21).** `[NEEDS CLARIFICATION: may the
    P21 pictures of a screen come from a cloud job (Linux), or must they be taken on the laptop?]`
    Since constitution 1.5.0, a screen counts as built only when pictures of the started system
    were compared with the design reference. In a cloud job the builder starts the system and takes
    those pictures in Linux Chromium. The reference's font stack (`design/design-system.md`
    version 2: `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial,
    sans-serif`) gives a different font on Linux than on the owner's Mac, so text width, line
    breaks and cut-off names can differ (Inferred). Recommended: **cloud pictures**, with Roboto
    installed in the image and set as the default sans-serif font (because `system-ui` comes first
    and resolves to that default on Linux; ASSUMPTION, checked at T004); each picture's evidence
    names where it was taken; and the phase 2 feature is one that changes a screen, so cloud and
    laptop pictures of one commit are compared once before the owner relies on cloud pictures.

## 10. Findings that refine the agreed design

These came from reading the code. Each is reflected in the requirements above.

| # | Finding | Effect on the design |
|---|---|---|
| R1 | The builder never commits (`prompts/implement-guardrails.md`: "Do not commit"); the workflow commits only at `finish`. Several files the driver needs are git-ignored (`.gitignore`: `.specify/feature.json`, `.specify/workflows/runs/`, `.sdd-verify/`). A branch bundle alone would lose a stage's work. | The job ends with a `wip` commit, as `snapshot-all.sh` does today, and the ignored files travel in the state archive (FR-14, FR-16, FR-18). |
| R2 | If the job released the lease when it ended, a local commit between the job's end and the pull would fork the branch. | Ownership stays with the cloud until `pull`; only the capacity slot is freed at the end (FR-24). |
| R3 | Cloud Run execution overrides cover arguments, environment variables, task count and timeout, not CPU or memory (Source: Cloud Run "Execute jobs" page). Spec, plan and tasks stages mostly wait on the model. | Two step jobs, heavy and light, from one image (FR-07, NFR-10). |
| R4 | Copies of the driver, workflows and prompts baked into the image would drift from the branch being built. | The job uses the restored commit's copies; the image keeps one pinned copy for its self-test (FR-02). |
| R5 | WVR-E2E-01 and DEC-TEST-LOAD-01 end when builds move to machines that run one feature's suites each. | Owner decision Q7. |
| R6 | `sdd advance` calls `reconcile()`, which closes constitution and replanning runs by merging them into the base; `sdd start` runs wave entry checks. | A driver adapter switch turns both off inside the job (FR-28; plan section 9). |
| R7 | `sdd start` checks the constitution, wave and dependency state of other features. | Read-only copies of those state files go to the job and never come back (FR-16). |
| R8 | Some Google Cloud defaults store data outside Australia unless set: Cloud Logging's default bucket location, and Cloud Build's default source-staging and log buckets. `check_residency.py` knows only Azure region names. | Terraform sets every location explicitly, and the module has its own region check (NFR-05). Exact defaults to be confirmed in phase 1 (T008). |
| R9 | Any process in a job, the agent included, can read the job's credential from its environment and get the service account's token from the metadata server. | Least privilege (NFR-02), redaction and a secret scan before upload (FR-34), and an optional egress allow list (plan section 7). |
| R10 | DLG-001 expires on 9 Dec 2026 and names fixed features. | Coordinator job drafts only by default (Q8, FR-50). |
| R11 | Usage limits have already stopped builds (`resume-1601.sh`). Cloud Run's retry would hit the same limit. | A `usage-limit` result, no automatic retry (FR-29, FR-30). |
| R12 | In this governed repository, an approval needs the owner's GitHub login and full name (`sdd_governed.approver`), which only the laptop has. | Owner decisions are made locally (FR-46); the cloud uses only the `claude-coordinator` identity, and only if Q8 allows it. |
| R13 | When Spec Kit's process is killed mid-step, its run state may stay `running`. Whether `specify workflow resume` accepts that state was not checked. | Retry starts from the stage's inputs; resuming from a progress checkpoint waits for a test (T040). |
| R14 | The first draft's worktree sat under `.claude/worktrees/`, and the repository's path guard measures paths from the session's project folder, so it treated every file there as human-owned `.claude/**`. The documents could not be written on that branch. | **Resolved 8 Dec 2026.** The module is built in a worktree beside the main checkout (`../srih-sdd-cloud`, branch `chore/sdd-cloud`), where the guard measures paths from that folder. Every build session for this module uses that folder or one like it (plan section 17, risk K1). |
| R15 | Constitution 1.5.0 adds P21 (after draft 1): a screen counts as built only when pictures of the started system, at the plan's viewports, themes and states, were compared with the design reference. In a cloud job those pictures come from Linux Chromium, whose fonts differ from the Mac's. **Observed:** F-051 keeps its pictures under `specs/<feature>/evidence/`, which is tracked, so they travel in the `wip` commit. | The image carries the fonts (FR-01), the fidelity rule covers P21 (NFR-14), and the owner decides whether cloud pictures count (Q13). `snapshot_exclude` must never list the evidence folder. |

## Sources used

Repository files, read at commit `16097cf` for draft 1 and re-checked at `7203d19` (this branch's
base) for draft 1.1. Every hash below is unchanged at `7203d19` except `DECISIONS.md`, which gained
DEC-F016-CR10 (Ask's source limit raised to 167, with conditions). That decision is about the
product's Ask feature and changes nothing in this module (Inferred). The constitution and the
design reference were added for P21.

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `AGENTS.md` | 16097cf | 3d9095501b41 |
| `tools/sdd.py` | 16097cf | 37d439f3c9ca |
| `tools/agent_stage.py` | 16097cf | 2f811316e5d4 |
| `tools/sdd_governed.py` | 16097cf | ab4b5d45fed8 |
| `workflows/sdd-feature-governed.yml` | 16097cf | de0779470bf1 |
| `workflows/sdd-revise.yml` | 16097cf | 5e8a4a0ca701 |
| `prompts/implement-guardrails.md` | 16097cf | bc27da9e9852 |
| `prompts/independent-review.md` | 16097cf | d22720e3d26d |
| `.claude/settings.json` | 16097cf | c431d4082479 |
| `.claude/hooks/guard_bash.py` | 16097cf | b7a2a4e603c0 |
| `.claude/hooks/guard_content.py` | 16097cf | bd84078372f9 |
| `.claude/hooks/protect_paths.py` | 16097cf | 31f8ddacd91f |
| `.claude/hooks/protected_paths.py` | 16097cf | f20ad0eac54c |
| `governance/decisions/WVR-E2E-01-full-test-runs.md` | 16097cf | 6a84320bc91a |
| `governance/decisions/DECISIONS.md` (DEC-TEST-LOAD-01, DEC-F016-CR10) | 7203d19 | 030d0d44b622 |
| `.specify/memory/constitution.md` (P21) | 1.5.0, 7203d19 | 78ee5719561f |
| `design/design-system.md` (interface font stack) | version 2, 7203d19 | 36081df7bf72 |
| `governance/decisions/agent-delegation.yaml` (DLG-001) | 16097cf | 052be2fbc829 |
| `governance/scripts/check_residency.py` | 16097cf | fa376728b677 |
| `agent.env` | 16097cf | 985708bf98d9 |
| `features.yml` (defaults block) | 16097cf | 11669a7267aa |
| `.gitignore` | 16097cf | 6970837ae98a |
| `tests/e2e/playwright.config.ts` | 16097cf | 64004bce9349 |

Read only, outside this branch (coordinator runtime state, not changed): `.sdd/state/F-023.json`
keys, the `.specify/workflows/runs/b9d9293e/` file list of F-023, and
`.sdd/coordinator/resume-1601.sh`.

Web pages read on 8 Dec 2026 (no page showed a last-updated date except where noted):

| Fact used | Page |
|---|---|
| Task timeout: default 10 minutes, up to 168 hours; applies to each attempt | https://docs.cloud.google.com/run/docs/configuring/task-timeout |
| Up to 8 vCPU (1, 2, 4, 6, 8) and 32 GiB per task; 8 vCPU needs 4 to 32 GiB | https://docs.cloud.google.com/run/docs/configuring/jobs/cpu , https://docs.cloud.google.com/run/docs/configuring/jobs/memory-limits |
| Retries per task 0 to 10, default 3 | https://docs.cloud.google.com/run/docs/configuring/max-retries |
| Per-execution overrides: arguments, environment variables, task count, task timeout | https://docs.cloud.google.com/run/docs/execute/jobs |
| The container file system is in memory | https://docs.cloud.google.com/run/docs/container-contract |
| `australia-southeast1` supports Cloud Run (Tier 2 pricing) | https://docs.cloud.google.com/run/docs/locations |
| Cloud Scheduler starts a job through the Cloud Run Admin API `:run` endpoint | https://docs.cloud.google.com/run/docs/execute/jobs-on-schedule |
| 1,000 running executions per project and region; 100 instances | https://docs.cloud.google.com/run/quotas |
| `ANTHROPIC_API_KEY` is used in `-p` mode when present; `claude setup-token` makes a one-year token for CI and scripts (`CLAUDE_CODE_OAUTH_TOKEN`) | https://code.claude.com/docs/en/authentication.md , https://code.claude.com/docs/en/env-vars.md |
| Headless runs use the project's `.claude/settings.json` hooks; `--permission-mode acceptEdits` | https://code.claude.com/docs/en/headless |
| Claude Code on Vertex AI settings (`CLAUDE_CODE_USE_VERTEX`, `CLOUD_ML_REGION`, `ANTHROPIC_VERTEX_PROJECT_ID`) | https://code.claude.com/docs/en/google-vertex-ai |
| Partner-model endpoints include `australia-southeast1`; endpoints do not guarantee data residency (page dated 7 Dec 2026; region list read from a summary, to be re-checked) | https://docs.cloud.google.com/vertex-ai/generative-ai/docs/learn/locations |

Not verified: a separate GA limit for task timeouts; CPU, memory or retry overrides per execution;
the job environment variable names (A3); per-model Claude availability in Sydney.
