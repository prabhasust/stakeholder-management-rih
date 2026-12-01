# ADR-001: Read scenario files with js-yaml 4.3.2

**Status**: Approved by the product owner (tech lead role) on 2026-12-01 at plan feedback 1; change request CR-F043-01 raised in `../change-requests.md`; in force when G3 is approved | **Date**: 2026-12-01 | **Feature**: F-043 | **Decision ID in plan**: PD-09 | **Licence**: MIT

## Change at pr gate feedback 1 (2026-12-01): use the declared `yaml` package, not `js-yaml`

**Decision (product owner, tech lead role, pr feedback 1, decision 2)**: scenario files, the contract files and the canary list are read with the `yaml` package (2.8.0), which the base branch now declares as a dependency. `js-yaml` is removed from `devDependencies` and is no longer a direct dependency. One YAML library is used across the repository.

- What changed in code: one helper, `mocks/shared/parse-yaml.ts`, reads YAML with the `core` schema; aliases are refused when the document is turned into values (`maxAliasCount: 0`) and any warning, such as an unknown tag, is an error. `mocks/scenario-engine/js-yaml.d.ts` is deleted because `yaml` ships its own types. The 64 KB cap, the shared-node check and the validator are unchanged (threat TM-01).
- Why the "Alternatives" row for `yaml` below no longer holds: it was rejected only because it was not in the lock file. It is now declared, so no new code is added by using it.
- Everything below this section is the original decision, kept as the record of why `js-yaml` was first chosen. Where it says `js-yaml`, read `yaml`; the rollback line becomes "revert `mocks/shared/parse-yaml.ts` and its three callers".

## Context

SIM-RT-02 and F-043 FR-002 require scenarios as plain-text YAML files a business analyst can read. Node.js 24.18.0 has no YAML reader. AGENTS.md requires an ADR and a G3 change request for a new dependency, and constitution P15 requires radar approval or an approved ADR. The technology radar v2.7.0 lists no YAML library.

**Observed**: `package-lock.json` already holds `js-yaml` 4.3.2 (licence MIT, one dependency `argparse` 2.x) as a transitive dev dependency of `@eslint/eslintrc`. It is installed on every developer machine and CI runner today.

## Decision

Add `js-yaml` 4.3.2 to `devDependencies` with an exact pin. Use it only in `mocks/scenario-engine/scenario-file.ts` (and the proxy's catalogue read in `mocks/direct-call-proxy/proxy-settings.ts`), always with the JSON schema, so only strings, numbers, booleans, null, lists and maps are produced. Type it with a local declaration file `mocks/scenario-engine/js-yaml.d.ts` covering the two functions used, so `@types/js-yaml` is not added. It never enters shipped code (`mocks/` rule in `.dependency-cruiser.cjs`).

## Consequences

- No new code is downloaded: the same version is already locked; only its role changes from transitive to direct.
- If ESLint later drops or changes its `js-yaml` version, the direct pin keeps scenario reading stable.
- Safety controls stay in F-043's code: 64 KB file cap, JSON schema, closed keys and counts (threat TM-01).
- Rollback: remove the line from `devDependencies`; the transitive copy remains for ESLint.

## Alternatives considered

| Option | Why not chosen |
|---|---|
| `yaml` (eemeli) | Not in the lock file; adds new code to the install |
| Hand-written YAML subset reader | Harder for the human pair to read and maintain (P2); easy to get wrong |
| JSON scenario files | SIM-RT-02 names YAML |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `package-lock.json` | As on branch `sdd/F-043` | `325c79d6dd71` |
| `.dependency-cruiser.cjs` | As on branch | `665149f08819` |
