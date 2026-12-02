# Independent review: pr gate

Pass: 1

Blocking findings: 0

Scope: the code and tests F-011 added since `d08acd0` (81 files: `scripts/`, `infra/`, `tests/`, `contracts/environment-profile/`, `docs/`, `pipeline/proposed/`). Gate checks relied on: `check_gate.py --feature 011` passes for G3 and G4 (Observed). The G3 stale-plan item is `docs/architecture/architecture.md` (T069, told by the approved tasks); a person re-approves it here. G4 is not stale.

## Blocking
- None.

## Worth fixing
- `specs/011-azure-hosting-as-code/tasks.md` T068, T071, T075, T081 are unticked, and the notes say so honestly. The person must act or decide before merge:
  - T068/T081: parse `pipeline/proposed/infra.yml` as YAML, then install it as `.github/workflows/infra.yml` and add `infra` to the required checks.
  - T071: run `gitleaks detect --source . --config .gitleaks.toml --no-banner` and record the version. Not run in this branch.
  - T075: the literal criterion ("no path under `governance/`") cannot be met, because the feature's own approval and pack files sit there. I counted nine such paths since `d08acd0`, all under `governance/approvals/011-…` and `governance/packs/011-…`. None are under `environments/`, `.github/` or `.claude/`. The person should accept or reword the criterion. This matches SC-007, which concerns `environments/` and agent writes.
- `pipeline/proposed/infra.yml:24-28`: the Bicep binary is downloaded with `curl` and run with no checksum check. The pinned version is in `infra/tooling.json`, but a changed release asset would not be caught. Fix: record a SHA-256 for the pinned version in `infra/tooling.json` and verify it before `chmod +x`. Actions are referenced by tag (`actions/setup-node@v4`); follow whatever pinning the F-001 workflows use.
- `tests/infra/*`: these suites were never seen failing (implementation-notes "Not verified"). They pass now (71, Observed), but their strength is unproven. Fix: before approving, a person mutates one template (drop a tag, remove `RT-deny-all-outbound`, change `minProtocolVersion`) and sees the matching test fail.
- Implementation-notes deviation 1: TS-18 ("every property has a description") is relaxed to the top level, because the approved schemas lack nested descriptions. The product owner should either add descriptions by a G3 change request or accept the relaxation.
- Deviation 9: the six built-in role definition ids in the templates (e.g. `infra/modules/component.bicep:28-29`) are **Inferred** from memory and are not verified. S-01 `what-if` or `az role definition` must confirm them; a wrong id fails the deploy, not silently, but the tech lead should confirm.
- `scripts/hosting/describe-hosting.ts:81`: `insideRepository` treats any relative path starting with `..` as outside, including a folder named like `..foo` inside the repository. Low impact, so a one-line fix: compare against `..` followed by a path separator or equal to `..`. A symbolic link into the repository is also not resolved (a `realpath` would fix it).
- `infra/modules/log-store.bicep:23-24`: ingestion and query stay public in a private posture. This is a recorded decision (PD-03, D-14; `research.md` around line 115 on the Azure Monitor private link scope), so I do not raise it as blocking. The approver should note it against FR-013's "private routes wherever the platform offers them".
- Sandbox checks S-01 to S-10 (`implementation-notes.md`) are not run, so every claim about real Azure behaviour (private DNS zone placement, gateway health, routes RT-02/RT-09, TLS, CSP pass-through, budget currency AUD) is **Inferred**. The notes say this plainly; the G6 sandbox step covers them.

## Assumed defaults for the approver
None added by this run. The deviations table (implementation-notes rows 1 to 9) lists the decisions it asks a person to take.

## Checked and found sound
- Scope: files match the plan's structure. Extra files (`docs/adr/`, runbook, release notes, `types.ts`, `private-endpoint.bicep`, `infra.yml`) are listed and explained under "How to read this change". `ci.yml` is untouched; the infra job is proposed under `pipeline/proposed/`.
- Protected files: no change under `.github/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `prompts/`, `governance/harness|standards|baseline` since `d08acd0`. The `governance/` changes are this feature's own approvals and packs.
- Checks I ran: `npm run test` gives 72 files, 507 passed (Observed). `npm run test:infra` gives 10 files, 71 passed, so the pinned Bicep CLI was present (Observed). `check:profile` on `infra/profiles/ust-internal.proposed.profile.json` prints exactly 12 placeholders (budget amount, owner and cost centre for SIM-DEV, SIM-INT, SIM-DEMO and the mock hub) and ends `not-ready-to-deploy`. That matches SC-004, with no other problem.
- Output counts: the 12 placeholders match SC-004; the proposed profile holds three environments and one hub as FR-020/021 require.
- Code read: `rules.ts` (each FR-006 to FR-010, FR-013, FR-015, FR-016, FR-021, FR-025, FR-027 rule has its own function; reasons never quote a value other than a plain region name) and `describe-hosting.ts` (refuses a non-accepted profile, `--out` inside the repository, a client profile with the hub, schema and size limits on inputs, a version mismatch; writes only after every refusal check). The describe step spawns only the Bicep CLI, never `az`, and never signs in; `hosting-no-signin.test.ts` enforces this.
- Templates read: `network.bicep` (deny-all last in each group, routes named RT-01..RT-13) and `component.bicep` (own user-assigned identity, secrets as key vault references, a per-secret read grant, scale to zero by working hours, none for Production). `key-vault.bicep` (RBAC, purge protection, deny by default, public access off in the private posture), `container-registry.bicep` and the container apps environment (public access off), and the gateway TLS policy at `TLSv1_2` all agree with FR-011, FR-012 and FR-013.
- Readability: small single-purpose functions, glossary names, why-comments, a "How to read this change" section that matches the diff.
- Secrets and data: no secret, real identifier or non-Australian region found in code or fixtures (the residency and Graph scope checks pass per the notes; no Graph scope is added; no connector is set to live).
- `tasks.md` was changed only by ticking boxes (G4 still passes).
