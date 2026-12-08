# ADR-SDDC-07 — The image carries the tools; the driver and prompts come from the restored commit

- **Status:** Accepted, 8 Dec 2026, by Prabha Periasamy, product owner: "I sign ADR-SDDC-01 to 15" (typed in the sdd-cloud review session and relayed to this session). The signature covers this record as it stood at commit `1715b684`.
- **Plan decision:** D7
- **Requirements driving it:** FR-01, FR-02, FR-05; NFR-14
- **Context:** The driver (`tools/sdd.py`), workflows, prompts, `.specify/` and `.claude/` change often on the base branch. A stage must run with the same copies the branch was built with, as on the laptop.
- **Options considered:**
  - **A. The image holds the toolchain (Node, Python, Spec Kit, Claude Code, browsers, gitleaks, fonts); the job runs the driver, workflows, prompts and hooks from the commit it restored.** Pros: no drift; a merged prompt change needs no image rebuild. Cons: the job depends on the restored commit having a working driver.
  - **B. The image holds its own copy of everything.** Cons: copies drift from the branch, and every prompt change needs a rebuild.
- **Decision:** A. The image also keeps one pinned copy of the SDD package for its self-test and for a repository that lacks one; each run records which copy it used.
- **Consequences:** Each outcome records the SHA-256 of the driver and workflow that ran. The project's `.claude/settings.json` permissions and hooks apply in the job exactly as on the laptop.
- **Reversal:** Run the image's copy instead; record that in each outcome.
- **Sources:** spec FR-02, R4; plan section 11.
