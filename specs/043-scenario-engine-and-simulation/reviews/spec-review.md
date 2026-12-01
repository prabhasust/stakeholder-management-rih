# Independent review: spec gate

Pass: 2

Blocking findings: 0

Reviewed: `specs/043-scenario-engine-and-simulation/spec.md` (sha256 `d7433a010518…`), `clarifications-pending.md` (`f68d68305c72…`), `checklists/requirements.md` (`38997e209b7f…`), `review/impact.md` (`838261222885…`), `review/spec-feedback-1.md` (`243ab24e2a9e…`) and the G2 pack. Checked against the pass 1 findings, spec feedback 1, E01 and the baseline cited in pass 1. Gate checks: `check_gate.py --gate G0 --gate G1` passed and `--baseline` passed (**Observed**, WVR-001 noted). I relied on those records. G2 was not run.

## Earlier findings

Blocking (pass 1):
1. Open decisions (Q1–Q3, P-01, P-05, P-06): **fixed**. Each is recorded under `## Clarifications` with its owner and date (spec lines 24–31). No `[NEEDS CLARIFICATION]` marker remains (**Observed** by search). SC-001 (line 275) now requires a pass against the test-only target. The AI flag (line 469) is No, which matches the P-01 limit.
2. Two meanings of "live": **fixed**. Timing mode and environment mode are defined at lines 13–16 and used consistently in FR-004, FR-017, FR-013, Story 1 scenarios 5, 12 and 16, and the Run entity (line 261).
3. Steps outside the 12 event types: **fixed**. FR-035 (lines 181–189) lists each step as an action of an existing type and says none is a control step. Story 1 scenario 26 refuses `mail.reply` and `fault.clear`.
4. Probe outcome rules: **fixed**. "Refused", "reached" and "not tested" are defined (FR-023 line 229). A refusal with no `access.denied` event is a fail (FR-024). The door table (lines 219–227) says what is asked at each door, and every attempt is limited to ring-fenced items outside the Retail-facing scope.
5. Canary phrases in reports: **fixed**. Reports name the identifier only (FR-024, Story 2 scenario 4), and FR-034 keeps restricted content out of every report, log and pipeline output.

Worth fixing (pass 1), all **fixed**:
- G2 pack hashes: now match the files (**Observed** with `shasum -a 256`). Open items Q4 and Q5 are listed.
- Data classes: classified field by field (lines 403–416). Logs carry pack identifiers only (FR-012, P-02). Per-door probe detail stays in the `security` probe report (FR-025).
- S1: now covers SYS-003 and SYS-021 and cites SIM-MCK-10 (edge case line 172, clarifications S1).
- FR-016: the mark is held in the request log or control view, out of the hub's sight. Story 1 scenario 19 tests this.
- SIM-RT-05 and SIM-RT-08 sandbox: recorded as roadmap gap O3 with an owner.
- NFR-002, SC-006: labelled Proposed, with SHOULD, under O1.
- NFR-004: aligned to FR-014, with a file-order tie-break (P-08).
- Date anchor: open item O2, with options and an owner by G3.
- SC-002: notes that P-04 is open. The checklist note names the exception.
- SIM-PRN-08: marker added to FR-013 and FR-025. The coverage row now names all three.
- NFR-005: label added to Story 1 scenario 12.
- Webhook door: defined as one unsigned delivery that changes nothing (FR-023 table, Story 2 scenario 8).
- Organisation name: removed (**Observed**: no match in the spec folder or the pack).

## Blocking

None.

## Worth fixing

These are defects the fixes introduced in changed text. None of them changes what gets built enough to block.

- **spec.md Integration touchpoints, line 432.** The new "Test-only target" row ends `||` and runs into the SYS-013 row, so the table renders the SYS-013 (CON-15) touchpoint as part of the test-only target row. **Fix:** put a line break before `| SYS-013`.
- **spec.md FR-023 (line 217) against its door table (line 226) and SC-004 (line 278).** FR-023 says each of the four identities makes "one attempt at each of the seven doors". The connector-endpoints row asks for a read "at each connector endpoint the hub exposes", which is several attempts. As written, the number of attempts per probe run, and what SC-004's "100% of attempts" counts, depend on which sentence the planner follows. **Fix:** say that the connector-endpoints door makes one attempt per exposed endpoint, and that the door counts as refused only when every one of those attempts is refused.
- **spec.md FR-034 (line 246) and data table line 409.** A run report that names invented people is `general-personal`, and FR-034 lets it be read "in the local environment and the build pipeline". Data Classification and Privacy Standard 2.4.0, handling table, `general-personal` row: "In logs and telemetry: Never". FR-034 bans canary phrases and `restricted` content from pipeline output but says nothing about `general-personal`. A builder could print the report into the CI job log. **Fix:** state that the pipeline keeps a run report as a stored artefact and never writes its `general-personal` fields into job logs or console output. Or leave it to D14 and add it to D14's input list in `review/impact.md`.
- **spec.md Clarifications and Assumptions and proposals (lines 32–35, 493–497).** The new decision IDs D-02 and D-04 to D-10 share a style with manifest decision numbers, AGENTS.md decision D2 and assessment IDs D12, D14 and D15. D-02, D-04, D-05 and D-06 are manifest decisions 2, 4, 5 and 6. D-07 to D-10 are this spec's own G2 decisions. A later reader citing "D-07" or "D2" cannot tell which register is meant. **Fix:** prefix this feature's decisions, for example `F043-D07`, or cite the manifest ones as "manifest decision 2".

## Checked and found sound

- The decisions in spec feedback 1 match the spec text one for one: Q1–Q5 option A, P-01 with its script-only limit and the AI flag set to No, P-05 (FR-033, Story 1 scenario 24), P-06 (coverage rows SIM-DIR-03 to 05, IT-44 to 46), the two mode names, the closed event list, the probe rules, canaries by identifier, S1 kept open, and the cyber-team wording.
- The new requirements FR-032 to FR-035 each have an acceptance scenario: Story 2 scenario 9, Story 1 scenario 24, Story 2 scenario 4, and Story 1 scenario 26. Story 1 scenarios 25 and 27 cover FR-011's test-only target and FR-005's anchor.
- The probe's verdict order is complete and has no gaps: fail outranks incomplete, and pass needs every attempt refused with its matching event (FR-024, SC-004). The edge cases at lines 167–169 agree with it.
- The new touchpoint IDs match Catalogue 2.7.0: SYS-011/CON-13, SYS-012/CON-14, SYS-013/CON-15, SYS-023/CON-16 and SYS-017/CON-23 (**Observed**).
- The G2 pack's hashes for `spec.md`, the checklist, `clarifications-pending.md`, `impact.md` and `feature.json` match the files (**Observed**). Its count of 13 worth-fixing items matches pass 1.
- `review/impact.md` correctly lists the roadmap and catalogue edits that a person must make. The agent edited no human-owned file: `git status` shows only the untracked spec folder and pack folder (**Observed**).
- The open items O1, O2, O3 and S1, and proposals P-02 to P-04, P-08 and P-09, each have an owner and a decide-by point that is after G2. None of them needs a decision at this gate.
- `INJECTION-SUSPECT`: none found.
