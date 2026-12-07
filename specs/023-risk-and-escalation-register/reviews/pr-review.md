# Independent review: pr gate

Blocking findings: 4

Pass: 1. **Blocked.** Read `E06-code-review.prompt.md`. Reviewed the tree at `87653c5` plus the three uncommitted files (G6 pack, `tasks.md`, `uat.md`). All evidence is simulated mode.

## Blocking
- **B1 (High). `data/synthetic/config/pack.json` (2.13.0); `tasks.md` T018, T091:** the delivered tree does not start. **Observed:** `npm test -- tests/system/risk-read.test.ts …` fails with "The seed GEN-018 has no review record yet", and all 6 cases are skipped. The G6 pack reports 111 test files failing in the full `npm test` (read there, not rerun). The system, security, answer-key and browser results for this feature come from a temporary 2.11.0 pack, so access and ring-fencing behaviour has not been shown on what would merge. Merging would stop the base starting. Fix: after F-016 merges, merge the base, finish T018, have a person write `directory-review-GEN-018.yaml` and `change-records-review-GEN-009-R8.yaml`, then run the full `npm test` and the browser set (T091) and review again.
- **B2 (High). `tasks.md` T089:** the secret scan has not run on this branch. The builder was refused, and so was this review. `WVR-E2E-01` says the security scan always runs in full. Fix: a person runs `gitleaks detect --source . --config .gitleaks.toml --no-banner` and records the result.
- **B3 (Medium). `G5-pack.md` section 7; `evidence/screens/` (FR-030, SC-010; T098):** the screenshots predate three screen fixes and the final F-051 merge. FR-030 requires the pack to show each screen as built beside its target, and nobody has looked at the fixed screens. Fix: after B1, retake them, compare each, and update section 7.
- **B4 (Medium). `apps/web/src/features/risks/ClearEscalationDialog.tsx:29` (FR-011, FR-024; T099):** `maxLength={2000}` silently cuts a longer pasted note. The history row can never be changed (RS-21), so the cut note is permanent. Fix: as T099 says, keep what was pasted and say it is too long, test first.

## Worth fixing
- **Stale approvals (expected, re-approve at this gate).** Observed with `check_gate.py --gate G4`:
  - G3 is stale for `plan.md`, `quickstart.md`, `contracts/risk-answer-key.schema.json` and `contracts/risk-screens-ui.md`.
  - G4 is stale for `tasks.md`, which has the Phase 13 tasks as well as ticks.
- **Medium. `apps/web/src/features/risks/RiskPeople.tsx:41` with `risk-messages.ts` `case "role"` (FR-015, FR-024):** `situation.wrongSide` is set whenever a person is chosen, so every `role` refusal reads "That role doesn't fit this person". The list already offers only active roles of the right side. The refusal a user can really get is a role retired since the dialog opened, and it shows the wrong advice. Fix: set `wrongSide` only when the chosen role's side differs from the person's, and test the retired case.
- **Medium. `apps/web/src/features/risks/EscalatedRisks.tsx` `Row` (FR-022, Story 6 scenario 3):** the escalated list shows no sensitivity badge. The screenshots show it: "Regulator may bring a review forward" is marked Sensitive in the register and unmarked in the escalated list. Fix: show `SensitivityBadge` as `RiskTable` does.
- **Medium, Inferred (not reproduced). `services/bff/src/api/risk-write-doors.ts` `writeNewRisk` with `register-write-doors.ts` `once`/`isFinal` (FR-005):** if the create succeeds but the read-back fails, the reply is `outcome_unknown`, which is not kept. A second Save with the same Idempotency-Key then creates a second risk. It is not counted as blocking because the user is told to check first and the F-014 doors behave the same way. Fix: remember the created id against the key, so a retry only reads the page.
- **Low. `services/bff/src/api/risk-link-doors.ts` `end` (FR-019):** ending a relation does not check that the user can open the related issue or interaction. Someone who may edit the risk and still holds the relation id, for example after the record's sensitivity was raised, can end it. The comment says the entry must be "visible to the user", which here covers only the relation row. Fix: give the one 404 when the related record cannot be read, or record that this is accepted.
- **Low. `G5-pack.md`:** it no longer matches the files. It says 91 of 94 tasks are ticked and gives the Phase 12 hash of `tasks.md`; Phase 13 has since added T098 to T100. Fix: refresh it in the closing round and commit the three modified files. Leave `test-results/debug-t016.txt` out.
- **Low. `RiskFilterBar.tsx`:** the "Filter by owner" dialog reuses the owner picker, so its button says "Save" although nothing is saved.
- **Low, ADVISORY (readability).** `EscalationLevel` is declared in `risks/escalation.ts`, again in `risks/risk-page.ts`, and again in the canonical model. `mocks/record-store/server.ts` `auditActions` lost a space after `=>`.

### For the approver to decide (already declared by the builder, not counted above)
- **FR-031, SC-011 and Story 2 scenario 6 are not met:** there is no Home "Open risks" card. F-051 is on the base, so the spec's "carried" clause does not apply. The approved tasks accepted the gap (OI-F023-12); the spec still says MUST.
- **Test-first gap (Constitution P10):** T030, T067, T068, T072 and T077.
- **Owner names:** most screenshots show the owner and "Escalated by" as "Hub user", and the owner picker offers two people. The pack puts this down to the internal-people sync. Check it is acceptable before showing the screens.
- **New wording** for text over its limit (T095).
- **Traceability** fails for FS-NOT-04, FS-POS-02, FS-R2-02, FS-RPT-01 and FS-SOC-03 (read in the packs, not rerun).

## Checked and found sound
- **Seed counts (SYS-006, 2.13.0), counted:**
  - 59 risks: 25 matrix, 16 named and 18 earlier.
  - 3 escalated, 2 closed, 2 archived.
  - 0 ratings differ from likelihood × consequence.
  - 14 history rows, 9 events, 7 relations.
- **Answer key, counted:** 186 entries, 70 cases, 735 outcomes, 47 events, 5 matrix configurations.
- **Escalation:** the flag, history line and event are one change set on the risk's version. The event holds no description or actions. Recipients are judged on each contact's own access.
- **Access:** risk reads and lists run as the signed-in user, and counts are taken after filtering. Only the owner or a holder of the new risk-only approval may escalate or clear. History and event rows cannot be changed in the mock.
- **Input handling:** request bodies refuse undeclared properties, including `rating`. An edit sends only changed fields, so a masked value is not written back from the form.
- **Answer-key outcome test:** it sends each outcome through its door and checks that a refusal writes nothing (read, not run).
- **Protected files:** against the base, the only changes under `governance/` are this feature's approvals and packs. Nothing under `prompts/`, `.github/` or `.claude/`.
- **Run in this review:**
  - Baseline check, type check and lint pass.
  - 79 risk unit and web unit tests pass.
  - The one system suite tried fails (B1).
- **Not run here:** build, full `npm test`, browser and security suites, residency, Graph scopes, secret scan.

## Assumed defaults for the approver
| Default (`implementation-notes.md`) | Effect |
|---|---|
| Final pack version is 2.13.0 | Needs the GEN-018 and GEN-009-R8 reviews |
| The 1 to 5 scales have built-in words | Client scale names would be a later change |
| The sensitivity badge shows on Sensitive as well as restricted risks | Matches other record headers |
| "Risk" is added to quick create, and the register has "See escalated risks" | Two extra ways in |
| An escalated risk still offers "Close risk", then says to clear first | The refusal is explained |
| A link made from a risk page has link type `mentioned` | As the pack's risk links |
