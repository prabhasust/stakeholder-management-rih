# Quickstart: validate F-011 (Azure Hosting as Code)

Runnable checks that prove the feature works. Sections 1 to 3 need no tenant and no sign-in.
Section 4 is for a person only. Contracts: [contracts/commands.md](./contracts/commands.md).

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (`.nvmrc`), then `npm ci`.
- For section 3 only: the Bicep CLI at the version in `infra/tooling.json`, installed by a person
  under `.tools/bicep/` or on the path (ADR-005). `bicep --version` prints that version.

## 1. The profile check (Stories 1 and 4)

```text
npm run check:profile -- infra/profiles/ust-internal.proposed.profile.json
```

Expected: 12 placeholder lines (budget amount, owner, cost centre for SIM-DEV, SIM-INT, SIM-DEMO and
MOCK-HUB), no reason lines, last line `PROFILE CHECK: not-ready-to-deploy`, exit code 2 (SC-004).

```text
npm run check:profile -- tests/fixtures/f011/ust-internal.filled.profile.json --json
```

Expected: `{"result":"accepted", ...}`, exit code 0.

```text
npm run test -- tests/unit/profile-check
```

Expected: TS-01 to TS-19, TS-43, TS-45 and TS-46 pass, including every non-Australian region in the residency list
(SC-001) and no secret or identifier value in any output (SC-008).

## 2. One description, any profile (Story 2)

```text
npm run test -- tests/unit/hosting-parameters
```

Expected: TS-20 to TS-24, TS-42, TS-44 and TS-47 pass: parameters for the UST fixture and the client fixture come
only from their profiles; the client one has no mock hub link; no environment value is found in the
templates (SC-002, SC-003).

## 3. The hosting rules (Story 3; needs the Bicep CLI)

```text
npm run test:infra
python3 governance/scripts/check_residency.py
```

Expected: `bicep lint` reports no error; TS-25 to TS-41 pass (one entry point, deny-by-default
routes, tags, budgets, scale to zero, own log store, health probes, deploying identity scope, mock key
grant); `RESIDENCY CHECK PASSED`.

## 4. For a person only: place, preview and deploy

Agents never do this section (FR-023).

1. Copy `infra/profiles/ust-internal.proposed.profile.json` to `environments/ust-internal.profile.json`.
   Fill the 12 placeholders; set `"status": "placed"`. Run section 1 on it: `accepted`.
2. In your own store outside the repository, write the references file
   ([schema](./contracts/deploy-time-references.schema.json)) and the artefacts file. Before using
   the references, confirm and record for G6: each alert recipient is a group or role mailbox of the
   organisation that owns the environment, never a person or an outside address (FR-010); the
   `tenant` and `subscription` references point into the tenant the profile's `dataStatement` says
   (UST's own for `synthetic-only`, the client's for `client-tenant-subscriptions`); each
   `deployingIdentity` reference points to a **service principal**, never a person (FR-018, FR-026,
   PD-08); and no named access group is a UST support group (FR-018, D-22).
3. Describe the mock hub first. It prints `GRANT PENDING` and `APPROVAL PENDING` lines, because no
   environment exists yet:
   `npm run hosting:describe -- --profile environments/ust-internal.profile.json --target mock-hub --references <your store>/refs.json --artefacts <your store>/hub-images.json`
4. Sign in through just-in-time elevation, then `az deployment sub what-if` with the written
   `template.json` and `parameters.json`. Check S-01. Run the preview before every deploy and decide
   what to apply: nothing here detects drift or repairs a half-applied deployment (FR-023, D-03).
   Deploy only what you approved.
5. Add the hub's resource identifiers to `mockHubLink` in the references file, then describe,
   preview and deploy each environment (target `SIM-DEV`, `SIM-INT`, `SIM-DEMO`). Each prints
   `CERTIFICATE PENDING: <environment name>`: the first pass has no entry point (PD-10).
6. For each environment: import its TLS certificate into the environment's key vault, add the
   environment's name to `importedCertificates` in the references file, then describe, preview and
   deploy it again. The second description holds the entry point. The platform owner renews the
   certificate in the vault before it expires.
7. Add each environment's component principal identifiers to `componentPrincipals` and its pending
   connection names to `mockHubConnections`. Describe and deploy the mock hub again: no `PENDING`
   line remains, grant G-07 is made and the connections are approved.
8. Run sandbox checks S-02 to S-10 (`research.md` R-13) and record the results for G6.

Recovery (`--recovery`): describe the same target with `--recovery` to redeploy into the recovery
region under the recovery resource group, key vault and registry names. The primary's resources are
assumed gone; re-supply the secrets and import the certificate again (FR-017, D-20).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `package.json` | Repository | `ba49df9f2c24` |
