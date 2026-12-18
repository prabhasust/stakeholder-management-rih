# Stop note: F-039 plan not started, OI-01 still open (second stop)

**Blocked**

- **Date**: 2026-12-08
- **Feature**: 039-dynamics-365-power-apps (branch `sdd/F-039`)
- **Stage**: plan (`/speckit-plan`, role B04)
- **Last safe state**: commit `0978795` (HEAD). No plan file, design artifact or G3 pack was
  written. The only change is this note.
- **Earlier stop**: `governance/stops/2026-12-05-039-plan-oi-01-open.md`. I read it again for this
  restart and checked whether what it describes is still true. It is.

## What I checked (Observed, this session)

| Check | Result |
|---|---|
| `check_gate.py --feature 039 --gate G2` | `GATE CHECK PASSED` |
| `check_gate.py --baseline` | `GATE CHECK PASSED` |
| G2 approval notes (`G2.yaml`, `f654e18c0f61`) | Unchanged. Still says closing OI-01 is a G3 entry condition and "the coordinator does not start the plan while it is open" |
| `governance/semantics/integration-catalogue.yaml` | Still v2.7.0, hash `1b2e5801a998`, the same as at G2 and at the first stop. Last catalogue commit is `8d1e204` (SYS-006, F-014), which does not touch these systems |
| SYS-015 Dynamics 365 (CON-19) | `data_classes: []`, `residency: "<must be Australia>"`: no class, no location |
| SYS-024 Power Apps (CON-20) | `data_classes: []`, `residency: "Australia geography"`: no class |
| SYS-019 Power Pages (CON-21) | `data_classes: []`, `residency: "<must be Australia>"`: no class, no location |
| `governance/decisions/` (incl. `DECISIONS.md`) | No record mentions OI-01, F-039, SYS-015, SYS-019, SYS-024 or Dynamics |
| `governance/decisions/agent-delegation.yaml` (`052be2fbc829`) | F-039 is **not** in `features_named`. Residency and data handling are also listed under `not_delegated` |

## Why I cannot route around it

- The catalogue is a human-owned file (AGENTS.md; A1 rule 7). The decision belongs to the
  architect, the compliance owner and the catalogue owner.
- OI-01 is a data-handling and residency decision. DLG-001 does not delegate those, and F-039 is
  not a named feature, so the coordinator cannot decide it or change the G2 decision either.
- The G2 approval explicitly forbids starting the plan while OI-01 is open, so writing a partial
  plan would breach an approved condition.

## Options and consequences

Unchanged from the first stop note; summary:

| Option | Who | Consequence |
|---|---|---|
| **A. Close OI-01 as recommended** (spec option B): approve P-01's classes for SYS-015, SYS-024, SYS-019 for simulated and sandbox mode; record an Australian processing location for SYS-015 and SYS-019 in the catalogue by pull request | Architect, compliance owner, catalogue owner | Plan runs as specified after a G10 restart. Live use still behind NFR-INT-02 |
| B. Close OI-01 for some systems | As A | Spec returns to G2 for each connector still undecided |
| C. Approve nothing yet | Product owner | Spec returns to G2 to defer the data-flowing scenarios, IT-69, IT-116, IT-117 and NFR-INT-07 (FR-013, A-09) |
| D. Build with OI-01 open | Product owner changes the G2 decision | Only fail-closed results are built and tested |

**Recommendation (PROPOSAL)**: option A.

## To restart

Merge the catalogue change to `main`, rebase `sdd/F-039` on `main`, and restart the plan under G10
citing the catalogue commit. Until then, the coordinator should list F-039 in
`.sdd/coordinator/waiting.txt` so it does not hold a build slot.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/approvals/039-dynamics-365-power-apps/G2.yaml` | G2, 2026-12-05 | `f654e18c0f61` |
| `specs/039-dynamics-365-power-apps/spec.md` | G2-approved | `8e0acd978bf1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/decisions/agent-delegation.yaml` | DLG-001, expires 2026-12-09 | `052be2fbc829` |
| `governance/stops/2026-12-05-039-plan-oi-01-open.md` | first stop | n/a (history) |
| `governance/prompts/G01-stop-and-escalate.md` | 2.1.0 | n/a (procedure) |
