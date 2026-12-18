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

**How long they are kept:** the bucket is versioned. An overwritten or deleted object stays as an earlier version for `noncurrent_days` (yours: 7), then it is gone. A run's files and a gate suite's files are deleted `run_retention_days` after they were written; events after `event_retention_days`.

**What may be restored:**
- **Safe:** a run's input or attempt folder (`features/F-NNN/runs/<run ID>/…`), an event (`events/…`), a draft or decision (`features/F-NNN/drafts/…`, `features/F-NNN/decisions/…`), a gate suite's files (`gate-suite/…`), and a base bundle (`base/…`).
- **Never restore:**
  - a lease (`features/F-NNN/lease.json`): use section 4 instead. An old lease could hand one feature to two places;
  - a queue entry (`queue/…`): send the run again instead;
  - the dispatcher's settings: `run` writes them each time.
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
