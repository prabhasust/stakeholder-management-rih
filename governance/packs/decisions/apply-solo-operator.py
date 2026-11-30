#!/usr/bin/env python3
"""Set this repository up for one person in every role. A PERSON runs this, from the repository root:

    python3 governance/packs/decisions/apply-solo-operator.py

It changes human-owned files, which agents are not allowed to edit:
  1. updates the gate check and the governance charter from the library source (v2.8.0)
  2. updates the build driver from the orchestrator (adds the independent review before each gate)
  3. puts the single-approver waiver in force (copies the reviewed draft into governance/decisions/)
  4. names you as the owner of every path in .github/CODEOWNERS

Read the waiver draft first: governance/packs/decisions/single-approver-waiver.draft.yaml
Safe to run twice. It commits nothing.
"""
import re
import shutil
import sys
from pathlib import Path

LIBRARY = Path("speckit-governed-sdd-library")
ORCHESTRATOR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("../../speckit-orchestrator")
OWNER = "@prabhasust"
WAIVER_DRAFT = Path("governance/packs/decisions/single-approver-waiver.draft.yaml")
WAIVER = Path("governance/decisions/single-approver-waiver.yaml")

# (source in the library, installed copy in this repository)
LIBRARY_FILES = [
    (LIBRARY / "H-enforcement-configs/governance-scripts/check_gate.py", Path("governance/scripts/check_gate.py")),
    (LIBRARY / "K-standards-and-semantics/governance/charter.md", Path("governance/charter.md")),
]
DRIVER_FILES = ["tools/sdd.py", "tools/sdd_governed.py"]
DRIVER_FOLDERS = ["workflows", "prompts"]


def main():
    if not Path("features.yml").is_file() or not LIBRARY.is_dir():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    if not (ORCHESTRATOR / "tools/sdd.py").is_file():
        sys.exit(f"Orchestrator not found at {ORCHESTRATOR}. Pass its folder as the first argument.")

    for source, target in LIBRARY_FILES:
        shutil.copyfile(source, target)
        print(f"1. updated {target}")

    for name in DRIVER_FILES:
        shutil.copyfile(ORCHESTRATOR / name, name)
    for folder in DRIVER_FOLDERS:
        shutil.copytree(ORCHESTRATOR / folder, folder, dirs_exist_ok=True)
    print("2. updated the build driver (tools/, workflows/, prompts/)")

    WAIVER.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(WAIVER_DRAFT, WAIVER)
    print(f"3. waiver in force: {WAIVER}")

    owners = Path(".github/CODEOWNERS")
    text = owners.read_text()
    # Each owner is written as @<org>/<team>; several on one line collapse to a single name.
    text = re.sub(r"@<org>/<[^>]+>(\s+@<org>/<[^>]+>)*", OWNER, text)
    owners.write_text(text)
    print(f"4. {owners}: every path is owned by {OWNER}")

    print("\nDone. Check with `git diff --stat`, then commit.")
    print("On GitHub, do NOT turn on required approving reviews while the waiver is in force.")


if __name__ == "__main__":
    main()
