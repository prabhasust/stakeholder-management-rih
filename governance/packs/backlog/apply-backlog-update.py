#!/usr/bin/env python3
"""Update the backlog (features.yml) for simulation and synthetic data. A PERSON runs this, from
the repository root:

    python3 governance/packs/backlog/apply-backlog-update.py

features.yml is human-owned, so agents may not edit it. This script makes two changes:

  1. Adds feature F-043, "Scenario engine and simulation support", to wave W1. It covers the parts
     of the simulation that are not one backend's mock: the scenario engine, the government apps
     mock, the ring-fenced environment simulation and the fault proxy for direct calls.
     It goes at the END of the file, so no existing feature's number changes.
  2. Adds one sentence to the description of every feature that has not started yet, saying where
     its test data comes from. Features with a mock must also build that mock's seed.

F-001 (closed) and F-002 (already running) are left alone: a started feature took its description
when it started. Safe to run twice. It commits nothing.
"""
import re
import sys
from pathlib import Path

FEATURES = Path("features.yml")
LEAVE_ALONE = {"F-001", "F-002"}
# Features that build a mock service (from the connector each one names).
WITH_MOCK = {"F-004", "F-005", "F-007", "F-008", "F-012", "F-017", "F-019", "F-027", "F-029", "F-032", "F-033",
             "F-037", "F-038", "F-039", "F-040", "F-041", "F-042"}
# F-003 builds the pack itself and F-011 is infrastructure code only, so neither needs the sentence.
NO_SENTENCE = {"F-003", "F-011"}

SEED = ("Includes the seed for each mock in this feature, built by script from the synthetic data pack with each "
        "item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for "
        "each connector test (SYN-KEY-06).")
DATA = ("Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement "
        "needs, extend the pack generator and the answer key in this feature; never write test data by hand.")

NEW_FEATURE = '''
  # ------------------------------------------------------------------ added 1 Dec 2026: simulation support
  - id: F-043
    title: Scenario engine and simulation support
    wave: W1
    risk: high
    depends_on: [F-002, F-003]
    description: |
      The parts of the simulation that are not one backend's mock (Integration Simulation
      Specification sections 5.5, 5.6, 5.14 and the run-time rules from SIM-RT-01). A scenario
      engine that plays timed events into the mocks: emails arriving, invites, meetings ending,
      feed changes, user actions, joiner, mover and leaver changes, and faults. The government
      apps mock. The mock part of the ring-fenced environment simulation, which proves the
      separation the hub must respect. The fault-injection proxy for direct calls from the web
      app. All of it runs in the no-tenant local environment from the one start command, on
      synthetic data only.
    out_of_scope: Sandbox tenant scripts, and anything that needs a real tenant.
'''


def add_sentence(block, sentence):
    """Append a sentence to one feature's description, whichever way the description is written."""
    if sentence in " ".join(block.split()):
        return block
    lines = block.split("\n")
    for i, line in enumerate(lines):
        if line.startswith("    description: |"):                 # a block of indented lines follows
            end = i + 1
            while end < len(lines) and lines[end].startswith("      "):
                end += 1
            lines.insert(end, "      " + sentence)
            return "\n".join(lines)
        if line.startswith("    description: "):                  # written on one line
            lines[i] = line.rstrip() + " " + sentence
            return "\n".join(lines)
    sys.exit("A feature has no description line; nothing was changed. Check features.yml by hand.")


def main():
    if not FEATURES.is_file():
        sys.exit("Run this from the repository root (the folder that holds features.yml).")
    text = FEATURES.read_text()

    # Split the file into one piece per feature, keeping everything before the first feature as it is.
    pieces = re.split(r"(?m)^(?=  - id: F-\d+$)", text)
    changed = 0
    for i, piece in enumerate(pieces):
        found = re.match(r"  - id: (F-\d+)\n", piece)
        if not found or found.group(1) in LEAVE_ALONE | NO_SENTENCE:
            continue
        updated = add_sentence(piece, SEED if found.group(1) in WITH_MOCK else DATA)
        changed += updated != piece
        pieces[i] = updated
    text = "".join(pieces)

    if "  - id: F-043\n" not in text:
        text = text.rstrip("\n") + "\n" + NEW_FEATURE
        print("1. added F-043 Scenario engine and simulation support (wave W1)")
    else:
        print("1. F-043 is already in the backlog")
    FEATURES.write_text(text)
    print(f"2. data sentence added to {changed} feature description(s)")
    print("\nDone. Check with `git diff features.yml` and `uv run tools/sdd.py validate`, then commit.")


if __name__ == "__main__":
    main()
