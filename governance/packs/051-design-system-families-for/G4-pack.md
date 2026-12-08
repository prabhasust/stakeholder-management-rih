Ready for review

# G4 pack — F-051 Theme across every screen — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001); the coordinator for A-11. Revised after tasks feedback 1.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/051-design-system-families-for/tasks.md` (38 tasks) | `64e5e1a45dc03f8d96f64fb1c33dcf7f872023439ff227934dec33cae9af5cc8` |
| `specs/051-design-system-families-for/analysis.md` (copied to `analysis-report.md` in this folder) | `d6c78e19d6de3f32135358f9dfff82afc144bfc742b48a7eef8a7f3ece7710e6` |

**To re-approve with it** (G3 reports these STALE because tasks feedback 1 needed them changed):

| File (under `specs/051-design-system-families-for/`) | SHA-256 (12) | Change |
|---|---|---|
| `plan.md` | `966593a2c84a` | Task rows and phases; counting method decided; one view toggle; no mock change |
| `contracts/families-ui.md` | `3ec2773e63e4` | §4.5 view toggle names; cap message and setting |
| `contracts/families-answer-key.schema.json` | `e6b4f655d6db` | Adds the profile `register-no-records` |
| `data-model.md` | `d1a58a7cd988` | Count rules and pack cases |
| `research.md` | `5dda9f6eb6eb` | R-09, R-15 |
| `cost-model.md` | `ac1efd39bebf` | One line, counting method |
| `threat-model.md` | `67be9afa2c8a` | Residual risk of the page walk |

Also edited for the same decisions: `test-strategy.md` (`1d5605ff4bdf`), `connector-impact.md` (`24ac8a069999`), `checklists/open-items.md` (`7d1d6d2482a2`), ADR-F051-03, CR-F051-04, `docs/architecture/architecture.md` §14. `spec.md` is unchanged (`4c5c8f30f3dc`). Full impact list: `review/impact.md`.

**Before recording G4**: an automatic snapshot (`a1f1cc8`, 08:00) committed this revision part way through. The later changes to `tasks.md`, `plan.md`, `analysis.md`, `review/impact.md` and this folder are not committed. Commit them so the approved hashes are those of committed files.

## 2. Summary in five lines

- **38 tasks** (cap 40). Phase 1 is now **T001 to T019** (the screen list moved in as T016) and ends with a **STOP** for the coordinator. Phase 2 is T020 to T038.
- B1: the existing view toggle is restyled. B2: performance runs on every screen. B3: capped page walk. B4: the count read's logging and data faults are tested. B5: every screen and state is in the list, with a test that fails if one is missing.
- The review's worth-fixing items are all in the tasks.
- No new package, service, licence, font, connector operation or mock change.
- No task writes a human-owned file; the G5 pack is left to the pack skill.

## 3. Trace coverage

`check_traceability.py --feature 051 --stage tasks`: **TRACEABILITY PASSED** (**Observed**).

## 4. Review results

| Check | Result |
|---|---|
| `check_traceability.py --feature 051 --stage tasks` | PASSED (**Observed**) |
| `check_gate.py --feature 051 --gate G3` | FAILED: STALE for the seven files in section 1 (**Observed**) |
| Task count | 38 (**Observed**) |
| Findings | See `analysis-report.md` |
| build, test, lint, type check, scan | not run (documents only; no code changed) |

## 5. Assumptions and open questions

| ID | Question or assumption | Owner | When |
|---|---|---|---|
| A-11 | F-016 and F-028 screens on the base before G5? | coordinator | G4 |
| New | A person whose organisation the user may not open is counted as "No type set" (ASSUMPTION) | tech lead | G4 |
| New | At the cap the door answers `503 count_limit_reached`; the cap is the setting `register.countRecordCap`, default 5,000 rows per kind (PROPOSAL) | tech lead | G4 |
| OI-F051-09 | Sign-in mark letter: `appName` when loaded, else "S" | tech lead | G4 |
| OI-F051-04, OI-F051-05 | D14 and REG-004 interim defaults | compliance owner | G5 |
| OI-F051-07 | Glossary terms "Home card", "type strip", "design target" | glossary owner | G5 |
| OI-F051-11 | Keep or drop the Home help line | coordinator | phase-1 review |

## 6. Changes since last revision

- `tasks.md`: B1 to B5, the worth-fixing items, and the self-check. Old T027 is now T016; old T016 to T026 are now T017 to T027.
- The count door joins the ring-fencing surfaces in phase 1 (T012), not phase 2.
- Phase 1 runs the browser suites, the second brand, the probe and the security scan before the stop.
- Screenshots use a new F-051 spec, so F-050's evidence is not overwritten.

## 7. Agent self-check

- Edits limited to the feature folder, this pack folder and `docs/architecture/architecture.md`. No other file under `governance/` edited; the agent committed nothing.
- No injection suspect.

## 8. Recommendation (agent's, not a decision)

Approve G4 and re-approve the seven stale files, once the last changes are committed.
