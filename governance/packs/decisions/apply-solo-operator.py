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
  6. adds a "Status of these inputs" paragraph to the baseline manifest
  7. adds the business intent (governance/packs/baseline/business-intent.draft.md) as a baseline input
  8. records your decision for this build that Auto mode for AI output is off (open item O21)
     and re-binds your G0 approval to the changed manifest.
     Running this script is you re-approving the baseline with these three changes. Read 7 and 8 first.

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
    (LIBRARY / "H-enforcement-configs/governance-scripts/check_traceability.py", Path("governance/scripts/check_traceability.py")),
    (LIBRARY / "K-standards-and-semantics/governance/charter.md", Path("governance/charter.md")),
    (LIBRARY / "A-foundation-instructions/A2-AGENTS.md", Path("AGENTS.md")),
    (LIBRARY / "H-enforcement-configs/claude-code/.claude/hooks/guard_bash.py", Path(".claude/hooks/guard_bash.py")),
    (LIBRARY / "H-enforcement-configs/claude-code/.claude/settings.json", Path(".claude/settings.json")),
    (LIBRARY / "H-enforcement-configs/claude-code/.claude/hooks/protected_paths.py", Path(".claude/hooks/protected_paths.py")),
    (LIBRARY / "J-agentic-harness/governance/harness/tool-policy.yaml", Path("governance/harness/tool-policy.yaml")),
]
# The constitution draft is NOT copied from the library. Once G1 is approved the draft must stay identical
# to the constitution in force, or a later replan would treat the difference as a proposed amendment.
MANIFEST = Path("governance/baseline/BASELINE-MANIFEST.md")
G0 = Path("governance/approvals/project/G0.yaml")
INTENT_DRAFT = Path("governance/packs/baseline/business-intent.draft.md")
INTENT = Path("governance/baseline/business-intent.md")
DECISIONS = """
## Decisions for this build
Made by the product owner for the Foundation and MVP/Pilot build. They settle these points for
this build; the open items stay open with the client for later releases.

| # | Point | Decision |
|---|---|---|
| 1 | Auto mode for AI output (FS-AIG-02, open item O21) against "a person approves before anything is used" (BI-18) | Auto mode is not built and not enabled in this build. A person reviews every AI output before it is saved or used |
"""
STATUS = """
## Status of these inputs
These documents are the working baseline for building and testing the product in simulated mode,
approved by the product owner. Where a document calls itself a draft or says it awaits the client's
approval, that approval is needed before a client release (gate G7), not before building.
"""
DRIVER_FILES = ["tools/sdd.py", "tools/sdd_governed.py", "tools/agent_stage.py"]
DRIVER_FOLDERS = ["workflows", "prompts"]
# Which model and effort each stage runs on (read by tools/agent_stage.py). A stage that is not
# named uses `default`. Change these before running if you want a different split.
STAGE_MODELS = ",".join([
    "default=claude-sonnet-5-5:medium",    # everything not named below: clarify, checklist, tasks, implement,
                                           # converge, test fixes, every review and every revision
    "specify=claude-opus-5-5:medium",      # the three stages that decide what gets built stay on Opus
    "plan=claude-opus-5-5:medium",
    "analyze=claude-opus-5-5:medium",
    "constitution=claude-opus-5-5:medium",
])
# Stages a lower-risk feature does not run, and the risk levels (from features.yml) that counts for.
# A high-risk feature runs every stage. Set SKIP_STAGES to "" to run every stage for every feature.
SKIP_STAGES = "clarify,checklist,checklist-resolve"
SKIP_FOR_RISK = "low,medium"
# A trial of a cheaper model on the mechanical stages, for the named features only. `rereview` is a
# second or later review of the same gate, which only checks that the named fixes landed.
# Set TRIAL_FEATURES to "" to end the trial.
TRIAL_FEATURES = "F-008"
TRIAL_STAGE_MODELS = ",".join([
    "clarify=claude-sonnet-5-5:medium",
    "checklist=claude-sonnet-5-5:medium",
    "checklist-resolve=claude-sonnet-5-5:medium",
    "rereview=claude-sonnet-5-5:medium",
])
AGENT_ENV = Path("agent.env")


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
        shutil.copy(ORCHESTRATOR / name, name)      # copy, not copyfile: the wrapper must stay executable
    for folder in DRIVER_FOLDERS:
        shutil.copytree(ORCHESTRATOR / folder, folder, dirs_exist_ok=True)
    print("3. updated the build driver (tools/, workflows/, prompts/)")

    ours = ("SDD_STAGE_MODELS=", "SDD_SKIP_STAGES=", "SDD_SKIP_FOR_RISK=", "SDD_TRIAL_FEATURES=", "SDD_TRIAL_STAGE_MODELS=")
    kept = [line for line in AGENT_ENV.read_text().splitlines() if not line.startswith(ours)]
    kept.append("SDD_STAGE_MODELS=" + STAGE_MODELS)
    if SKIP_STAGES:
        kept += ["SDD_SKIP_STAGES=" + SKIP_STAGES, "SDD_SKIP_FOR_RISK=" + SKIP_FOR_RISK]
    if TRIAL_FEATURES:
        kept += ["SDD_TRIAL_FEATURES=" + TRIAL_FEATURES, "SDD_TRIAL_STAGE_MODELS=" + TRIAL_STAGE_MODELS]
        print(f"   agent.env: trial of a cheaper model on mechanical stages for {TRIAL_FEATURES}")
    AGENT_ENV.write_text("\n".join(kept).rstrip("\n") + "\n")
    print("   agent.env: model and effort per stage set (SDD_STAGE_MODELS)")
    print(f"   agent.env: {SKIP_STAGES or 'no stage'} skipped for {SKIP_FOR_RISK} risk features")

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
    manifest = MANIFEST.read_text()
    if "## Status of these inputs" not in manifest:
        manifest = manifest.rstrip("\n") + "\n" + STATUS

    # 7. The business intent becomes a baseline input, so the constitution's mission has an approved source.
    shutil.copyfile(INTENT_DRAFT, INTENT)
    intent_hash = hashlib.sha256(INTENT.read_bytes()).hexdigest()
    row = f"| Business intent | {INTENT} | 1.0, 30 Nov 2026 | Prabha Periasamy (product owner) | 2026-11-30 | {intent_hash} |"
    lines = [line for line in manifest.splitlines()
             if str(INTENT) not in line and not line.startswith("Add the business intent document")]
    header = next(i for i, line in enumerate(lines) if line.startswith("|---"))
    lines.insert(header + 1, row)
    manifest = "\n".join(lines) + "\n"

    # 8. Your decision for this build on the one open item that conflicts with "a person approves first".
    if "## Decisions for this build" not in manifest:
        manifest = manifest.rstrip("\n") + "\n" + DECISIONS
    MANIFEST.write_text(manifest)

    digest = hashlib.sha256(MANIFEST.read_bytes()).hexdigest()
    G0.write_text(re.sub(r'(BASELINE-MANIFEST\.md\n\s+sha256: )"[0-9a-f]{64}"', rf'\g<1>"{digest}"', G0.read_text()))
    prefixes = Path("governance/trace-prefixes.txt")   # so traceability recognises BI-01 style IDs
    if "BI" not in prefixes.read_text().split():
        prefixes.write_text(prefixes.read_text().rstrip("\n") + "\nBI\n")
    print("6. manifest states the status of the inputs")
    print(f"7. business intent is a baseline input: {INTENT}")
    print("8. manifest records the decision on Auto mode for this build")
    print(f"   G0 re-bound to the manifest (sha256 {digest[:12]}...)")

    print("\nDone. Check with `git diff --stat`, then commit.")
    print("On GitHub, do NOT turn on required approving reviews while the waiver is in force.")


if __name__ == "__main__":
    main()
