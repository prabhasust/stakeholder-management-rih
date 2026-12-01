#!/usr/bin/env python3
"""Record, with proper authority, your decision on who writes the synthetic content.
A PERSON runs this, from the repository root:

    python3 governance/packs/decisions/apply-ai-writer-decision.py

Why: you approved the build's coding agent to write the invented synthetic content (ADR-003 in
feature F-003). That agent is an outside AI service not hosted in Australia, which conflicts with
NFR-AI-01 and the constitution's AI principle. An ADR inside a feature is not enough authority to
set a constitution rule aside, so every later stage keeps raising the conflict. The charter's route
for an exception is a waiver with a compensating control and an expiry. This script writes one and
records the decision in the baseline manifest, where reviewers are told to look.

It changes human-owned files:
  1. writes waiver WVR-002 to governance/decisions/
  2. adds decision 4 to "Decisions for this build" in the baseline manifest
  3. re-binds your G0 approval to the changed manifest (running this is you re-approving it)
  4. copies the manifest, G0 and the waiver into F-003's working folder, if it exists,
     so the run in progress sees them

Safe to run twice. It commits nothing.
"""
import hashlib
import re
import shutil
import sys
from pathlib import Path

MANIFEST = Path("governance/baseline/BASELINE-MANIFEST.md")
G0 = Path("governance/approvals/project/G0.yaml")
WAIVER = Path("governance/decisions/WVR-002-build-time-ai-writer.md")
WORKTREE = Path(".sdd/worktrees/F-003")

WAIVER_TEXT = """# Waiver WVR-002 — build-time AI writer for synthetic content

- **Rule being waived:** NFR-AI-01 (AI processing stays in Australia) and the constitution's AI
  principle, for one build-time activity only. NFR-AI-02 (no AI vendor other than Microsoft without
  the client's approval) is noted: the coding agent is a Microsoft product.
- **What is allowed:** the build's approved coding agent writes the invented synthetic content of
  the synthetic data pack (feature F-003), once, at build time. The result is committed as static
  files. Nothing else is covered: no AI in the hub, no AI in a mock at run time, no client data.
- **Why the rule cannot be met now:** no Australian-hosted writing tool is approved for the build,
  and realistic invented content is needed for development, integration tests and the AI tests.
- **Risk and who carries it:** prompts carry real organisation names and public facts outside
  Australia. They carry no client information and no real person. The product owner carries it.
- **Compensating controls:** prompts are limited to public facts recorded in the world facts file;
  every prompt, model setting, source fact, safety decision, output and hand-edit is kept in the
  audit trail (FR-023 of F-003); a named person reviews and approves the content before it is used.
- **Condition before any client sees the content:** the client's approval of this process is
  recorded, together with the nominated reviewer's sign-off (SYN-SAF-12). Checked at F-036.
- **Expiry and exit plan:** 31 March 2027, or when an Australian-hosted writing tool is approved,
  whichever is first. After that the content is regenerated with the approved tool or kept as is
  only with the client's recorded approval.
- **Approved by:** Prabha Periasamy, product owner, also holding the security lead role under
  waiver WVR-001, 1 December 2026.
"""

DECISION = ("| 4 | Who writes the synthetic content, against NFR-AI-01 and the constitution's AI principle | "
            "For this build only, the build's coding agent writes the invented synthetic content at build time, "
            "under waiver WVR-002 (`governance/decisions/WVR-002-build-time-ai-writer.md`). No AI runs in the hub or "
            "in a mock, and no client data is involved. No client sees the content until the client's approval of "
            "this process and the reviewer's sign-off are recorded; checked at F-036 |")


def main():
    if not MANIFEST.is_file() or not G0.is_file():
        sys.exit("Run this from the repository root.")
    WAIVER.write_text(WAIVER_TEXT)
    print(f"1. waiver written: {WAIVER}")

    lines = MANIFEST.read_text().rstrip("\n").split("\n")
    if not any(line.startswith("| 4 |") for line in lines):
        last = max(i for i, line in enumerate(lines) if re.match(r"\| \d+ \|", line))
        lines.insert(last + 1, DECISION)
        MANIFEST.write_text("\n".join(lines) + "\n")
        print("2. decision 4 added to the baseline manifest")
    else:
        print("2. decision 4 is already in the baseline manifest")

    digest = hashlib.sha256(MANIFEST.read_bytes()).hexdigest()
    G0.write_text(re.sub(r'(BASELINE-MANIFEST\.md\n\s+sha256: )"[0-9a-f]{64}"', rf'\g<1>"{digest}"', G0.read_text()))
    print(f"3. G0 re-bound to the manifest (sha256 {digest[:12]}...)")

    if WORKTREE.is_dir():
        for path in (MANIFEST, G0, WAIVER):
            (WORKTREE / path).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, WORKTREE / path)
        print("4. F-003's working folder has the same manifest, G0 and waiver")
    print("\nDone. Check with `git diff --stat`, then commit.")


if __name__ == "__main__":
    main()
