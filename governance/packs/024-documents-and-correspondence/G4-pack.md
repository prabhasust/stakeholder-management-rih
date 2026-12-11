Blocked

# G4 pack — F-024 Documents and correspondence — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001; delegated to the coordinator agent under DLG-001).
**Blocked by one Critical finding (C1).** It is a one-line fix in `tasks.md`, plus the matching line in the UI contract.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/024-documents-and-correspondence/tasks.md` (untracked on `sdd/F-024`) | `d67d5a587fc3d96d9d25eeafad64fe70c2cff77c62959f3133e3753a7ca6ad7c` |
| `specs/024-documents-and-correspondence/analysis.md` (same text as `analysis-report.md` here) | `f403954d10fae9cf2ee969922d2b695e8241e91b2da529fda4629db424df4bbd` |

`spec.md` `db7bce26723d…`, `plan.md` `854405fe181f…` and the G3 contract files match the G3 record. The G3 check
passes (**Observed**).

## 2. Summary in five lines

1. 106 tasks in 11 phases, test-first, with closing tasks for NFR (T103), security (T104), run book and rollback (T100), and release notes (T101).
2. Every FR, NFR and SC has a task. Traceability check passed (**Observed**).
3. **C1 (Critical):** T097 takes the screenshots at 1280 × 800. The plan says 1024 × 768, so there is no tablet-width picture (P21).
4. **H1:** T083's bad-`url` cases and T037's 501-document cap are built inside the tests, not taken from the pack. The plan prescribes this; the approver decides whether to accept it.
5. Four MEDIUM findings: a wrong cross-reference, decision statuses out of step with G3, a duplicate OI number, and a missing topic-refusal check.

## 3. Trace coverage

`check_traceability.py --feature 024 --stage tasks` → **TRACEABILITY PASSED** (**Observed**). 45 of 45 requirements have
tasks; no orphan tasks; no unknown IDs.

## 4. Review results

Analysis (`analysis.md`): **Critical Issues Count: 1** (C1); HIGH 1 (H1); MEDIUM 4 (M1–M4); LOW 6 (L1–L6).
This tasks list has had no independent review (E-review) yet.

## 5. Assumptions and open questions

| Item | Owner |
|---|---|
| C1: set T097's middle viewport to 1024 × 768; correct `document-screens-ui.md` l. 106 | Whoever edits `tasks.md` (person, or a re-run of `/speckit-tasks`) |
| H1: add pack cases for the bad `url` and the 500 cap, or accept the test-built inputs | G4 approver |
| M2: the G3 record accepted DEC-F024-01 to -06, -09, -10, -12 to -14, but tasks and T105 still call them Open | G4 approver |
| M3: OI-F024-09 is used twice in `plan.md` | Plan owner (architect) |
| Task count 106, above F-023's accepted 40 | G4 approver |
| Open items OI-F024-01 to -11 (sandbox, compliance owner, glossary, IT-122 CR) | As listed in `plan.md` |

## 6. Changes since last approval

First G4 pack for F-024.

## 7. Agent self-check

- Written: `specs/024-documents-and-correspondence/analysis.md`, `governance/packs/024-documents-and-correspondence/analysis-report.md` and this pack. `spec.md`, `plan.md`, `tasks.md` and the contracts were not changed, and no human-owned file was touched. Nothing committed.
- Checks run: `check_gate.py --feature 024 --gate G3` (passed) and `check_traceability.py --feature 024 --stage tasks` (passed). Feature artifacts hashed. `check-prerequisites.sh` was **not run**: not executable, and running it through `bash` needed an approval this session did not have.
- No build or test was run: no F-024 code exists yet.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (agent's recommendation, not a decision)

Reject for now, then fix C1 (and M1 to M4 in the same edit), run `/speckit-analyze` again, and approve once the
Critical count is 0, with H1 decided explicitly.
