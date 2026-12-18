# sdd-cloud phase 5 evidence (T058, and the image rebuild for T107)

**Needs input.** Of T058's three results, the residency check and the plan (exit 0) are in and pass. The secret scans have run on the state and on one run. The image's scan passed by construction (Inferred); its log lines are awaited from the `sdd-cloud` log bucket. The run sample's findings are false positives, recorded below; they point at a risk for the cloud job's own scan.

The owner ran the commands on 18 Dec 2026 and wrote the files below to `/tmp` on the laptop. The builder then re-ran the checks on those files, on the laptop, with no call to Google Cloud. Values that name the owner's project or buckets are left out.

## A. Image rebuild and apply (for T107)

- **Observed in the owner's `terraform show -json`, written 18 Dec 2026, 00:54 UTC:**
  - all six jobs (step heavy and light, dispatch, nightly, coordinate, gate suite) run the same image, digest `sha256:2ffe96e47ca0…`;
  - every job was updated at 00:53 UTC that day, by the apply;
  - every job keeps deletion protection (`protect_jobs` at its default, T057).
- **Inferred:** the image holds T107. `image build` refuses files the image copies that are not committed, and the worktree it ran from had T107 (`4ae7f177c3`) since 16 Dec. The build log, which names the commit it built, was not seen by the builder.
- A run sent before 00:53 UTC keeps the image it started with. F-030's run `F-030-20261218T003659-358e` started at 00:36 UTC, on the earlier image.

## B. T058's three results

| Check | Result | Evidence |
|---|---|---|
| `terraform plan -detailed-exitcode` returns 0 after apply | **Passed:** "No changes. Your infrastructure matches the configuration.", `exit 0` | the owner's run in the app's Terminal panel, 18 Dec 2026 (Observed by the builder) |
| Residency (T013's check) | **Passed:** "Every location is in Australia." One IAM member has no location, as IAM bindings never do. | `check_locations.py` on the owner's show file (Observed by the builder) |
| gitleaks: Terraform state | **Passed:** no leaks found, with the repository's `.gitleaks.toml` | `terraform state pull` file (Observed by the builder) |
| gitleaks: the image | **Passed by construction (Inferred); the log lines are awaited.** The image's last build step (`self-test.sh`, run with `set -euo pipefail`) scans every folder with gitleaks and exits 1 on any finding, which fails the build. The newest build made `sha256:2ffe96e47ca0…`, the deployed image, so its scan found nothing. `gcloud builds log` printed none of the self-test's lines: the module sends build logs to the `sdd-cloud` log bucket and excludes them from `_Default`, the only bucket that command reads (`terraform/logging.tf`). | the owner's run, 18 Dec 2026; the log bucket read is pending |
| gitleaks: a sample of run outputs | **22 findings, all false positives** (part C) | the newest run's folder, F-030's above (Observed by the builder) |

## C. The run sample's 22 findings

- **What was scanned:** the newest run's folder, copied while the run was still going. It held:
  - the inputs the laptop uploaded: the bundle, the state archive and their manifest;
  - attempt 1's checkpoint bundle and progress file.
  gitleaks opened the state archive (`--max-archive-depth 2`). It reads the bundles as binary, so the commits inside them were not checked here.
- **Where:** all 22 are rule `generic-api-key`, in one file of the input state archive: `worktree/.sdd-verify/verify.log`, the feature's test log, on two neighbouring lines. Nothing was found in attempt 1's files.
- **What they are:** the JSON field `srih_mentionKey` with a value of the form `<uuid>`. Checked without displaying any value: all 22 matches are version 5 UUIDs, 9 distinct.
  - The field is a mention's key, made from synthetic data: `mentionKeyOf` in `data/synthetic/activity-layout.ts` is `uuidV5(ACTIVITY_NAMESPACE, …)`.
  - The rule matches any field whose name holds "key" when its value's entropy is 3.5 or more. These UUIDs score 3.50 to 3.75.
  - **Not secrets.**
- **The risk (Inferred):** the cloud job scans its own outputs before upload with the same rules, and opens the state archive one level deep (`scan_archive`, `sdd_cloud/redact.py`).
  - `.sdd-verify/` is in `worktree_ignored_keep`, because the pr pack reads `verify.log`. So a run whose test log prints these mention rows ends `secret-found`, with its outputs quarantined.
  - That could happen to F-030's run. Releasing a quarantine is the owner's act: `sdd-cloud release-quarantine F-030 --reason "…"` (runbook section 5).
- **Ways to stop it, for the owner to choose:**
  1. In `.gitleaks.toml` (human-owned), let `generic-api-key` pass a value that is exactly a UUID, or pass the `srih_mentionKey` field.
  2. In the feature's tests, stop printing whole mention rows to the log.
  3. Leave it, and release each such quarantine after reading its manifest.

## D. Not yet recorded

- **T080:** the Cloud Run CPU quota in `australia-southeast1`. It must cover the 10 stage slots, plus 3 gate suites of 9 tasks at 8 vCPU each.
- **T057:** the owner follows `docs/runbook.md` once on the probe clone.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `tools/sdd-cloud/terraform/tests/check_locations.py` | base `fcd499d875` | n/a (code) |
| `.gitleaks.toml` | base `fcd499d875` | n/a (code) |
| `data/synthetic/activity-layout.ts` | base `fcd499d875` | n/a (code) |
