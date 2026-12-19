# sdd-cloud runbook

How to set up, run, repair and remove sdd-cloud (tasks T057; spec NFR-15). Each procedure says when to use it, the steps, how to check the result, and how to undo it, in words.

**Status (18 Dec 2026):**
- **Followed and Observed:**
  - set up steps 1 to 7 here, which were phase 1's steps 1 to 6 (the owner's run of 8 Dec 2026; `docs/phase1-evidence.md`, part D);
  - the credential mode switch (section 8, 8 Dec 2026);
  - building and deploying the image (section 3, 18 Dec 2026);
  - restoring an earlier version (section 6, 18 Dec 2026), on a scratch object: the restore gave back `version one`, and the scratch object was then removed with its versions.
- **Section 5:** its release step was tried on 18 Dec 2026, and correctly refused because the run was still going.
- **Read, not followed:** sections 2, 4 and 7. Following them would change the live setup. The owner read them on 18 Dec 2026, which closed T057 as the owner changed it that day. Section 4 is followed in T134, under the sample repository's own prefix.
- **Section 9 (phase 6, written 19 Dec 2026, T132):** not followed yet. The owner follows it in T134, on the sample repository. Its steps are the ones `tests/test_phase6_end_to_end.py` (T133) takes with the folder bucket and the stand-in Claude.
- **Section 10 (phase 7, started 19 Dec 2026):** 10.1, the GitHub App and branch rules, is written (T148) and not followed yet. The rest comes with T172.

## Before any procedure

- Values in `<angle brackets>` are yours. They stay out of git and out of this file.
- There are two buckets:
  - `<terraform state bucket>`: made once by hand; it holds Terraform's state (ADR-SDDC-11);
  - `<state bucket>`: the module's own (`bucket_name` in `owner.tfvars`); it holds runs, leases, the queue and events.
- `sdd-cloud` below means `uv run tools/sdd-cloud/sdd-cloud.py`, run from the repository root, with these set:
  ```
  export SDD_CLOUD_PROJECT=<project> SDD_CLOUD_BUCKET=<state bucket>
  ```
- The laptop signs in to Google twice: once for `gcloud`, once for the Python libraries.
  ```
  gcloud auth login
  ```
  ```
  gcloud auth application-default login
  ```
- Terraform commands run from `tools/sdd-cloud/terraform`.

## 1. Set up from nothing

**When:** a new project, or after a tear down.

1. **Terraform's state bucket**, once, by hand:
   ```
   gcloud storage buckets create gs://<terraform state bucket> --project=<project> --location=australia-southeast1 --uniform-bucket-level-access --public-access-prevention
   ```
   ```
   gcloud storage buckets update gs://<terraform state bucket> --versioning
   ```
2. **Your settings:** copy `examples/owner.tfvars.example` to `owner.tfvars` and fill it in.
   - `image_digest` can stay a placeholder of the right form for now.
   - The retention values are your choice (yours since 8 Dec 2026: 7, 30, 30 and 5; `log_retention_days` 30).
   - `owner.tfvars` is ignored by git.
3. **First apply, without the jobs**, because the image and the secret's value do not exist yet (plan risk K9):
   ```
   terraform init -backend-config="bucket=<terraform state bucket>"
   ```
   ```
   terraform apply -var-file=owner.tfvars -var=create_jobs=false
   ```
4. **The credential's value:** section 2, "Add a value".
5. **The image:** section 3, steps 1 and 2. They write the digest into `owner.tfvars`.
6. **Second apply, with the jobs:**
   ```
   terraform apply -var-file=owner.tfvars
   ```
7. **Residency check**, which must say "Every location is in Australia":
   ```
   terraform show -json > /tmp/sdd-cloud-show.json
   ```
   ```
   python3 tests/check_locations.py /tmp/sdd-cloud-show.json
   ```
8. **The object store contract against the real bucket (T019)**, from the repository root:
   ```
   SDD_CLOUD_TEST_BUCKET=<state bucket> SDD_CLOUD_TEST_PROJECT=<project> uv run --python 3.11 --with pytest --with pyyaml --with google-cloud-storage==3.17.3 --with google-cloud-run==0.16.3 pytest tools/sdd-cloud/tests/test_gcp_contract.py -q
   ```
9. **The CPU quota (T080):** in the console's Quotas page, filter for Cloud Run CPU in `australia-southeast1`. It must cover every job that can run at once:
   - the stage slots (`slots` in `sdd-cloud.yaml`) at their sizes;
   - plus `train.max_cars` gate suites of `gate_suite.shards + 1` tasks each, at the heavy size (`heavy_cpu`, 8 vCPU by default).
   Ask Google for more if it does not.
10. **The nightly's base:** upload the base branch. Do it again whenever the base moves: the nightly tests the newest base in the bucket.
    ```
    sdd-cloud sync-base
    ```
11. **One stage:** run one feature's stage and bring it back. The dispatcher starts queued runs on its schedule.
    ```
    sdd-cloud run F-NNN
    ```
    ```
    sdd-cloud status
    ```
    ```
    sdd-cloud pull F-NNN
    ```

**Check:**
- `terraform plan -var-file=owner.tfvars -detailed-exitcode` exits 0 (nothing left to change).
- The residency check passes.
- The stage comes back with `pull`.

**Undo:** tear down (section 7).

## 2. Add or rotate the credential's value

**When:** at set up; when a token or key expires; and at once if the value may have leaked, for example after a `secret-found` result that turned out to be a real secret.

The secret is `sdd-claude-oauth-token` in `oauth_token` mode (yours since 8 Dec 2026), or `sdd-claude-api-key` in `api_key` mode. Vertex mode has no secret. The jobs read the newest version (`latest`) each time an execution starts. So a new value reaches every run that starts after you add it; a run already going keeps the value it started with.

**Add a value:**
1. Make the value.
   - For `oauth_token`: run `claude setup-token` on the laptop; it prints a token for your Claude subscription.
   - For `api_key`: make a key in the Anthropic Console.
2. Add it, typed or pasted on standard input, then Ctrl-D. It never goes into shell history or a file.
   ```
   gcloud secrets versions add sdd-claude-oauth-token --project=<project> --data-file=-
   ```

**Rotate a value:**
1. Find the version in use now: the highest enabled version number.
   ```
   gcloud secrets versions list sdd-claude-oauth-token --project=<project>
   ```
2. Add the new value, as in "Add a value".
3. Run one light stage and check that it signs in: it reaches its gate, and `sdd-cloud logs F-NNN` shows no sign-in error.
4. Disable the old version:
   ```
   gcloud secrets versions disable <old version number> --secret=sdd-claude-oauth-token --project=<project>
   ```
5. If the old value may have leaked, revoke it where it was issued as well (for an API key, the Anthropic Console). Disabling the version only stops the jobs reading it.

**Check:** `versions list` shows the new version enabled and the old one disabled.

**Undo:** if the new value fails, enable the old version again (`gcloud secrets versions enable`, with the same arguments as step 4) and disable the new one.

## 3. Build the image and deploy it

**When:**
- a file the image copies changes. The `COPY` lines in `tools/sdd-cloud/image/Dockerfile` list them: sdd-cloud's own code (`sdd_cloud/`, `job/`, `prompts/`), the image's scripts, `package.json` and `package-lock.json` (the warm npm cache), and the pinned driver package;
- or a note says "the image needs a rebuild".

Settings in `sdd-cloud.yaml` need no rebuild: the jobs read them from the run's checkout.

1. **Preview:** prints every command, and runs and writes nothing.
   ```
   sdd-cloud image build --dry-run
   ```
2. **Build:**
   ```
   sdd-cloud image build
   ```
   - It refuses if a file the image copies is not committed, and prints the commit it builds.
   - It builds in Cloud Build in the Australian region.
   - It writes the new digest into the `image_digest` line of `owner.tfvars`, printing the old and new values.
   - It runs `terraform plan`. It never applies.
3. **Deploy:** read the plan; it should change only each job's image. Then apply:
   ```
   terraform apply -var-file=owner.tfvars
   ```

**By hand, if the command cannot be used:** submit the build, read its digest, put it in `image_digest`, and apply.
```
gcloud builds submit --project=<project> --region=australia-southeast1 --gcs-source-staging-dir=gs://<state bucket>/build/source --config=tools/sdd-cloud/image/cloudbuild.yaml .
```
```
gcloud artifacts docker images describe australia-southeast1-docker.pkg.dev/<project>/sdd/sdd-cloud:build-<build ID> --format='value(image_summary.digest)'
```

With the optional build trigger on (`enable_build_trigger`, T055), pushing a tag that matches `build_trigger_tag` does step 2's build. Then set the digest by hand, and apply.

**Check:**
- `terraform plan -var-file=owner.tfvars -detailed-exitcode` exits 0.
- The job shows the new digest in its image:
  ```
  gcloud run jobs describe sdd-step --region=australia-southeast1 --project=<project>
  ```

**Undo:** put the old digest back in `image_digest` and apply. Step 2 printed it.
- The repository keeps only the newest `image_keep` images. Older digests are deleted, so an undo works only while the old image is among them.

## 4. Break a lease

**When:** `sdd-cloud status` lists a feature as `lease failed`, or a run is stuck and you want the feature back on the laptop. Breaking a lease gives the feature back with its branch as it was sent. Nothing from that run comes back; its outputs stay in the bucket.

1. Look first:
   ```
   sdd-cloud status
   ```
   ```
   sdd-cloud logs F-NNN
   ```
2. If the run is queued, or its execution is still running, cancel it first:
   ```
   sdd-cloud cancel F-NNN
   ```
   - The lease is then `held`. `sdd-cloud pull F-NNN` gives the feature back, and no break is needed.
   - `lease break` refuses a queued or running lease and says this.
3. Break the lease. It asks first, and only a person at a terminal can answer yes.
   ```
   sdd-cloud lease break F-NNN
   ```

**Check:**
- `sdd-cloud status` no longer lists the feature.
- `uv run tools/sdd.py status` shows it on the laptop, at the stage it was sent from.

**Undo:** none. To try the stage again, send it again: `sdd-cloud run F-NNN`.

## 5. Recover a failed run

**When:** `sdd-cloud status` lists the feature as needing action, or `sdd-cloud watch` printed a problem. `status` lists what needs action first, and each row ends with its next command. This table says what each one means.

| `status` shows | What happened | What to do |
|---|---|---|
| `lease failed` | The execution ended with no result, after Cloud Run's one retry. The dispatcher marks it, and the row's note says how the execution ended. | `sdd-cloud logs F-NNN` to see why, then break the lease (section 4). Send the stage again once the cause is fixed. |
| a problem, while `running` | An infrastructure error; Cloud Run is retrying. | Wait, with `sdd-cloud status`. If the lease is then `lease failed`, as above. |
| `failed at <step>` | A step of the stage failed. | `sdd-cloud pull F-NNN`, read the log, fix the cause, then `sdd-cloud run F-NNN`: it sends `retry:<step>`. |
| `stopped` | The agent stopped and wrote a stop note under `governance/stops/`. | `sdd-cloud pull F-NNN`, then read the note. A person decides; a restart needs a written decision (G10). |
| `usage-limit` | The Claude usage limit was reached. | `sdd-cloud pull F-NNN`, then `sdd-cloud run F-NNN` again once the limit resets. |
| `merge-conflict` | A branch named with `--merge` conflicted. | `sdd-cloud pull F-NNN`, resolve on the laptop, or send again with `--on-conflict builder` at a rejected gate. |
| `cancelled` | Someone cancelled the run. | `sdd-cloud pull F-NNN`. |
| `secret-found` | gitleaks found something in the run's outputs; they are held in `quarantine/<run ID>/`. | Read `quarantine/<run ID>/attempt-<n>/manifest.json`, which names each finding. Then see below. |
| `queued` for a long time | No slot is free, or the dispatcher is not running. | Check the dispatcher's executions (below). |

**A `secret-found` result:**
- **If every finding is a false positive:** release it. This asks first, and records who released it and why.
  ```
  sdd-cloud release-quarantine F-NNN --reason "<why none of the findings is a secret>"
  ```
- **If any finding is a real secret:**
  1. Break the lease (section 4).
  2. Rotate that secret (section 2).
  3. Delete the quarantined outputs for good, every version, because they hold the secret. This cannot be undone.
     ```
     gcloud storage rm --recursive --all-versions "gs://<state bucket>/quarantine/<run ID>/**"
     ```

**A run queued for a long time:** check that the dispatcher runs on its schedule (`dispatch_interval`):
```
gcloud run jobs executions list --job=sdd-dispatch --region=australia-southeast1 --project=<project> --limit=5
```

**Check:** `sdd-cloud status` no longer lists the feature as needing action.

**Undo:** not needed. Each step above leaves the feature on the laptop or sends it again.

## 6. Restore an object from an earlier version

**When:** an object in `<state bucket>` was overwritten or deleted by mistake, or by a lifecycle rule, and you need it back.

**How long they are kept:** the bucket is versioned. An overwritten or deleted object stays as an earlier version for `noncurrent_days` (yours: 7), then it is gone. A run's files, a gate suite's files and the laptop's driver state snapshots (`state/…`, phase 6) are deleted `run_retention_days` after they were written; events after `event_retention_days`. Each `sync-base`, `run` and `land` writes the newest snapshot again, so it goes only after that long without a sync. Then the starter starts nothing until the next `sync-base`, and its report says so.

**What may be restored:**
- **Safe:** a run's input or attempt folder (`features/F-NNN/runs/<run ID>/…`), an event (`events/…`), a draft or decision (`features/F-NNN/drafts/…`, `features/F-NNN/decisions/…`), a gate suite's files (`gate-suite/…`), and a base bundle (`base/…`).
- **Never restore:**
  - a lease (`features/F-NNN/lease.json`): use section 4 instead. An old lease could hand one feature to two places;
  - a queue entry (`queue/…`): send the run again instead;
  - the dispatcher's settings: `run`, `intake`, `sync-base` and `land` write them each time;
  - a driver state snapshot (`state/…`): run `sdd-cloud sync-base` instead, which sends the laptop's state as it is now.
- **Restore a whole folder, never one file of it.** Each folder's `manifest.json` holds the SHA-256 of its files, and `pull` checks them.

1. List the object's versions. Each version's URL ends in `#<generation>`.
   ```
   gcloud storage ls --all-versions gs://<state bucket>/<key>
   ```
2. Copy the version you want back over the key; it becomes the live object again. Quote the URL, because of the `#`.
   ```
   gcloud storage cp "gs://<state bucket>/<key>#<generation>" gs://<state bucket>/<key>
   ```

**Check:** `gcloud storage ls --all-versions` lists the restored object as the live one, and the command that needed it (`pull`, `status`, `gate-suite --report`) works.

**Undo:** the copy made a new version; the one it replaced is kept as an earlier version for `noncurrent_days`. Restore that one the same way.

## 7. Tear everything down

**When:** sdd-cloud is no longer wanted in this project. This deletes the jobs, the module's bucket and everything in it, the image repository, the credential secret, the logs bucket and the schedules. **It cannot be undone**, except by setting up again (section 1).

1. **Bring every feature back to the laptop.**
   - `sdd-cloud status` must list nothing queued, running or held.
   - For each feature: cancel it (`sdd-cloud cancel F-NNN`), pull it (`sdd-cloud pull F-NNN`), or break its lease (section 4).
2. **Keep what you want:** copy it from the bucket first, for example the gate suites' reports.
   ```
   gcloud storage cp --recursive gs://<state bucket>/gate-suite <a local folder>
   ```
3. **Let Terraform delete the jobs:** set `protect_jobs = false` in `owner.tfvars`, then apply. This changes nothing in Google Cloud; it only lifts Terraform's own deletion protection on the six jobs.
   ```
   terraform apply -var-file=owner.tfvars
   ```
4. **Empty the module's bucket**, every version. Terraform will not delete a bucket that holds objects. This cannot be undone.
   ```
   gcloud storage rm --recursive --all-versions "gs://<state bucket>/**"
   ```
5. **Delete everything the module made.** Read the list it shows, then answer yes.
   ```
   terraform destroy -var-file=owner.tfvars
   ```

**What stays (Inferred from the module):**
- **The APIs:** the module never turns them off (`disable_on_destroy = false`).
- **The deleted logs bucket:** Cloud Logging keeps it for 7 days, and its name cannot be used again until then.
- **What you made by hand:**
  - Terraform's state bucket. Delete it last, only after the destroy succeeded, because it holds the state;
  - the budget alert on the billing account;
  - a Cloud Build GitHub connection, if you made one for the build trigger (T055).
- **On the laptop:** each feature's `.sdd/cloud/` lease copies are gone once it is pulled or broken. Nothing in git changes.

**Check:** `terraform show` lists nothing, and the console's Cloud Run page lists none of the `sdd-` jobs.

**Undo:** none. Set up again (section 1).

## 8. Switch the credential mode (`auth_mode`)

**Why it takes steps** (tasks T070): the job reads its credential from the current mode's
secret, and switching mode replaces that secret (`terraform/secrets.tf`). The job keeps Terraform's
deletion protection (`terraform/jobs.tf`), so `create_jobs = false` cannot take it out while the
secret changes; provider 8.12.0 refuses with "cannot destroy job without setting
deletion_protection=false" (owner's apply, 8 Dec 2026). One full apply would point the job at a
secret that has no value yet. So the new secret and its value come first, then the job.

**Start no run during the switch:** between steps 2 and 4 the job still points at the old secret,
which step 2 removes.

From `tools/sdd-cloud/terraform`, to switch to `oauth_token` (the owner's switch of 8 Dec 2026;
ADR-SDDC-08) or to `api_key`:

1. Set `auth_mode` in `owner.tfvars`.
2. Create the new mode's secret and the agent's access to it, and nothing else. This also removes
   the old mode's secret and its value. Terraform warns that `-target` is for exceptional cases;
   this is one.
   ```
   terraform apply -var-file=owner.tfvars -target='google_secret_manager_secret_iam_member.agent_reads_credential[0]'
   ```
3. Add the new secret's value, typed or pasted on standard input, then Ctrl-D (never in shell
   history). For `oauth_token`, first run `claude setup-token` on the laptop: it prints a token for
   your Claude subscription.
   ```
   gcloud secrets versions add sdd-claude-oauth-token --project=<project> --data-file=-
   ```
   For `api_key`, the secret is `sdd-claude-api-key`.
4. Update the job in place, so it reads the new secret:
   ```
   terraform apply -var-file=owner.tfvars
   ```
5. Check that nothing is left to change (exit code 0):
   ```
   terraform plan -var-file=owner.tfvars -detailed-exitcode
   ```

To switch to `vertex`, no secret value is needed: set `auth_mode` and run step 4. Claude must be
enabled for the project on Vertex AI first (ADR-SDDC-08, option C). This has not been tried.

To go back to the earlier mode, switch again the same way.

**Status:** the steps above are the sequence given to the owner on 8 Dec 2026. Mark them Observed
here once a switch has run through them.

## 9. From an intent file to pull requests (phase 6)

**When:** you start a product, or a new body of work, from one intent file, and want the cloud to run its features to their pr gates by itself.

**What stays yours:** five acts (spec FR-64). The cloud does none of them; `tests/test_human_acts.py` checks each one (SC-12).
1. G0, the baseline approval (9.2).
2. The constitution gate (9.3).
3. Naming the features and waves the cloud may run, in DLG-001 (9.2).
4. The pr review, G5, after the pictures check (9.5).
5. Merge and push (9.6).

**Before you start:**
- The image carries `prompts/intake.md`: build and deploy it after T125 (section 3).
- Terraform is applied after T131, which adds the `state/` lifecycle rule (section 3, its Terraform step).
- The driver has driver change DR1 (`sdd replan`). Check with:
  ```
  uv run tools/sdd.py replan --help
  ```
- In `sdd-cloud.yaml`, `stage_classes.light` lists `intake` and `replan`. Set `auto_start` and `retry` as you want them (`docs/sdd-cloud-yaml.md`). Every `intake`, `run`, `sync-base` and `land` sends them to the dispatcher. The starter also reads `auto_start` from `sdd-cloud.yaml` as committed at the base, so commit any change there too.

### 9.1 Send the intent file

1. Write the intent as one Markdown file, with synthetic data only. It must hold this line on its own:
   ```
   Synthetic data only: this file names no real person, organisation, address, domain, record or secret.
   ```
2. Send it:
   ```
   sdd-cloud intake <intent file>
   ```
   It refuses, saying why, when:
   - a driver input (such as `features.yml`) has uncommitted changes;
   - the line is missing;
   - gitleaks finds anything. It names the rule and the line, never the value.

   Otherwise it prints `I-<id>: queued as run <run ID>`.

**Check:** `sdd-cloud status` lists `I-<id>`, and `sdd-cloud watch` prints its result. It ends in one of two ways:
- `awaiting g0`;
- `failed at <check>`: `drafts-only`, `drafts-missing`, `validate` or `waves-named`.

**Undo:** none needed. An intake changes nothing on the base; its drafts stay on `sdd/I-<id>`.

### 9.2 Bring the drafts back and approve G0 (acts 1 and 3)

1. Bring the drafts back:
   ```
   sdd-cloud pull I-<id>
   ```
   It checks out `sdd/I-<id>` in `.sdd/worktrees/I-<id>`, and prints your five steps with this repository's places.
2. Follow those steps:
   1. Read the drafts, `G0-pack.md` first.
   2. Move them into place on the base.
   3. In DLG-001, name the features or waves the cloud may run. This is act 3; only you edit that file.
   4. Approve G0 with the hash it prints, and check the approval.
   5. Commit on the base.
3. Push the base, then send it to the cloud:
   ```
   sdd-cloud sync-base
   ```

**If the run failed:** the report says why and where its log is. A `drafts-only` failure kept nothing. Otherwise fix the drafts yourself, or change the intent and send it again (9.1).

**Check:**
- The G0 approval passes the gate check:
  ```
  python3 governance/scripts/check_gate.py --gate G0 --baseline
  ```
- `sdd-cloud status` shows the starter's newest pass, which starts the constitution (9.3).

### 9.3 Automatic starts and the constitution (act 2)

While `auto_start.enabled` is on, each dispatcher pass with a free slot queues one starter pass. The starter works from the newest base and driver state in the bucket, and starts in this order:
1. the constitution run (C-0), once G0 is approved, if it has never run;
2. each replanning run (R-F-NNN) that a `land` left ready;
3. the ready features of `auto_start.waves` that DLG-001 names, up to `max_running`.

`sdd-cloud status` shows its newest report, with why each ready feature was not started.

**The constitution:**
1. C-0 stops at the constitution gate, which only you decide. Read its pack, then:
   ```
   sdd-cloud decide C-0 approve constitution
   ```
   The cloud then finishes the run, with no merge.
2. Bring it back and land it (9.6):
   ```
   sdd-cloud pull C-0
   ```
   ```
   sdd-cloud land C-0
   ```

No feature starts before C-0 is landed: the driver shows features as blocked until the constitution is closed.

**A stale snapshot:** the starter starts nothing, and its report names `sdd-cloud sync-base`, when either is true:
- the driver state in the bucket is not for the newest base;
- it was deleted after `run_retention_days` without a sync (section 6).

### 9.4 Retries

- **`retry.failed: 1`:** a run that ended `failed at <step>` is sent again, once.
- **`retry.usage_limit: true`:** a run stopped by the usage limit is sent again once its reset time has passed.
- **The limit:** never more than three failed attempts at one step, counting the job's own stage retry (G04).
- **Never retried:**
  - `secret-found`, `stopped`, `merge-conflict` and a failed status check;
  - an intake;
  - a feature on hold.

When the coordinator does not send a run again, `sdd-cloud status` lists it as needing action, with the reason and the next command. Then follow section 5.

### 9.5 At the pr gates (act 4)

1. Bring back every feature waiting at its pr gate:
   ```
   sdd-cloud pull --at-pr-gate
   ```
   - Each feature gets `pull`'s own report.
   - A feature that cannot be pulled (for example, uncommitted files in its worktree) does not stop the others. The command lists it last and exits with 1.
   - A feature held at any other gate stays in the cloud.
2. For each report that says `pictures: F-NNN changes screens`, run the laptop check (NFR-14):
   ```
   sdd-cloud pictures check F-NNN
   ```
3. Review the pr pack (G5), then decide on the laptop. Add `-m` and `--by` as for any gate.
   - **To approve:** `--no-run` keeps the feature on the laptop for `land`.
     ```
     sdd-cloud decide F-NNN approve pr --no-run
     ```
   - **To reject:** this sends the revise round to the cloud.
     ```
     sdd-cloud decide F-NNN reject pr -m "<what to change>"
     ```

### 9.6 Land (act 5)

Run it in your own terminal:
```
sdd-cloud land F-NNN
```

**It refuses, changing nothing, unless all of these hold:**
- you run it yourself, not from an agent session;
- the cloud no longer holds the run;
- the base is checked out and has an upstream remote;
- the pr gate is approved.

**Then it:**
1. merges the feature into the base with `sdd merge`, with replanning deferred (DR1). R-F-NNN is recorded as ready, for the cloud's next starter pass. A feature approved at pr with `--no-run` is first finished with `sdd advance`, the workflow's last step.
2. lists the commits that `git push <remote> <base>` would send, and asks y/N;
3. pushes the base;
4. sends the base, the driver state and the dispatcher settings to the cloud, as `sync-base` does.

Without a yes, or when the push fails, nothing is uploaded, and it prints the two commands that finish by hand: `git push`, then `sdd-cloud sync-base`.

**A run the laptop has already merged:** `land` skips the merge and goes on from step 2. This happens after an earlier `land` stopped at its question. It also happens after another driver command (`sdd merge`, `sdd advance` and others) merged a finished C-0 or R-F-NNN on the way.

**The constitution and replanning runs** land the same way, each after its own gate:
```
sdd-cloud land C-0
```
```
sdd-cloud land R-F-NNN
```

**A wave's replanning (R-W<n>):** landing the last replanning run of a wave closes the wave's last feature. With driver change DR2 applied ([proposal](proposals/defer-wave-replan.md); the owner's OK, 19 Dec 2026), `land` records the wave's replanning as ready, and the next starter pass sends it to the cloud. Its gate is always yours: the wave workflow marks it manual, and DLG-001 never delegates it. When it waits:
```
sdd-cloud decide R-W<n> approve replan
```
Then, when it has finished, `sdd-cloud pull R-W<n>` and `sdd-cloud land R-W<n>`. Landing it closes the wave.

**Until DR2 is applied,** landing a wave's last replanning run starts R-W<n> on the laptop, which runs Claude there.

**Check:**
- The newest commit on `<remote>/<base>` is the merge.
- The next starter pass takes R-F-NNN (`sdd-cloud status`).

**Undo, in words:** a pushed merge stays in the base's history. To take it back:
1. revert the merge commit on the base;
2. push it;
3. run `sdd-cloud sync-base`.

The feature stays merged in the driver's state; the driver's own `reset` does not undo a merge.

## 10. Two approvals per wave (phase 7)

**Not built yet (19 Dec 2026).** Section 10.1 is the set up the owner does first (tasks T148). The rest of this section comes with the commands, in T172.

### 10.1 Before you start: the GitHub App and the branch rules

**When:** once per repository, before you turn `coordination.wave_approvals` on. The cloud pushes `sdd/*` branches and opens each wave's pull request as a GitHub App, never as you (spec FR-89, Q26: A; plan D23; ADR-SDDC-19). Branch rules stop the app on the base and `main`.

**Make the app (in GitHub, as the repository's owner):**
1. Open your account's **Settings → Developer settings → GitHub Apps → New GitHub App**. For a repository in an organisation, use the organisation's settings instead.
2. Fill in:
   - **GitHub App name:** any free name; it is shown as the author of the cloud's pushes;
   - **Homepage URL:** the repository's own page;
   - **Webhook:** untick **Active**. The app receives nothing.
3. Under **Repository permissions**, set only these two:
   - **Contents:** Read and write;
   - **Pull requests:** Read and write.

   Leave everything else as **No access**. Metadata stays read-only, as GitHub requires.
4. Under **Where can this GitHub App be installed?**, choose **Only on this account**, then **Create GitHub App**.
5. On the app's page:
   - note the **App ID**;
   - under **Private keys**, choose **Generate a private key**. Your browser downloads a `.pem` file.
6. Choose **Install App**, then your account, then **Only select repositories**, and pick this repository.
7. The page you land on ends in `/installations/` and a number. Note that number: it is the installation ID.

**Store the key and the two numbers:**
1. Store the key as a new version of the app's secret. The command reads the newest key in your Downloads folder, and the secret's name from Terraform (T165 adds it):
   ```
   gcloud secrets versions add "$(terraform -chdir=/Users/karansai/code/srih-sdd-cloud/tools/sdd-cloud/terraform output -raw github_app_key_secret)" --data-file="$(ls -t ~/Downloads/*.private-key.pem | head -1)"
   ```
2. Move the downloaded `.pem` file to the Trash. The secret is now the only copy, and GitHub can make a new key at any time.
3. In `sdd-cloud.yaml`, under `github`, set `app_id` and `installation_id` to the two numbers, and `repository` to the repository's owner and name as in its address (`owner/name`). None of the three is a secret. Commit the change.
4. Only if you turned the egress allow list on (`enable_egress_allow_list`): add `github.com` and `api.github.com` to `egress_allowed_domains` in your tfvars, so the coordinator can push. Secret Manager is a Google API, which the list already allows.

**Add the branch rules (in GitHub, in the repository):**
1. Open **Settings → Rules → Rulesets → New ruleset → New branch ruleset**.
2. **Ruleset name:** `base and main: people only`. **Enforcement status:** Active.
3. **Bypass list:** add the **Repository admin** role, so your own `wave land` can still push. Do not add the app.
4. **Target branches:**
   - add **Include default branch**;
   - add the base branch by name, with **Include by pattern**.
5. **Branch rules:** tick **Restrict updates**, **Restrict deletions** and **Block force pushes**. Then choose **Create**.

**Check:**
- The ruleset lists both branches, and its bypass list holds only Repository admin.
- The app's page shows the two permissions, and it is installed on this repository only.
- `gcloud secrets versions list` on the app's secret shows one enabled version.

**Undo, in words:** uninstall the app from the repository and delete it in Developer settings. Disable the secret's versions. Delete the ruleset. The cloud then cannot push: each push it tries is refused, with the reason in `sdd-cloud status` (T164).
