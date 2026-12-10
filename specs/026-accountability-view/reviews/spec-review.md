# Independent review: spec gate

Pass: 1

Blocking findings: 0

Relied on: G0 and G1 records (`check_gate.py --gate G0 --gate G1` passed in this review; WVR-001 noted). G2 not checked, as it is the gate under review. The G2 pack's hashes for `spec.md` and `clarifications-pending.md` match the files now (Observed).

## Blocking
- None.

## Worth fixing
1. **Status filter against board and table: the rules disagree** (`spec.md` FR-002, FR-005 Status, FR-007, Story 2 sc. 4, Story 3 sc. 1 and 3). The answer key (FR-019) will need one answer for each of these, and the spec gives none.
   - The board has no column for a Cancelled commitment. The list shows it when "include closed" is chosen, because FR-002 calls Cancelled closed. Story 3 sc. 3 says "Show as table" shows "the same items in the same order", and Story 3 sc. 4 says the table shows a column's items.
   - Does the status filter "Open" include an overdue commitment? The board's Open column does not. Does "Closed" include Cancelled?
   - Does the status filter "In progress" match anything for risks or issues?
   - Fix: add one sentence to FR-005 or FR-007 for each. For example, "the Open filter matches the Open column's rule", and "Cancelled commitments are listed only in the table when closed items are included, and are never on the board".
2. **Board default for closed items is not stated** (Story 1 sc. 4, FR-002, FR-007). The default list holds open items only, but the board has a Closed column. Say whether the Closed column is empty or hidden by default, or filled once "include closed" is chosen. SC-003 and FR-014 (column counts) depend on it.
3. **"Open" is used with two meanings** (FR-002 against the board column "Open" in FR-007). An open commitment can be overdue and so sits in the Overdue column. A short note beside the column list would help the test author and the answer key.
4. **FR-009 against the "Closed" column** (FR-009, Story 3 sc. 4). The link "Show all <n> in the table" opens a table "filtered to that column", and the Closed column needs "include closed" to be on. State that the link sets it.
5. **Assumptions table** (`spec.md`, "Assumptions and proposals", A-01). It is typed "Assumption (Observed)" but holds observed facts and a reuse list. This is harmless, but the facts could be moved to the A-01 evidence line in the Assumptions section.
6. **Roadmap dependency** (Dependencies table against `features.yml` F-026 `depends_on: [F-021]`). The spec also depends on F-006, F-013, F-014, F-023, F-048 and F-050 to F-052, and it plugs into the unbuilt F-022. The G2 pack already notes this for the product owner. It is a human-owned file, so no change is needed here.

## Checked and found sound
- **Baseline IDs**: FS-ACV-01 and FS-ACV-02 are quoted accurately, and S12 matches the functional spec. I grepped about 35 other cited IDs in `governance/baseline/` (NFR-PERF, NFR-UX-10, IT-30/109/115/121, SIM-MCK, SIM-DAT, SYN-KEY, SYN-CHK, BRU-09/10, FS-ACC-08, BR-28 and others), and all exist. Nothing is invented. The Scope coverage table has a row for each.
- **Reused rules match their sources**: FR-003 restates F-021 FR-012 exactly (before today is overdue, today is not, today to +7 is due soon). FR-002 matches F-021's commitment statuses and F-023 FR-006 (a risk is Open or Closed). F-021 FR-019 names its fourth column "Done", and F-026 renames it "Closed" under Q2.
- **Roles**: FR-011's six roles with access, and the three without (hub administrator, compliance reviewer, UST support administrator), agree with F-006 FR-004 and FR-006.
- **Counts add up**: FR-018 gives 6 issues, 10 commitments and 6 risks, which is 22 items. Case 1 gives 3 + 6 + 3 = 12 items. This agrees with SC-008 and with the G2 pack (5 stories, 20 FRs, 3 NFRs, 10 SCs). Every board column is filled by a named case.
- **Assumed defaults Q1 to Q4**: each is in `clarifications-pending.md` with options, a recommended default and the `(assumed - pending review)` mark. None contradicts an approved source, weakens a control or adds scope. Each is the most restrictive option. Q3 avoids a per-person measure, so the "scores or ranks a person" flag stays No. See the table below.
- **Access and ring-fence**: FR-006 and FR-010 treat a hidden person or organisation as non-existent, in filter values, counts, headings and direct links. Story 4 covers the canary, restricted, only-hidden, soft-deleted and archived cases. Read logging is covered.
- **Out-of-scope boundaries**: the view is read-only, sends nothing outside, and adds no schema (A-05). No CRM, media tools or external portals. No technology choice is named beyond catalogue IDs and shared standard terms.
- **Touchpoints and flags**: SYS-006 and CON-08 are named as read-only, as the signed-in user. SYS-008 and CON-10 are noted as not used. The AI flag is Yes, with the WVR-002 and E09 assessment named. The regulatory flag lists rows for the compliance owner and decides none.
- **Facts against assumptions**: baseline rules carry sources, and proposals (P-01 to P-04, case names, timing-test method) are labelled and owned.

## Assumed defaults for the approver

| Item | Default applied | Contradicts a source or weakens a control? |
|---|---|---|
| Q1 Issues before F-022 | Show stored issues; "closed" means closed, anything else open; no link until F-022 | No |
| Q2 Board | Columns Open, In progress, Overdue, Closed; read-only; Cancelled in no column | No |
| Q3 Owner | Group by owner in name order, no counts; stakeholder is a person or an organisation | No |
| Q4 Due date | Commitments only; "No due date" on issues and risks; no field added | No |
| P-01 to P-04 | Ordering within a group; dropped hidden filter; 22 named cases; escalated risk stays Open | No |
