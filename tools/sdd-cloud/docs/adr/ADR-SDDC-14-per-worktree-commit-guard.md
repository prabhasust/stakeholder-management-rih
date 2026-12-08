# ADR-SDDC-14 — A per-worktree hooks path refuses commits on a feature the cloud holds

- **Status:** Proposed, 8 Dec 2026. Not yet accepted; the product owner signs it (spec Q9).
- **Plan decision:** D14
- **Requirements driving it:** FR-25; SC-05
- **Context:** While the cloud holds a feature, a commit in its laptop worktree (by a person or by `snapshot-all.sh`) would fork the branch (plan risks K7 and K8).
- **Options considered:**
  - **A. `run` sets `git config --worktree core.hooksPath tools/sdd-cloud/hooks` for that worktree; the `pre-commit` hook there refuses with the `sdd-cloud pull` message; `pull` removes the setting.** Pros: affects only that worktree. Cons: `git commit --no-verify` skips it.
  - **B. Make the worktree's files read-only.** Cons: breaks tools that only read with write access, and is easy to undo by accident.
- **Decision:** A. **Observed** on 8 Dec 2026: `extensions.worktreeConfig = true`, no `core.hooksPath`, and no other git hooks in the repository, so nothing else is bypassed.
- **Consequences:** The lease and the driver adapter's refusals (FR-25) stay the main control; the hook catches the common mistake.
- **Reversal:** Unset the per-worktree setting.
- **Sources:** spec FR-25; plan sections 4 and 9.
