# F-011 Runbook: Azure hosting as code

Read this with `infra/README.md`. Every step names a command of `specs/011-azure-hosting-as-code/contracts/commands.md` or a person. No agent runs any of it.

## Run

| Step | Who | Command or action |
|---|---|---|
| Check a profile | Platform owner | `npm run check:profile -- <profile-file>` (commands.md section 1) |
| Describe the hosting | Platform owner | `npm run hosting:describe -- --profile … --target … --references … --artefacts …` (commands.md section 2) |
| Preview, then deploy | Platform owner, through just-in-time elevation | `az deployment sub what-if`, then `az deployment sub create` (commands.md section 3) |
| Two passes: hub, environments, certificate, hub again | Platform owner | `infra/README.md` section 3 |

## Monitoring

| What | Where | Who |
|---|---|---|
| Budget alerts at 70% of forecast and 90% of actual cost | The recipients named in the profile (groups or role mailboxes) | Cost owner |
| Application health | Probes on `/health` for each component and the hub; Application Insights in each environment | Platform owner |
| Logs and security events | Each environment's own Log Analytics workspace (`securityReaders` group read access); sending to the security tool is F-008's | Security lead |
| Entry point certificate expiry | **UST platform owner** renews the certificate in the environment's key vault before it expires. Expiry alerting is an item for the deployment feature | Platform owner |

## Recovery (primary region unavailable)

1. Describe the same target with `--recovery` (commands.md section 2). It uses the recovery region and recovery names from the profile.
2. Preview and deploy as above. The primary's resources are assumed gone.
3. Re-supply the secrets and import the certificate again; add the environment's name to `importedCertificates` and describe once more (the recovery key vault is empty, so `CERTIFICATE PENDING` prints again).
4. Time the restore against the four-hour target (NFR-AVL-04); sandbox check S-08.

## Rollback

Code: revert the merge commit; nothing was deployed by an agent. Deployed resources: a person deletes the environment's resource group and the mock hub's. Key vaults stay soft-deleted for their retention period.

## Not covered here

Drift detection, half-applied deployments, container image builds and the pipeline are the deployment feature's, not this one's (decision D-03).
