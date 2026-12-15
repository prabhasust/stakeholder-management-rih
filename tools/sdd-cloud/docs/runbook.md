# sdd-cloud runbook

**Started early, on 8 Dec 2026, for the one procedure phase 1 needed. T057 writes the rest in
phase 5** (set up, rotate secret values, build the image, break a lease, recover a failed run,
restore an object, tear down).

## Switch the credential mode (`auth_mode`)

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
