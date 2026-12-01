#!/usr/bin/env python3
"""Review the generated test directory for F-004 (sign-in) and record the review.
A PERSON runs this, from the repository root, in two steps:

    python3 governance/packs/decisions/review-f004-directory.py show
    python3 governance/packs/decisions/review-f004-directory.py approve

Why: F-004's spec says a named person reviews the generated directory seed before it is used
(FR-033). The seed loader refuses the seed until a review record exists. The record is an approval
file, which an agent never writes.

`show` writes a plain list of every account and group in the seed to a file you can read, and prints
where it is. Nothing else changes.

`approve` writes the review record into the F-004 feature folder. Run it only after you have read
the list. It records that you checked that every name is invented and none is a real person, and it
names the exact seed you reviewed by its hash. If the seed changes later, the record no longer
matches and the review must be done again.

Safe to run twice. It commits nothing.
"""
import collections
import datetime
import hashlib
import json
import sys
from pathlib import Path

WORKTREE = Path(".sdd/worktrees/F-004")
SEED = WORKTREE / "data/synthetic/seeds/sys-001.json"
SHEET = WORKTREE / "governance/packs/004-sign-in-with-entra/directory-review-sheet.md"
RECORDS = WORKTREE / "governance/approvals/004-sign-in-with-entra"
REVIEWER = "Prabha Periasamy"
REVIEWER_GITHUB = "prabhasust"


def load_seed():
    if not SEED.is_file():
        sys.exit(f"Seed not found at {SEED}. Run this from the repository root, while F-004 is still in flight.")
    return json.loads(SEED.read_text()), hashlib.sha256(SEED.read_bytes()).hexdigest()


def show():
    seed, digest = load_seed()
    records = seed["records"]
    users = [r["mockSeedForm"] for r in records if r["itemKind"] == "user"]
    groups = {r["mockSeedForm"]["id"]: r["mockSeedForm"]["displayName"] for r in records if r["itemKind"] == "group"}
    member_of = collections.defaultdict(list)
    for record in records:
        if record["itemKind"] == "membership":
            link = record["mockSeedForm"]
            member_of[link["memberObjectId"]].append(groups.get(link["groupObjectId"], "?"))

    lines = [
        "# Directory seed review sheet (F-004)",
        "",
        "SIMULATED DATA. Every person below is invented. Check that no name is a real person you know of,",
        "and that titles and groups look right for a test directory.",
        "",
        f"- Generation: `{seed.get('generationId')}`",
        f"- Seed: `{SEED.relative_to(WORKTREE)}`",
        f"- Seed hash (SHA-256): `{digest}`",
        f"- Accounts: {len(users)}  Groups: {len(groups)}  Memberships: {sum(len(v) for v in member_of.values())}",
        f"- Name screening status in the seed: `{seed.get('nameScreening', {}).get('status')}`",
        "",
        "| # | Name | Job title | Sign-in address | Enabled | Groups |",
        "|---|---|---|---|---|---|",
    ]
    for number, user in enumerate(sorted(users, key=lambda u: u["userPrincipalName"]), 1):
        lines.append(f"| {number} | {user['displayName']} | {user.get('jobTitle', '')} | {user['userPrincipalName']} | "
                     f"{'yes' if user.get('accountEnabled') else 'NO'} | {', '.join(sorted(member_of.get(user['id'], []))) or '(none)'} |")
    lines += ["", "## Groups", ""] + [f"- {name}" for name in sorted(groups.values())]
    SHEET.parent.mkdir(parents=True, exist_ok=True)
    SHEET.write_text("\n".join(lines) + "\n")
    print(f"Wrote the review sheet: {SHEET}")
    print(f"Accounts: {len(users)}, groups: {len(groups)}. Seed hash: {digest[:12]}...")
    print("Read it, then run this script again with `approve`.")


def approve():
    seed, digest = load_seed()
    generation = seed.get("generationId")
    if not generation:
        sys.exit("The seed has no generationId; nothing to review.")
    record = RECORDS / f"directory-review-{generation}.yaml"
    today = datetime.date.today().isoformat()
    # The seed loader reads only generationId, outcome and seedSha256. The rest is for people.
    record.write_text(
        f"generationId: {generation}\n"
        f"outcome: approved\n"
        f"seedSha256: {digest}\n"
        f"feature: 004-sign-in-with-entra\n"
        f'reviewer: "{REVIEWER}"\n'
        f'reviewer_github: "{REVIEWER_GITHUB}"\n'
        f'role: "product owner, as the named reviewer of the directory seed (FR-033), under WVR-001"\n'
        f'date: "{today}"\n'
        f'checked: "Every account and group name in the seed was read and is invented; none is a real person. '
        f'Screening against a real office-holder list has not been done; the pack stays not cleared for a client (manifest decision 5)."\n'
    )
    print(f"Wrote {record}")
    print(f"It approves generation {generation} of the seed with hash {digest[:12]}...")
    print("Next: tell the coordinator, who will have the build run its last task (T125).")


if __name__ == "__main__":
    action = sys.argv[1] if len(sys.argv) > 1 else ""
    if action == "show":
        show()
    elif action == "approve":
        approve()
    else:
        sys.exit("Use: review-f004-directory.py show   or   review-f004-directory.py approve")
