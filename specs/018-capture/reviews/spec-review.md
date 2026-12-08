# Independent review: spec gate

Blocking findings: 3

Pass: 2

Reviewed: `specs/018-capture/spec.md` (`a2e8ae8b8779`), `clarifications-pending.md`, `checklists/requirements.md`, `review/spec-feedback-1.md`, `review/impact.md` and `governance/packs/018-capture/G2-pack.md`, against E01 and the specify list of `prompts/author-self-check.md`. All pass 1 findings are fixed. N1 was missed by pass 1. N2 and N3 come from the new text.

## Blocking

- **N1. A meeting cannot be confirmed or opened through F-016 as built (spec.md FR-016 line 296, A-01, coverage row FS-INT-05 line 461).**
  - FR-016 confirms a meeting item under F-016's rules, with its source type and reference.
  - F-016's write door checks every chosen source. For `calendar-event` the check always answers `not_openable` (`services/bff/src/interactions/source-view.ts:129`), and the save is refused 400 naming `source` (`services/bff/src/api/interaction-write-doors.ts:256`).
  - "View source" on a calendar event always answers `source_unavailable`. This is DEC-F016-09 and CR-F016-06, still open with the product owner (`docs/roadmap.md` lines 135 and 143).
  - The spec, the G2 pack and `impact.md` never mention either, and FS-INT-05 is marked "Covered".
  - The plan would have to lift another feature's open restriction without a decision, or drop the meeting's source.

  Fix: decide and record one of these.
  - (a) The product owner and security lead approve CR-F016-06. This is a calendar read, which DLG-001 does not delegate. Add it to OI-09 and cover "View source" for users who are not opted in or have opted out.
  - (b) The restrictive interim. Confirming keeps the event reference taken from the user's own capture item, as a named change to F-016's write door. "View source" stays unavailable for meetings, FS-INT-05 is marked Partial, and an open item records it.

- **N2. A capture user without the column profile cannot review or confirm their own pasted notes (FR-040 line 278, FR-042 line 301, US3 scenario 14).**
  - FR-040 lets a Data Steward paste notes.
  - The column profile roles are Engager, Relationship Owner and S&E Lead only (`data/synthetic/access-settings-seed.ts:32`).
  - So a user whose only capture role is Data Steward sees their own text masked. FR-042 then says confirming carries it into the interaction's notes.
  - F-016's door refuses a write that names a field hidden from the user (`interaction-write-doors.ts:61`, F-006 FR-003).
  - The build must either bypass that control, saving text the person could not check, or leave an item that cannot be confirmed.

  Fix: the restrictive rule is to refuse "Add notes" to a user without the column profile, with a plain message and a scenario. Say what happens to a waiting note item if the user later loses the profile (masked, dismiss only).

- **N3. The new per-user records have no access rule (FR-006, FR-009, FR-024, FR-027 line 329, FR-041, A-02, OI-10).**
  - Opt-in records, read points, rate records and waiting attachment references are new records in the record store.
  - Only the rate record has "Nobody else MUST be able to read them". The explicit access-rule change (FR-041, OI-10) covers capture items only.
  - None of the four is given a scope or sensitivity (DC-01, NFR-SEC-D03).
  - Scope and sensitivity alone would let colleagues read a person's rate. This is the defect of pass 1 B2 again.
  - Nothing says only the user may write their own opt-in. Another writer could cause a calendar to be read without consent (D5).

  Fix: extend FR-041's scope, sensitivity and owner-only read and write rule to all four record types. Add them to OI-10, the ring-fencing test pack and a refusal scenario.

## Worth fixing

- FR-041 and FR-043: items of a user cleared to restricted, or holding the ring-fenced scope, are restricted or ring-fenced records. FS-ACC-08 and F-016 FR-011 require their reads to be logged. FR-043 covers changes only, and FR-042 covers note text only. Require the log entry for inbox, review and count reads.
- FR-041: the scope and sensitivity rule has no scenario that checks the values set at creation. Also, a user who loses a scope or clearance can no longer read old items, so duplicate detection would miss them (FR-003, FR-017) and offer the same source again. Say what is wanted.
- FR-020, US4: require the "already recorded" check again at confirm. As written it runs when the item is opened, or for two confirms at the same moment. An item opened before the colleague confirmed could create a second interaction.

## Checked and found sound

Pass 1 blocking findings:

| Finding | Result |
|---|---|
| B1 meeting save and add-in package | Fixed (FR-038, FR-039; OI-09). See N1 for what happens at confirm |
| B2 existing table, classes, owner-only items | Fixed for capture items (FR-019, FR-041, FR-042). See N2 and N3 |
| B3 "Add me" | Fixed (FR-020). Recorded as not met (OI-07) |
| B4 opting back in | Fixed (FR-007, US2 scenario 11, SC-004) |
| B5 signed-in session | Fixed (FR-009, US2 scenarios 3 and 7, SC-002) |
| B6 audit of create and dismiss | Fixed (FR-043) |
| B7 email cases MSY-05, 08, 10 | Fixed (FR-020, FR-044, FR-035) |
| B8 capture rate | Fixed (FR-027, US8). See N3 for enforcement |
| B9 roles | Fixed (FR-040, US1 scenario 14) |
| B10 Q2 and Q3 decisions | Fixed. No marker remains |

- All fifteen pass 1 "worth fixing" points are applied.
- `check_gate.py --baseline` and `--gate G1` pass.
- The four hashes in the G2 pack match the files.
- IT-07's scenario file, IT-09 and FS workflow 8.2 step 5 are quoted correctly.
- Governance flags are answered. Nothing sends outside the organisation or adds out-of-scope functions.
- ID coverage was checked by reading the table. My script for it was not permitted to run, so it is not a full traceability check.

## Decisions for the approver

The spec has no "(assumed - pending review)" line. These were decided by the coordinator under DLG-001.

| Question | Decision | Note |
|---|---|---|
| Q1 | Add-in saves one chosen email or meeting | A meeting save lets CON-03 read an event without opt-in. The security lead decides at G3 (OI-09) |
| Q2 | Reads only on a request from the signed-in app | 30 minutes not met for signed-out users |
| Q3 | Attachments take the user's chosen sensitivity | IT-06 not met |
| Q4 | No AI | F-020 |
| Q5 | References only | A deleted email loses the attachment |
| B3 | "Already recorded" replaces "Add me" | Departs from the baseline until OI-07 is closed |
