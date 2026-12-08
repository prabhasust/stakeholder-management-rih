# pr gate feedback #1

Code gate decision for F-023, pr review pass 1, coordinator agent (claude-coordinator), product owner delegate under DLG-001, 8 Dec 2026. **Not approved.** This round fixes everything that does not need F-016. A closing round follows after F-016 merges.

## This round
**Commit first.** Commit the three modified files: the G6 pack, `tasks.md` and `uat.md`. Leave `test-results/debug-t016.txt` out of every commit.

### Blocking
- **B2, secret scan: done by the coordinator. Do not run it again.** Observed 09:44 to 09:45 local with gitleaks 8.30.1 and `.gitleaks.toml`:
  - `gitleaks git . --log-opts="chore/sdd-factory-setup..HEAD" --redact`: 34 commits to `87653c5`, no leaks found.
  - Each uncommitted file (G6 pack, `tasks.md`, `uat.md`, `reviews/pr-review.md`): no leaks found.

  Record this in T089 and the G5 pack as "Observed by the coordinator", with the commit and time. The rest of T089 stays as written.
- **B4 and T099, T100: clearing note.** Keep the note exactly as typed or pasted, say it is too long and what to do (as T095 does), and add the message to the UI contract. The failing test comes first.

### Spec rule, not optional: build the Home card (FR-031, SC-011, Story 2 scenario 6)
F-051 is on the base, so the "carried" clause no longer applies, and OI-F023-12 is closed by this decision. Add **T101** to Phase 13 and build it, tests first:
- Register the "Open risks" card of F-051's "My work" Home through the framework.
- Show the full 5 × 5 matrix of the open risks the user may open. Each cell has its count, its band in words and its band's colour from tokens. The card links to the register.
- A user who may open no open risk sees the card's empty state with no count.
- Counts are taken after access filtering, as the register's are.
- Compose F-051's card and section-title components. Use no colour, size or spacing literal (FR-030).
- Tests:
  - unit tests;
  - an answer-key check of all 25 cells for every seeded user (SC-011);
  - an access test that a hidden risk changes no count;
  - the card added to the browser spec and the screenshot list.

### Worth fixing: all accepted
- **Role refusal (`RiskPeople.tsx`):** set `wrongSide` only when the chosen role's side differs from the person's. Test the retired-role case first.
- **Escalated list:** show `SensitivityBadge` as `RiskTable` does, test first.
- **Idempotency (`risk-write-doors.ts` `writeNewRisk`):** after `outcome_unknown`, a retry with the same Idempotency-Key must not create a second risk. Remember the created id against the key, so a retry only reads the risk.
  - Test first.
  - Change only F-023's door. F-014's doors have the same gap: write it in `implementation-notes.md` as a follow-up, and do not change them.
- **Ending a relation (`risk-link-doors.ts` `end`):** if the user cannot read the related issue or interaction, give the one 404, as for a record that does not exist. Test first.
- **Filter by owner dialog:** use the button word that the other filter dialogs use, or "Apply" if they have none, not "Save".
- **`EscalationLevel`:** declare it once, in the canonical model, and import it in the other two places. Also fix the missing space in `mocks/record-store/server.ts` `auditActions`.

### Approver items: decided
- **Test-first gap (P10), T030, T067, T068, T072, T077:** for each, undo the code change by editing the file (never `git stash`), run its test, see it fail, then restore the code and see it pass. Record each result as Observed in `implementation-notes.md`; the G5 pack records it in the closing round.
- **"Hub user" as owner and "Escalated by":** find out why the screens show "Hub user" and the owner picker offers only two people.
  - If the cause is in F-023's code, fix it in this round.
  - If it is in another feature's code or seed, name the feature and file in `implementation-notes.md` and change nothing there.

  The closing round's screenshots must show synthetic people's names.
- **T095 wording:** accepted.

## Not in this round (closing round, after F-016 merges)
Leave these for the closing round: T018 at 2.13.0 (B1), the GEN-018 and GEN-009-R8 review records (written by a person), the T098 screenshots (B3), T091, the full `npm test`, and the G5 pack refresh.

The coordinator merges the base into this branch first. In T091, report the traceability IDs FS-NOT-04, FS-POS-02, FS-R2-02, FS-RPT-01 and FS-SOC-03 as gaps or name the feature that carries each; never add an empty citation.

## Tests this round (WVR-E2E-01)
Pack 2.13.0 cannot start until the review records exist, so the tree stays as it is.
- Run `npx vitest run --changed chore/sdd-factory-setup`, then the F-023 browser specs and the 7-spec smoke set on the temporary 2.11.0 pack, as before, and say so.
- Run the access tests in full, because this round changes access code (the relation 404 and the Home card counts).
- No full `npm test` and no full browser suite in this round. The workflow's own end check will fail on B1; that is expected.
- Tests that time out under load and pass when re-run alone count as passed (DEC-TEST-LOAD-01) if they are listed.
