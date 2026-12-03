# Stop note — F-007 checklist stage — G2 STALE

**Blocked.**

## What I was doing
Running `/speckit-checklist` for F-007 (`007-document-store-connector`), user request: review the requirements for anything unclear, incomplete or inconsistent across the whole feature.

## What blocked me
Governance step 1 of the checklist skill: `python3 governance/scripts/check_gate.py --feature 007 --gate G2` failed. **Observed:**

```
✘ G2: STALE — specs/007-document-store-connector/spec.md changed after approval (re-approve or raise a CR)
```

- Current `spec.md` SHA-256: `91496bbf13e0…` (the value recorded in the G3 pack). G2 was approved at `9c2cb59cfb5a`.
- **Source:** `specs/007-document-store-connector/checklists/spec-changes.md` says the spec was edited after G2 to apply the G2 approval note (7 rows), that the staleness is expected, and that the spec is re-approved at G3 (F-005 precedent).
- The AGENTS.md stale-approval carve-out covers only implement and converge, so it does not apply at the checklist stage. A1 says a missing or stale approval is a stop condition.
- The G3 pack exists (`governance/packs/007-document-store-connector/G3-pack.md`), but no `G3.yaml` approval exists yet in `governance/approvals/007-document-store-connector/` (only `G2.yaml`).
- Side observation: `.specify/scripts/bash/check-prerequisites.sh` is not executable (`permission denied`, exit 126). It was not run and is not the blocker. I did not change its permissions.

## Options
| Option | Consequence |
|---|---|
| A. A person approves G3 (re-approving the spec and plan together), then re-runs the checklist | Cleanest. The checklist then runs against an approved spec and plan. The skill's own "after" step says critical gaps go to the G3 pack, so the pack may need an update after the checklist. |
| B. A person re-approves G2 at the current spec hash, then re-runs | G2 passes again. The spec edits are approved on their own, ahead of the plan. |
| C. A person says the checklist may run against the unapproved spec text, recorded as a G10 decision | Fastest. It departs from the skill's rule and needs a written human decision. |

## Who decides
The tech-lead / G2–G3 approver for F-007.

## Last safe state
Branch `sdd/F-007` at `c90b7c2`. Uncommitted work in the tree is the F-007 spec, plan, packs, approvals and the `docs/architecture/architecture.md` change. I did not edit any of it. This stop note is the only file I added.

## Sources used
| Path | Version | Hash (12) |
|---|---|---|
| `specs/007-document-store-connector/spec.md` | current | `91496bbf13e0` |
| `specs/007-document-store-connector/checklists/spec-changes.md` | current | not computed |
| `governance/packs/007-document-store-connector/G3-pack.md` | current | not computed |
