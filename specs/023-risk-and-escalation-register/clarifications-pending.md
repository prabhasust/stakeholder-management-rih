# Clarifications pending — F-023 Risk and escalation register

Raised at specify, 2026-12-07, with no person available. Each default is the most restrictive, cheapest
to reverse and closest to the approved baseline (`prompts/clarify-headless.md` step 3). **All five were
accepted at spec feedback 1** by the reviewer, a coordinator agent under DLG-001 (see Answers at the
end). The options are kept for the record.

## Q1 — Who delivers the escalation notification in Teams and email?

**Why it matters**: FS-RSK-03 asks that setting the flag "notify the named escalation contacts", with the
acceptance "Notification sent in Teams and email within 5 minutes". Delivery needs the Teams connector
(CON-04), which does not exist yet, and a send right on mail: F-017 decided its mail connector sends
nothing (F-017 Q4), and the permission register holds no send permission (F-017 Q4, **Observed** there).
The notifications feature F-032 is briefed with "FS section 6.17, with the Teams connector CON-04 and its
mock", and FS 6.17 lists FS-NOT-04 "Risk escalated".

| Option | Answer | Implications |
|---|---|---|
| A | F-023 builds delivery: CON-04 and its mock, and notification mail | Needs a permission-register change (human-owned) and an ADR for a send identity; duplicates F-032's scope; F-023 grows well beyond FS 6.8 |
| B | F-023 records the escalation and the recipients; F-032 delivers in Teams and email and proves the 5-minute target | No human-owned file changes; FS-RSK-03 is covered in part here and finished by F-032; showcase step 8 is complete only when F-032 merges |
| C | F-023 shows an in-hub alert only; no Teams or email | Does not meet FS-RSK-03 |

**Recommended default: B.** It changes no human-owned file, keeps one owner for every notification, and
is cheapest to reverse. **If another option is chosen**: A adds CON-04, a mail send operation, a
permission request and an ADR to this feature; C needs a baseline change.
**Applied** in FR-013, FR-014, Story 3 sc. 4 and 5, Scope coverage (FS-RSK-03, FS-NOT-04), Integration
touchpoints.

## Q2 — Who are the "named escalation contacts", and who may change them?

**Why it matters**: FS-RSK-03 and FS-NOT-04 name "escalation contacts" but no source says who they are,
where they are held or who may change them. Contacts may not be cleared for every risk; telling them
about a risk they may not open would break FS-ACC-03 and FS-ACC-04.

| Option | Answer | Implications |
|---|---|---|
| A | One list of hub users per level (ELT, Board), a setting only the hub administrator changes; a contact who may not open the risk gets nothing; the escalating user is told how many could not be notified, with no names | Most restrictive; FS-SOC-03 uses the same rule for mentions; needs F-034 for a screen |
| B | As A, but the escalating user is told the names of contacts not notified | Reveals another user's clearance to the escalator |
| C | The escalating user picks contacts each time | No standing list; easy to miss a contact; not "named" contacts |

**Recommended default: A.** It reveals nothing about any record or any user's clearance and follows
FS-SOC-03. **If another option is chosen**: B changes the FR-014 message; C removes the setting from
FR-023 and adds a picker to Story 3.
**Applied** in FR-013, FR-014, FR-023, Story 3 sc. 4, 6 and 9. Security lead to confirm.

## Q3 — What does the "configurable matrix" decide?

**Why it matters**: FS-RSK-01's acceptance says "Rating is calculated from likelihood × consequence using
a configurable matrix". The F-005 schema holds the rating as a number from 1 to 25. No source gives band
names or which cells each band covers, and no number may be invented.

| Option | Answer | Implications |
|---|---|---|
| A | Rating = likelihood × consequence (1 to 25); the matrix setting gives each cell a band; no product bands are invented; the client supplies them (P-01); tests use the pack's synthetic matrix | Matches the schema; changing the matrix never changes a number |
| B | The matrix gives each cell both its rating number and its band | More flexible; the number is no longer "likelihood × consequence" |
| C | Rating only, no bands | Ignores "configurable matrix" |

**Recommended default: A.** It reads FS-RSK-01 literally and needs no schema change. **If another option
is chosen**: B changes FR-003 and SC-001 and may need an ADR; C removes FR-004.
**Applied** in FR-003, FR-004, FR-023, FR-026 item 1, Story 1 sc. 2 to 4, P-01.

## Q4 — What statuses does a risk have, and which count as "open"?

**Why it matters**: FS 5.2 gives a risk a "status" with no values. F-014 FR-003 leaves "which values count
as open" to this feature. Workflow 8.5 keeps an escalated risk on the dashboard "until the flag is
cleared with a note".

| Option | Answer | Implications |
|---|---|---|
| A | Open and Closed; "open" means Open; an escalated risk cannot be closed until the flag is cleared with a note | Smallest list; escalation is never silently dropped |
| B | A longer list (for example Open, Monitoring, Mitigated, Closed) as a reference list the administrator manages | Invents values; adds an admin list FS-ADM-01 does not name |
| C | Open and Closed; closing clears the flag automatically | Loses the clearing note of FS 8.5 |

**Recommended default: A.** It invents the fewest values and keeps FS 8.5's note. **If another option is
chosen**: B changes FR-006, FR-018 and the pack; C changes FR-006 and FR-011.
**Applied** in FR-006, FR-018, Story 4 sc. 4 and 5, Story 5 sc. 3.

## Q5 — The risk header's "Next review date"

**Why it matters**: The design reference's header facts table lists Risk: Rating, Status, Owner, Next
review date. FS 5.2 gives a risk no review date, and FS 5.4 sets review periods for people,
organisations and positions only. The design reference says "where a name here differs, the
specification wins".

| Option | Answer | Implications |
|---|---|---|
| A | No review date; the fourth fact is the escalation (level, or "Not escalated") | No schema change; escalation is the risk's key MVP fact |
| B | Add a next review date to risks | Schema change (DC-02 classification, ADR); a review period setting not in FS 5.4 |
| C | Show three facts only | Leaves the escalation out of the header |

**Recommended default: A.** It follows the design reference's own precedence rule and adds no field.
**If another option is chosen**: B adds a field, a setting and a G3 change request; C changes FR-008.
**Applied** in FR-008, Story 6 sc. 1.

---

## Answers (spec feedback 1, 7 Dec 2026)

The reviewer, a coordinator agent under DLG-001, accepted as written: **Q1 option B**, **Q2 to Q5 option A**,
and the Proposals for FR-020 (escalated risks first) and FR-011 (the owner or an S&E lead may clear).
Lines in `spec.md` that depend on a question cite it as accepted. The security lead may still reopen Q2.

## Added at spec feedback 2 (7 Dec 2026)

Decided by the same reviewer; no new question is open. Q3 is extended: the matrix setting also gives each
band a colour level (green, amber, red), set by the hub administrator with the band's name (FR-004). The
settings screens for the matrix and contacts stay with F-034. `RSK-TWICE` ends cleared, so the seed holds
3 escalated risks.

assumed=0 accepted=5 open=0
