#!/usr/bin/env python3
"""Widen the pilot to an end-to-end build on mocks. A PERSON runs this, from the repository root:

    python3 governance/packs/backlog/apply-pilot-scope.py

It changes human-owned files, so read what it does first.

Backlog (features.yml)
  1. Moves the six remaining-connector features, F-037 to F-042, from wave W3 into wave W2,
     and removes the now-empty wave W3.
  2. Adds four features to wave W2, at the END of the file so no existing number changes:
       F-044 Contact updates from public directories   (FS-R2-14, uses the public feeds connector)
       F-045 Policy and consultation watch             (FS-R2-19, uses the consultation portal connector)
       F-046 Links to an approved enterprise system    (FS-R2-07, uses the enterprise system connector)
       F-047 Integration console                       (new requirement BI-21, shows all 26 connectors)
  3. Makes F-036 Pilot readiness wait for all ten, so it still runs last.

Baseline (this re-approves G0)
  4. Adds requirement BI-21, the integration console, to the business intent.
  5. Records two decisions for this build in the manifest: the wider pilot scope, on mocks only,
     and the integration console. Then re-binds your G0 approval to the changed manifest.
     Running this script is you re-approving the baseline with these changes.

Nothing here lets a connector go live: NFR-INT-02 still applies. Safe to run twice. It commits nothing.
"""
import hashlib
import re
import sys
from pathlib import Path

FEATURES = Path("features.yml")
INTENT = Path("governance/baseline/business-intent.md")
INTENT_DRAFT = Path("governance/packs/baseline/business-intent.draft.md")
MANIFEST = Path("governance/baseline/BASELINE-MANIFEST.md")
G0 = Path("governance/approvals/project/G0.yaml")
MOVED = ["F-037", "F-038", "F-039", "F-040", "F-041", "F-042"]
ADDED = ["F-044", "F-045", "F-046", "F-047"]

BI_21 = ("| BI-21 | An administrator can see every connector on one screen, the integration console: its mode "
         "(simulated, sandbox or live), whether its mock or backend is reachable, and its last call. In simulated "
         "mode the administrator can run a sample call. It changes no setting and can never switch a connector to live. |")

DECISIONS = [
    ("2", "Scope of the pilot build",
     "The pilot is an end-to-end build on mock services and synthetic data. The connectors and mocks for all 26 "
     "backends are in it, in simulated mode. Three Release 2 functions are brought forward so those connectors are "
     "used by the product: FS-R2-07, FS-R2-14 and FS-R2-19. No connector is switched to live by this decision "
     "(NFR-INT-02 still applies)"),
    ("3", "Integration console (BI-21)",
     "Added to the pilot build so that every connector, including those no product function uses yet, can be seen "
     "working in simulated mode"),
]

NEW_FEATURES = '''
  # ------------------------------------------------------------------ added 1 Dec 2026: end-to-end pilot on mocks
  - id: F-044
    title: Contact updates from public directories
    wave: W2
    risk: medium
    depends_on: [F-014, F-037]
    description: |
      FS-R2-14, brought into the pilot build. Role changes and departures found in approved public
      directories are shown against the stakeholder they concern, for a person to accept or dismiss.
      Uses the public feeds connector (CON-15) and its mock; nothing is changed without a person.
      Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand.
    out_of_scope: Any source that is not an approved public directory. Live use.

  - id: F-045
    title: Policy and consultation watch
    wave: W2
    risk: medium
    depends_on: [F-022, F-037]
    description: |
      FS-R2-19, brought into the pilot build. Policy changes and open consultations from approved
      public sources are listed and can be linked to issues and people. Uses the consultation
      portal connector (CON-16) and its mock. Read only.
      Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand.
    out_of_scope: Submitting anything to a portal. Live use.

  - id: F-046
    title: Links to an approved enterprise system
    wave: W2
    risk: medium
    depends_on: [F-014, F-038]
    description: |
      FS-R2-07, brought into the pilot build. A stakeholder record can show a linked record from
      an approved enterprise system and add a note to it, as the signed-in user. Uses the
      enterprise system connector (CON-17) and its mock.
      Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand.
    out_of_scope: Any system that is not on the approved list. Live use.

  - id: F-047
    title: Integration console
    wave: W2
    risk: high
    depends_on: [F-034, F-039, F-040, F-041, F-042]
    description: |
      BI-21. One administration screen that lists every connector in the integration catalogue
      with its mode, whether its mock or backend is reachable, and its last call. In simulated
      mode an administrator can run a sample call against each mock and see the result. The
      screen changes no setting and can never switch a connector to live.
      Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand.
    out_of_scope: Changing a connector's mode. Any call to a real backend.
    clarify_focus: security
'''


def update_backlog(text):
    """Return the new text of features.yml."""
    pieces = re.split(r"(?m)^(?=  - id: F-\\d+$)".replace("\\\\", "\\"), text)
    for i, piece in enumerate(pieces):
        found = re.match(r"  - id: (F-\d+)\n", piece)
        if not found:
            continue
        if found.group(1) in MOVED:
            pieces[i] = piece.replace("    wave: W3\n", "    wave: W2\n", 1)
        if found.group(1) == "F-036":                              # pilot readiness waits for everything added
            def widen(match):
                have = [x.strip() for x in match.group(1).split(",") if x.strip()]
                return "    depends_on: [" + ", ".join(have + [x for x in MOVED + ADDED if x not in have]) + "]"
            pieces[i] = re.sub(r"    depends_on: \[([^\]]*)\]", widen, piece, count=1)
    text = "".join(pieces)
    # the wave list: W3 has no features left
    text = re.sub(r"(?m)^  - id: W3\n(?:    .*\n)+", "", text)
    text = re.sub(r"(?m)^#   W3  .*\n(?:#       .*\n)*", "", text)
    text = text.replace("  # ------------------------------------------------------------------ W3 Remaining connectors",
                        "  # ------------------------------------------------------------------ W2 connectors for the remaining backends")
    if "  - id: F-044\n" not in text:
        text = text.rstrip("\n") + "\n" + NEW_FEATURES
    return text


def update_intent(text):
    if "| BI-21 |" in text:
        return text
    lines = text.split("\n")
    at = next(i for i, line in enumerate(lines) if line.startswith("| BI-09 |"))
    lines.insert(at + 1, BI_21)
    return "\n".join(lines)


def update_manifest(text, intent_hash):
    lines = text.rstrip("\n").split("\n")
    for i, line in enumerate(lines):
        if str(INTENT) in line:                                    # the business intent row carries its new hash
            lines[i] = re.sub(r"[0-9a-f]{64}", intent_hash, line)
    for number, point, decision in DECISIONS:
        if not any(line.startswith(f"| {number} |") for line in lines):
            last = max(i for i, line in enumerate(lines) if re.match(r"\| \d+ \|", line))
            lines.insert(last + 1, f"| {number} | {point} | {decision} |")
    return "\n".join(lines) + "\n"


def main():
    for path in (FEATURES, INTENT, MANIFEST, G0):
        if not path.is_file():
            sys.exit(f"{path} not found. Run this from the repository root.")
    if "## Decisions for this build" not in MANIFEST.read_text():
        sys.exit("The manifest has no 'Decisions for this build' section; run apply-solo-operator.py first.")

    FEATURES.write_text(update_backlog(FEATURES.read_text()))
    print("1-3. backlog: six connector features moved to W2, four features added, F-036 runs last")

    INTENT.write_text(update_intent(INTENT.read_text()))
    INTENT_DRAFT.write_text(INTENT.read_text())                    # keep the reviewed draft identical
    intent_hash = hashlib.sha256(INTENT.read_bytes()).hexdigest()
    print("4. business intent: BI-21 integration console")

    MANIFEST.write_text(update_manifest(MANIFEST.read_text(), intent_hash))
    digest = hashlib.sha256(MANIFEST.read_bytes()).hexdigest()
    G0.write_text(re.sub(r'(BASELINE-MANIFEST\.md\n\s+sha256: )"[0-9a-f]{64}"', rf'\g<1>"{digest}"', G0.read_text()))
    print(f"5. manifest: two decisions recorded; G0 re-bound (sha256 {digest[:12]}...)")
    print("\nDone. Check with `git diff --stat` and `uv run tools/sdd.py validate`, then commit.")


if __name__ == "__main__":
    main()
