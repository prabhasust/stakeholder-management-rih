#!/usr/bin/env python3
"""Set this repository up for one person in every role, and install the fixes from the first
pilot run. A PERSON runs this, from the repository root:

    python3 governance/packs/decisions/apply-solo-operator.py

It changes human-owned files, which agents are not allowed to edit:
  1. updates the gate check, the charter, the agent rules (AGENTS.md) and the shell guard
     from the library source (v2.8.1)
  2. re-installs the governed preset, so the Spec Kit commands carry the corrected instructions
  3. updates the build driver from the orchestrator
  4. puts the single-approver waiver in force (copies the reviewed draft into governance/decisions/)
  5. names you as the owner of every path in .github/CODEOWNERS
  6. adds a "Status of these inputs" paragraph to the baseline manifest and re-binds your G0
     approval to the changed manifest. Running this script is you re-approving the baseline.

Read the waiver draft first: governance/packs/decisions/single-approver-waiver.draft.yaml
Safe to run twice. It commits nothing.
"""
import hashlib
import re
import shutil
import subprocess
import sys
from pathlib import Path

LIBRARY = Path("speckit-governed-sdd-library")
ORCHESTRATOR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("../../speckit-orchestrator")
OWNER = "@prabhasust"
PRESET = "governed-sdd"
WAIVER_DRAFT = Path("governance/packs/decisions/single-approver-waiver.draft.yaml")
WAIVER = Path("governance/decisions/single-approver-waiver.yaml")

# (source in the library, installed copy in this repository)
LIBRARY_FILES = [
    (LIBRARY / "H-enforcement-configs/governance-scripts/check_gate.py", Path("governance/scripts/check_gate.py")),
    (LIBRARY / "K-standards-and-semantics/governance/charter.md", Path("governance/charter.md")),
    (LIBRARY / "A-foundation-instructions/A2-AGENTS.md", Path("AGENTS.md")),
    (LIBRARY / "H-enforcement-configs/claude-code/.claude/hooks/guard_bash.py", Path(".claude/hooks/guard_bash.py")),
    (LIBRARY / "J-agentic-harness/governance/harness/tool-policy.yaml", Path("governance/harness/tool-policy.yaml")),
    # The starting draft the constitution stage refines; the copy in force changes only when you approve G1.
    (LIBRARY / "J-agentic-harness/.specify/memory/constitution.md", Path("governance/packs/constitution/constitution.draft.md")),
]
MANIFEST = Path("governance/baseline/BASELINE-MANIFEST.md")
G0 = Path("governance/approvals/project/G0.yaml")
STATUS = """
## Status of these inputs
These documents are the working baseline for building and testing the product in simulated mode,
approved by the product owner. Where a document calls itself a draft or says it awaits the client's
approval, that approval is needed before a client release (gate G7), not before building.
"""
DRIVER_FILES = ["tools/sdd.py", "tools/sdd_governed.py"]
DRIVER_FOLDERS = ["workflows", "prompts"]


def run(cmd):
    print("   $ " + " ".join(str(part) for part in cmd))
    result = subprocess.run(cmd, stdin=subprocess.DEVNULL, capture_output=True, text=True)
    if result.returncode:
        sys.exit(f"FAILED ({result.returncode}):\n{result.stdout}{result.stderr}")


def main():
    if not Path("features.yml").is_file() or not LIBRARY.is_dir():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    if not (ORCHESTRATOR / "tools/sdd.py").is_file():
        sys.exit(f"Orchestrator not found at {ORCHESTRATOR}. Pass its folder as the first argument.")

    for source, target in LIBRARY_FILES:
        shutil.copyfile(source, target)
        print(f"1. updated {target}")

    print("2. re-installing the governed preset")
    run(["specify", "preset", "remove", PRESET])
    run(["specify", "preset", "add", "--dev", str(LIBRARY / "C-speckit-preset-governed-sdd"), "--priority", "5"])

    for name in DRIVER_FILES:
        shutil.copyfile(ORCHESTRATOR / name, name)
    for folder in DRIVER_FOLDERS:
        shutil.copytree(ORCHESTRATOR / folder, folder, dirs_exist_ok=True)
    print("3. updated the build driver (tools/, workflows/, prompts/)")

    WAIVER.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(WAIVER_DRAFT, WAIVER)
    print(f"4. waiver in force: {WAIVER}")

    owners = Path(".github/CODEOWNERS")
    text = owners.read_text()
    # Each owner is written as @<org>/<team>; several on one line collapse to a single name.
    text = re.sub(r"@<org>/<[^>]+>(\s+@<org>/<[^>]+>)*", OWNER, text)
    owners.write_text(text)
    print(f"5. {owners}: every path is owned by {OWNER}")

    # 6. The agent stopped because the specifications call themselves drafts while the manifest lists
    #    them as approved. The manifest now says what your approval means. That changes the manifest,
    #    so your G0 record is re-bound to the new content: running this script is you re-approving G0.
    if "## Status of these inputs" not in MANIFEST.read_text():
        MANIFEST.write_text(MANIFEST.read_text().rstrip("\n") + "\n" + STATUS)
        digest = hashlib.sha256(MANIFEST.read_bytes()).hexdigest()
        record = re.sub(r'(BASELINE-MANIFEST\.md\n\s+sha256: )"[0-9a-f]{64}"', rf'\g<1>"{digest}"', G0.read_text())
        G0.write_text(record)
        print(f"6. manifest states the status of the inputs; G0 re-bound to it (sha256 {digest[:12]}...)")
    else:
        print("6. manifest already states the status of the inputs")

    print("\nDone. Check with `git diff --stat`, then commit.")
    print("On GitHub, do NOT turn on required approving reviews while the waiver is in force.")


if __name__ == "__main__":
    main()
