# Azure hosting as code (F-011): a guide for the person who places a profile and deploys

This folder describes the Azure hosting of the product. The templates hold no environment value: every value
comes from an **environment profile** (a JSON file) and a **references file** that you keep outside the
repository. An agent never applies, signs in or deploys; the steps marked *you* are yours (FR-023).

| Path | What it is |
|---|---|
| `environment.bicep` | One environment: web app, backend-for-frontend, background service, entry point, vault, registry, log store, budget |
| `mock-hub.bicep` | The shared mock hub (UST internal profile only) |
| `modules/` | One module per kind of resource, used by both templates |
| `profiles/ust-internal.proposed.profile.json` | The proposed UST profile: three simulation environments and one mock hub, with 12 placeholders |
| `tooling.json` | The pinned Bicep CLI version |

## What you need

- Node.js and npm as in `.nvmrc`, then `npm ci`.
- The Bicep CLI at the version in `tooling.json`, installed by you on the path (`bicep --version`). The tools here never download it.
- To deploy: a sign-in with just-in-time elevation to the subscriptions in the profile.

## 1. Place a profile

1. Copy `profiles/ust-internal.proposed.profile.json` to `environments/ust-internal.profile.json`.
2. Fill the 12 placeholders (the budget amount, the owner and the cost centre of SIM-DEV, SIM-INT, SIM-DEMO and MOCK-HUB). The owner and cost centre are a role, a team or a code, never a person or a mailbox.
3. Set `"status": "placed"`.
4. Check it: `npm run check:profile -- environments/ust-internal.profile.json`. You want `PROFILE CHECK: accepted` (exit 0). A profile with placeholders left is `not-ready-to-deploy` (exit 2). A refusal names the field and the reason, never the value.

## 2. Keep the references file outside the repository

It maps each `ref:` name to its real value (tenant, subscriptions, groups, mailboxes, host names, deploying identities). Its shape is `contracts/environment-profile/deploy-time-references.schema.json`. Never commit it. Before you use it, confirm and record for G6:

- each budget recipient is a group or role mailbox of the organisation that owns the environment;
- the tenant and subscriptions are the ones the profile's `dataStatement` says (UST's own for `synthetic-only`);
- each `deployingIdentity` is a **service principal**, never a person;
- no named access group is a UST support group.

## 3. Describe, preview, deploy (in this order)

`npm run hosting:describe -- --profile <file> --target <environment-name|mock-hub> --references <file> --artefacts <file> [--recovery] [--out <folder>]`

It checks the profile, resolves the references, compiles the template and writes `template.json` and `parameters.json` into a new folder **outside** the repository. It prints only `CERTIFICATE PENDING`, `GRANT PENDING` and `APPROVAL PENDING` lines and the folder; never a reference value.

Then, signed in through just-in-time elevation, run `az deployment sub what-if` and, after you have read it, `az deployment sub create` with `template.json` and `parameters.json`. Run the preview before **every** deploy and decide what to apply. Nothing here detects drift or repairs a half-applied deployment.

1. **Mock hub first.** Describe `mock-hub`. It prints `GRANT PENDING` and `APPROVAL PENDING` lines because no environment exists yet. Preview and deploy.
2. **Each environment** (`SIM-DEV`, `SIM-INT`, `SIM-DEMO`): put the hub's two resource identifiers in `mockHubLink` in your references file, describe, preview, deploy. It prints `CERTIFICATE PENDING: <environment>`: the first pass has no entry point.
3. **Certificate.** Import the environment's TLS certificate into its key vault, add the environment's name to `importedCertificates`, describe again, preview, deploy. The second description holds the entry point. The UST platform owner renews the certificate in the vault before it expires.
4. **Hub again.** Add each environment's component principals to `componentPrincipals` and its pending connection names to `mockHubConnections`, describe `mock-hub` again, preview, deploy. No `PENDING` line should remain; the mock-key grant is made and the connections are approved.
5. Run the sandbox checks S-01 to S-10 (`specs/011-azure-hosting-as-code/research.md`, R-13) and record the results for G6.

## Recovery

Describe the same target with `--recovery`. It uses the recovery region and the recovery resource group, key vault and registry names from the profile. The primary's resources are assumed gone: you re-supply the secrets and import the certificate again.

## Rollback

Delete the environment's resource group, and the mock hub's. Key vaults stay soft-deleted for their retention period (purge protection is on), so redeploying to the same name within that period needs the vault recovered, not recreated. No business record is held in any of these resources.

## What the check cannot see

The check works on the profile alone. It cannot see whether a service is offered in a region, a subscription's quota, or the value behind a reference. It does **not** test the registry size: the `private` posture needs a Premium registry for a private endpoint, and **only the deployment preview (sandbox check S-01) catches a size that cannot take a private route**.

## Tenant-side set-up (yours, outside this code)

- Make each `elevation` group's eligible, time-limited role assignment in the tenant (just-in-time elevation). The hosting grants those groups nothing.
- Add the right people to the `readers` and `securityReaders` groups.
- Do not name a UST support group in any access group.
