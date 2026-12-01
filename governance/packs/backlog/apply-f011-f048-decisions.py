#!/usr/bin/env python3
"""Record three decisions so F-011 and F-048 can run without stalling. A PERSON runs this, from
the repository root:

    python3 governance/packs/backlog/apply-f011-f048-decisions.py

Read the decisions below and change the wording in this file first if you disagree.

Decision 5, name screening (F-048). No real office-holder list is available for the pilot build.
The feature screens invented names against a TEST list of invented office-holder names. That proves
the screening works; it does not prove that no invented name matches a real office-holder. Such a
pack is marked "screened against a test list only" and is not cleared for a client showcase until
real screening, or the nominated reviewer's check of every name, is recorded.

Decision 6, where the pilot and MVP run (F-011). The pilot and MVP run in a UST internal Azure
environment, on synthetic data only. Where the product runs is a setting, not code: one set of
infrastructure code reads an environment profile (tenant, subscription, region, names, sizes). The
UST profile is the only one for now. Moving to a client site means a person adds that client's
profile and deploys from it; no code changes. Every profile must name an Australian region. No
client data is ever placed in the UST environment.

The shared mock host that F-002 handed to F-011 is part of the same UST profile.

It changes human-owned files:
  1. features.yml: F-048's brief is replaced; F-011's brief gains the configurable-environment scope
  2. baseline manifest: decisions 5 and 6 are added
  3. your G0 approval is re-bound to the changed manifest (running this is you re-approving it)

Safe to run twice. It commits nothing.
"""
import hashlib
import re
import sys
from pathlib import Path

FEATURES = Path("features.yml")
MANIFEST = Path("governance/baseline/BASELINE-MANIFEST.md")
G0 = Path("governance/approvals/project/G0.yaml")
F011_MARK = "Where the product runs is a setting, not code."

NEW_F048 = '''  - id: F-048
    title: Local data pack at full size and name screening
    wave: W1
    risk: high
    depends_on: [F-003]
    description: |
      Carried from F-003, which delivered the generator and a starter seed only. Build the Local
      data pack at the size the Synthetic Data Specification section 9.1 sets (10 organisations,
      40 people, 150 interactions and the rest of that row), with the distributions of section
      9.3, deterministically. A reconciliation test reads the required counts from one table taken
      from the specification and fails beyond 5 percent (SYN-CHK-08). Name screening (SYN-SAF-02):
      no real office-holder list is available for this build (baseline manifest, decision 5), so
      the feature builds the screening and proves it against a test list of invented office-holder
      names kept with the tests: exact matches, partial matches and collisions are rejected and
      regenerated. The generator also accepts a real list supplied by a person as a local file that
      is never committed. The pack records which kind of list it was screened against. A pack
      screened only against the test list is marked "screened against a test list only" and reports
      itself as not cleared for a client showcase. The Pilot pack of section 9.2 is not part of
      this feature; it grows as later features add the data their requirements need.
    out_of_scope: The Pilot pack at section 9.2 volumes. Committing any real person's name. Any production data.
    clarify_focus: security

'''

F011_LINES = [
    F011_MARK + " One set of infrastructure code reads an environment profile: tenant,",
    "subscription, region, resource names and sizes. Nothing about a particular environment is",
    "written into the code. For the pilot and MVP the only profile is a UST internal Azure",
    "environment (baseline manifest, decision 6), holding synthetic data only. Deploying at a client",
    "site later means a person adds that client's profile and deploys from it, with no code change.",
    "Every profile must name an Australian region, and a profile that does not is refused. The",
    "feature delivers the profile schema, a check that validates a profile, and a proposed UST",
    "profile with placeholders for the identifiers a person supplies; profiles under environments/",
    "are human-owned, so the proposed one is written under infra/ for a person to place. The same",
    "UST profile includes the shared mock service host that F-002 deferred to this feature",
    "(SIM-MCK-02, SIM-TEN-08, NFR-ARC-02), with its cost estimate and owner in the plan.",
]

DECISIONS = [
    ("5", "| 5 | Screening invented names against real office-holders (SYN-SAF-02) | No real office-holder list is "
          "available for this build. Name screening is built and proved against a test list of invented names. A "
          "pack screened only that way is marked as such and is not shown to a client until real screening, or the "
          "nominated reviewer's check of every name, is recorded; checked at F-036 |"),
    ("6", "| 6 | Where the pilot and MVP run. NFR-ARC-01 governs components deployed at the client and still applies "
          "to any client deployment | "
          "The pilot and MVP run in a UST internal Azure environment, in an Australian region, on synthetic data only. "
          "The target environment is configuration: an environment profile, with the UST profile the only one for now. "
          "Deploying at a client site is done by a person adding that client's profile; no code changes. No client data "
          "is placed in the UST environment at any time |"),
]


def update_features(text):
    pieces = re.split(r"(?m)^(?=  - id: F-\d+$)", text)
    for i, piece in enumerate(pieces):
        if piece.startswith("  - id: F-048\n"):
            pieces[i] = NEW_F048 if i < len(pieces) - 1 else NEW_F048.rstrip("\n") + "\n"
        elif piece.startswith("  - id: F-011\n") and F011_MARK not in piece:
            lines = piece.split("\n")
            start = next(n for n, line in enumerate(lines) if line.startswith("    description: |"))
            end = start + 1
            while end < len(lines) and lines[end].startswith("      "):
                end += 1
            lines[end:end] = ["      " + line for line in F011_LINES]
            pieces[i] = "\n".join(lines)
    return "".join(pieces)


def update_manifest(text):
    lines = text.rstrip("\n").split("\n")
    for number, row in DECISIONS:
        if not any(line.startswith(f"| {number} |") for line in lines):
            last = max(i for i, line in enumerate(lines) if re.match(r"\| \d+ \|", line))
            lines.insert(last + 1, row)
    return "\n".join(lines) + "\n"


def main():
    for path in (FEATURES, MANIFEST, G0):
        if not path.is_file():
            sys.exit(f"{path} not found. Run this from the repository root.")
    if "  - id: F-048\n" not in FEATURES.read_text():
        sys.exit("F-048 is not in the backlog; run apply-f048-local-pack.py first.")
    FEATURES.write_text(update_features(FEATURES.read_text()))
    print("1. backlog: F-048 screens against a test list; F-011 builds a configurable environment, UST profile first")
    MANIFEST.write_text(update_manifest(MANIFEST.read_text()))
    digest = hashlib.sha256(MANIFEST.read_bytes()).hexdigest()
    G0.write_text(re.sub(r'(BASELINE-MANIFEST\.md\n\s+sha256: )"[0-9a-f]{64}"', rf'\g<1>"{digest}"', G0.read_text()))
    print(f"2-3. manifest: decisions 5 and 6 recorded; G0 re-bound (sha256 {digest[:12]}...)")
    print("\nDone. Check with `git diff --stat` and `uv run tools/sdd.py validate`, then commit.")


if __name__ == "__main__":
    main()
