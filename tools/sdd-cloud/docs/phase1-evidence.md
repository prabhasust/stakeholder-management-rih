# sdd-cloud phase 1 evidence (T020)

**Needs input.** The builder's in-image checks (part A) are waiting for the laptop to be free of
feature test runs (owner rule 3). The owner's cloud steps (part C) follow them. Phase 1 stops after
this file is complete: the owner reviews it and decides Q13 from the screenshot comparison
before anything else is built.

Labels: **Observed** (run and seen), **not run yet**.

## A. Builder: inside the built image

| Check | Command (from the repository root) | Result |
|---|---|---|
| Image builds; self-test passes (T004) | `docker build -f tools/sdd-cloud/image/Dockerfile -t sdd-cloud:local .` | not run yet |
| Round trip inside the image (T017) | `docker run --rm -e PYTHONDONTWRITEBYTECODE=1 -v "$PWD":/src:ro -w /src sdd-cloud:local uv run --quiet --with pytest --with pyyaml --with google-cloud-storage==3.17.3 --with google-cloud-run==0.16.3 pytest -p no:cacheprovider tools/sdd-cloud/tests/test_round_trip.py -q` | not run yet |
| Peak memory of the in-image round trip | `docker stats` while it runs | not run yet |

## B. Builder: owner screenshot script, laptop and image (spec Q13, Q14, R17, R18)

`npm run test:e2e:shots-after` on the same commit, once on the laptop (installed Google Chrome) and
once in the image (Playwright's Chromium, Roboto). Pictures side by side, each difference listed,
each run's browser recorded.

| Run | Browser | Pictures | Result |
|---|---|---|---|
| Laptop | not run yet | | |
| Image | not run yet | | |

Differences: not run yet.

## C. Owner: the cloud round trip

Run from `/Users/karansai/code/srih-sdd-cloud` unless stated. Values in `<angle brackets>` are
yours and stay out of git. Nothing here touches a real feature, branch or `.sdd/` folder.

1. **Terraform state bucket** (once, by hand; ADR-SDDC-11):
   ```
   gcloud storage buckets create gs://<terraform state bucket> --project=<project> --location=australia-southeast1 --uniform-bucket-level-access --public-access-prevention
   gcloud storage buckets update gs://<terraform state bucket> --versioning
   ```
2. **First apply, without the job** (the image does not exist yet; plan risk K9):
   ```
   cd tools/sdd-cloud/terraform
   cp examples/owner.tfvars.example owner.tfvars      # fill in; image_digest can stay a placeholder of the right form for now
   terraform init -backend-config="bucket=<terraform state bucket>"
   terraform apply -var-file=owner.tfvars -var=create_jobs=false
   ```
3. **Build and push the image** in Australia (verification-notes.md item 4), then read its digest:
   ```
   gcloud builds submit --project=<project> --region=australia-southeast1 --gcs-source-staging-dir=gs://<state bucket>/build/source --config=tools/sdd-cloud/image/cloudbuild.yaml .
   gcloud artifacts docker images describe australia-southeast1-docker.pkg.dev/<project>/sdd/sdd-cloud:build-<build ID> --format='value(image_summary.digest)'
   ```
4. **Add the credential** (typed or pasted on standard input, then Ctrl-D; never in shell history):
   `gcloud secrets versions add sdd-claude-api-key --project=<project> --data-file=-`
5. **Second apply, with the job:** set `image_digest` in `owner.tfvars`, then
   `terraform apply -var-file=owner.tfvars`
6. **Residency check after the apply:**
   ```
   terraform show -json > /tmp/sdd-cloud-show.json
   python3 tests/check_locations.py /tmp/sdd-cloud-show.json
   ```
7. **Object store contract against the real bucket (T019):**
   ```
   gcloud auth application-default login
   SDD_CLOUD_TEST_BUCKET=<state bucket> SDD_CLOUD_TEST_PROJECT=<project> uv run --python 3.11 --with pytest --with pyyaml --with google-cloud-storage==3.17.3 --with google-cloud-run==0.16.3 pytest tools/sdd-cloud/tests/test_gcp_contract.py -q
   ```
8. **Probe clone** with a one-feature manifest, on its own branch:
   ```
   git clone --branch chore/sdd-cloud /Users/karansai/code/srih-sdd-cloud /tmp/sdd-cloud-probe
   cd /tmp/sdd-cloud-probe
   git checkout -b probe/sdd-cloud
   ```
   Replace `features.yml` with the F-900 probe manifest (`tools/sdd-cloud/tests/driver.py`,
   `PROBE_MANIFEST`), set `base_branch: probe/sdd-cloud` in `sdd-cloud.yaml`, commit both, then:
   ```
   export SDD_HOME=/tmp/sdd-cloud-probe SDD_MANIFEST=/tmp/sdd-cloud-probe/features.yml
   export SDD_CLOUD_PROJECT=<project> SDD_CLOUD_BUCKET=<state bucket>
   uv run tools/sdd.py constitution --skip
   ```
9. **Spec stage in the cloud.** Phase 1 has no dispatcher, so you start the execution:
   ```
   uv run tools/sdd-cloud/sdd-cloud.py run F-900          # prints the run ID
   gcloud run jobs execute sdd-step --project=<project> --region=australia-southeast1 --update-env-vars=SDD_RUN_ID=<run ID>,SDD_FEATURE=F-900,SDD_JOB_KIND=step --wait
   uv run tools/sdd-cloud/sdd-cloud.py pull F-900
   ```
10. **Approve locally, then the plan stage:** `uv run tools/sdd.py approve F-900 spec`, then step 9
    again, and `pull`.

Record for each stage: the tree hash (`git -C .sdd/worktrees/F-900 rev-parse HEAD^{tree}`),
`sdd status`, the review pack and approval files, the execution's peak memory (Cloud Run console,
execution metrics) and how long each step took.

## D. Results

Not run yet.

## Sources used

| Source | Version |
|---|---|
| `tools/sdd-cloud/docs/tasks.md` T020; plan sections 4, 6, 10 | branch `chore/sdd-cloud` at `f231cdec` |
| `tools/sdd-cloud/docs/verification-notes.md` | `b3026c19` |
