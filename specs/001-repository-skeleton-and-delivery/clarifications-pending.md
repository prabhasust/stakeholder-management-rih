# Clarifications pending — Repository Skeleton and Delivery Pipeline

**Status:** Resolved

## 1. Pipeline trigger events

- **Question (Proposal):** Which repository events count as "every change" for pipeline execution?
- **Why it matters:** **Source:** F-001-brief requires the pipeline to run on every change. **Proposal:** The event choice determines whether branch updates and pull requests receive the required checks and changes the pipeline validation scenarios.
- **Proposal options:**
  - A. Every branch push and every pull request update.
  - B. Pull request updates only.
  - C. Pushes to the default branch only.
- **Recommended default (Proposal):** A. Running on both pushes and pull request updates best matches "every change" and exposes failures before merge.
- **Disposition:** **Approved decision:** Option A — run the pipeline on every branch push and every pull request update.
- **Recorded by/date:** Product owner, spec-feedback-1.md, 2026-11-30.

## 2. Local-start failure behavior

- **Question (Proposal):** What should the local-start command do if a runnable placeholder fails to start?
- **Why it matters:** **Source:** F-001-brief requires one command to start everything locally. **Proposal:** The command's result must distinguish a complete startup from a partial startup.
- **Proposal options:**
  - A. Report failure if any runnable placeholder fails to start.
  - B. Continue starting other placeholders and report success with warnings.
  - C. Stop immediately at the first startup failure.
- **Recommended default (Proposal):** A. A failure result avoids presenting a partial startup as successful while allowing all startup results to be observed.
- **Disposition:** **Approved decision:** Option A — attempt to start the remaining runnable placeholders, then report failure overall if any placeholder fails.
- **Recorded by/date:** Product owner, spec-feedback-1.md, 2026-11-30.

## Sources used

| Path or source | Version | SHA-256 (first 12) |
|---|---|---|
| Current task input (F-001-brief) | v1, 2026-11-30 | Not a file |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `32138aa29f9a` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `specs/001-repository-skeleton-and-delivery/spec.md` | Draft | `b430bbff9fcf` |
