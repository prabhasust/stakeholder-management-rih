# Command contract: profile check and hosting description (F-011)

The feature exposes two local commands and no network interface. Both read files, write nothing
except the describe output folder, need no sign-in and make no network call (FR-005, FR-023).

## 1. `npm run check:profile -- <profile-file> [--json]`

| Item | Contract |
|---|---|
| Input | One profile file path. Read as UTF-8 JSON. Limit: 256 KiB (Proposal); a larger file is `refused` with `profile-unreadable` and not parsed |
| Output, default | One line per reason and per placeholder, then a last line `PROFILE CHECK: accepted`, `PROFILE CHECK: not-ready-to-deploy` or `PROFILE CHECK: refused` |
| Output, `--json` | One JSON document matching [`profile-check-result.schema.json`](./profile-check-result.schema.json); no undeclared property |
| Exit code | `0` accepted; `1` refused; `2` not-ready-to-deploy; `64` usage error (no file argument, unknown option) with a usage line on standard error |
| Values printed | Never a value for `secret-value`, `literal-in-reference-field` or `identifier-shaped-value`. A value is printed only for `region-not-australian` and only under the pattern in the result schema (FR-006, FR-007, FR-025) |
| Authentication, authorisation (401, 403) | Not applicable: local command, no caller identity, no network. Access to the file is the operating system's |
| Rate limits (429) | Not applicable: local command, no shared service |
| Side effects | None. Reads one file and the schema |

## 2. `npm run hosting:describe -- --profile <file> --target <environment-name|mock-hub> --references <file> --artefacts <file> [--recovery] [--out <folder>]`

| Item | Contract |
|---|---|
| Input | The profile (as above); the target (an environment `name` in the profile, or `mock-hub`); the references file ([`deploy-time-references.schema.json`](./deploy-time-references.schema.json), limit 64 KiB); the artefacts file (`{"webApp": "<image>", "bff": "<image>", "backgroundService": "<image>"}` or `{"mockHub": "<image>"}`, each an image reference in the environment's own registry, limit 4 KiB) |
| Preconditions | The profile check result is `accepted`. Anything else stops the command with exit `1` and the check output, and writes nothing |
| Refusals (exit `1`, nothing written) | Unknown target; target `mock-hub` for a profile of kind `client`; an `importedCertificates` entry that is not an environment name in the profile; a named reference with no value in the references file (names the reference, never a value); a references or artefacts file that does not match its schema; a `componentPrincipals` key that is not a component identity name of a served environment; `--out` inside the repository folder |
| Two-pass mock hub | The hub's grants (G-07) and connection approvals need values that exist only after the environments are deployed. For target `mock-hub`, a served component identity with no entry in `componentPrincipals` is **not** a refusal: the line `GRANT PENDING: <identity name>` is printed and no grant is described for it. In the same way, `APPROVAL PENDING: <environment name>` is printed for a served environment with no entry in `mockHubConnections`. A person describes and deploys the hub again once the values exist (quickstart section 4) |
| Entry point certificate (two passes, plan PD-10) | An environment whose name is not in `importedCertificates` is described **without** its entry point (no gateway, no public IP, no entry point role assignment), and the line `CERTIFICATE PENDING: <environment name>` is printed; this is not a refusal. A person imports the certificate into the environment's key vault, adds the environment's name to `importedCertificates`, and describes it again; the second description holds the entry point. The platform owner renews the certificate in the vault (an operating task, as AZ-06 rotation is) |
| Recovery (`--recovery`) | Describes the same target with the profile's recovery region in place of the primary region and `recoveryResourceNames` in place of the resource group, key vault and registry names. The template is the same. The description holds no secret and no certificate: a person re-supplies both (FR-017, D-20). The `CERTIFICATE PENDING` line is printed again, because the recovery key vault is empty |
| Output | Folder (default: a new folder under the operating system's temporary folder) holding `template.json` (from `bicep build`) and `parameters.json`; any `GRANT PENDING`, `APPROVAL PENDING` and `CERTIFICATE PENDING` lines; last line `HOSTING DESCRIPTION WRITTEN: <folder>` |
| Values printed | None of the reference values; the folder path only |
| Exit code | `0` written; `1` refused; `3` Bicep CLI missing or not the pinned version (names the pinned version, `infra/tooling.json`); `64` usage error |
| Authentication, authorisation, rate limits | Not applicable, as for command 1. It never runs `az`, never signs in and never deploys |

## 3. What a person runs next (not part of this feature's code)

`az deployment sub what-if` and `az deployment sub create` with `template.json` and `parameters.json`,
signed in through just-in-time elevation (FR-018). A person runs the preview before every deploy and
decides what to apply; this feature detects no drift and handles no half-applied deployment (FR-023,
D-03). See [`../quickstart.md`](../quickstart.md),
section 4. Agents never run these (FR-023, guardrail GR-S10).
