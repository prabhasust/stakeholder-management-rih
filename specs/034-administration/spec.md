# Feature Specification: Administration

**Feature Branch**: `sdd/F-034`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Feature F-034 - Administration. Create the feature with --number 34 --short-name administration. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.19. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

## Clarifications

### Session 2026-12-04 (specify, headless defaults)

No person was available to answer. Five questions were found and written to `clarifications-pending.md` with options and a recommended answer for each.

### Session 2026-12-04 (spec feedback 1, decisions)

The coordinator agent, acting for the product owner under the overnight delegation of 4 December 2026, decided Q1 to Q5 and every finding of `reviews/spec-review.md` in `review/spec-feedback-1.md`. Each answer below is that decision ("Decided, spec feedback 1"). Where the feedback left a point open, the most restrictive option is applied and recorded as an assumption (A-07).

- Q1: Does F-034 add the page that shows F-008's access report, and a navigation item for the SRIH Compliance Reviewer? → **Decided, spec feedback 1: option A**, which carries out F-008 D-Q4. F-034 adds an "Access report" page that shows F-008's access report for a chosen period, and an "Access report" navigation item under Care for the SRIH Compliance Reviewer only. The page reads only through F-008's existing door; it adds no new data and no new export path. The ring-fencing assessment (D14) covers it. (Story 9, FR-035, FR-036)
- Q2: What may the hub administrator see in the usage report and on the success measures page, given that the role has no access to business records? → **Decided, spec feedback 1: option A**. Totals for the whole hub only: counts and percentages, with no person's name, no record and no split by scope, sensitivity, organisation or person. "Every pilot user active" is shown as "N of M pilot users active". (FR-020, FR-022, FR-028)
- Q3: Does "groups" in FS-ADM-01 mean stakeholder groups, or the directory-group mappings that F-006 holds as ring-fencing settings? Does the admin area change F-006's ring-fencing settings? → **Decided, spec feedback 1: option A**. Stakeholder groups (FS §5.2, FS-REG-08). The admin area does not show or change F-006's ring-fencing settings, which are still changed only through F-006's doors with F-006's checks. A screen for them is carried to the next replanning. (FR-001, FR-013)
- Q4: Screen S18 lists "AI field modes". Does F-034 build their editing? → **Decided, spec feedback 1: option A**. No. FS-AIG-01 and FS-AIG-02 belong to F-019 (FS §6.15). The admin area keeps a section for AI field modes that F-019 fills. A section no feature fills is not shown. (FR-031)
- Q5: How does the success measures page get a value for a measure whose source feature is not merged yet, or that a person checks by hand? → **Decided, spec feedback 1: option A**. F-034 works out "Use" (FS-ADM-03) and "Commitments" (FS-COM-01) from records. Capture rate, briefing time and the AI-lines part of "AI trust" use the definition their own feature publishes. Until that feature is merged, the page shows "Not measured yet" and names the feature. The six-week question check and the permission-test result are entered by the hub administrator as a result: met or not met, the date, who checked, and a note. (FR-025 to FR-028)
- "Commitments" measure (review blocking finding 2) → **Decided, spec feedback 1**: every commitment in state Open, In progress or Done (FS §8.4) that is not archived; Cancelled is left out. The same words are used in FR-025, Story 6 scenario 4, Key Entities and the answer key (constitution P3).
- Worth-fixing findings 3 to 14 → **Decided, spec feedback 1**, as applied in FR-001, FR-002, FR-003, FR-004, FR-010, FR-011, FR-017, FR-019, FR-025, FR-027, FR-033, the Key Entities and the edge case on notification defaults.

### Session 2026-12-05 (spec feedback 2)

`review/spec-feedback-2.md` repeats spec feedback 1 word for word, from the same coordinator agent under the same delegation. Every one of its 15 points was already applied; they still stand. These are decisions made by a delegated agent, not by a person: the approver confirms them by approving G2 (independent review, worth-fixing finding on "Decided"). Two points needed more work:

- The independent review (`reviews/spec-review.md`, pass 2, blocking) showed that "no schema change" was not true for interaction types and the values of the two rating scales: F-005 has no table for them. Feedback 2's "Anything else" rule applies: the most restrictive option is applied and recorded as assumption A-08. The "no field is added" statement now covers roles, stakeholder groups, topics and categories only; where interaction types and the state of rating-scale values are held is a named decision, change request CR-03 on F-005 with an ADR, decided at G3. Nothing is built for them before that decision (FR-001, FR-002, Q6 in `clarifications-pending.md`). Spec feedback 3 has since decided Q6 (next session); A-08 is now a decision, not an assumption.
- Feedback 2 item 1 again says the page offers "F-008's export". F-008 still publishes none, so A-07 stands, with a Reviewer note (A-07).

### Session 2026-12-05 (spec feedback 3, decision on Q6)

`review/spec-feedback-3.md` (headed "Spec feedback 2" in its own text) is from the same coordinator agent under the same delegation. It replaces the re-issued copy of feedback 1 (`review/spec-feedback-2.md`). All of feedback 1's decisions stand, except item 8, which it narrows. It decides Q6, which this spec had applied as an assumption (A-08). The approver confirms it by approving G2.

- Q6: Where are interaction types and the state of rating-scale values held? → **Decided, spec feedback 3: option A.** Scope stays as FS-ADM-01 names it. Interaction types (add, rename, retire, reinstate and the "internal only" mark) and retiring a rating-scale value stay in F-034 (item 1). Where they are held is change request CR-03 on F-005, next to CR-01 and CR-02. CR-03 is a schema change, so it needs an ADR (AGENTS.md), and it is decided at G3. The spec states the need and the change request; the plan proposes the design. Existing data MUST keep reading: today's `srih_interactiontype` text and the `srih_setting` scale values migrate without loss (item 2). (FR-001, FR-002, Story 1 scenarios 1, 5 and 10, Story 2 scenario 7, A-08, CR-03)
- Feedback 1 item 8 ("No new fields on F-005's tables, so no schema change") → **Narrowed, spec feedback 3 item 3**: it covers roles, stakeholder groups, topics and categories only. (FR-001, Story 1 scenario 1, Key Entities "Reference value", Data classes row "Reference values")

## User Scenarios & Testing *(mandatory)*

Terms (from FS v1.5 §5.2, §5.4, §6.19 and §9.4 S18):
- **admin area**: screen S18.
- **reference list**: one administered list of values. The lists are roles, stakeholder groups, topics, categories, interaction types and the values of a rating scale.
- **reference value**: one entry in a reference list.
- **setting**: one administered value with a key, such as a threshold, a review period, a notification default or a measure target (FS §5.2 Setting table).
- **pick list**: the active values of a reference list, in their set order, offered wherever a user picks one on a record or a link.
- **retire**: stop a value being picked while keeping it on every record and link that already carries it (FS-ADM-02, BRU-09).
- **access settings**: F-006's ring-fencing settings. These are the group-to-role, group-to-scope and group-to-clearance mappings, the ring-fenced scope flag, the hidden-field list and the column-profile holders (F-006 FR-012).

Other terms follow F-013's spec: door, started system, seeded user, pack, answer key.

### User Story 1 - The hub administrator keeps the reference lists without vendor help (Priority: P1)

The hub administrator opens the admin area and keeps each reference list up to date. They can add a value and rename it. Where FS §5.2 gives the list those fields, they can also describe it (roles and stakeholder groups), change its order (roles), set its side (roles) and set its parent (stakeholder groups, topics and categories). The change is offered to users at once, and no code release or vendor is needed.

**Why this priority**: This is the core of FS-ADM-01 and NFR-MNT-01 ("without vendor help"). Every register, capture and reporting feature picks from these lists. BI-02 says client specifics are settings, not code.

**Independent Test**: Sign in as the seeded hub administrator and run the admin test script over the pack's reference lists: add, rename, reorder and set the side. After each change, read the pick list as a seeded engager and compare it with the answer key.

**Acceptance Scenarios**:

1. **Given** the seeded hub administrator opens the admin area, **When** they choose a reference list, **Then** they see every value in it, active and retired, in the list's order. Each value shows its name and state ("Active" or "Retired", as a word and an icon), and only the other fields FS §5.2 gives its list: a role also shows its side (Stakeholder or Client), description and order; a stakeholder group its description, parent group and the release from which it is live; a topic or category its parent; an interaction type its "internal only" mark (FS-DM-02). No field is added to F-005's Role, Stakeholder Group, Topic or Category tables, so these four lists need no schema change (Decided, spec feedback 1 item 8, narrowed by spec feedback 3 item 3). Interaction types and the state of a rating scale's values are held where change request CR-03 on F-005 decides. CR-03 is a schema change, decided at G3 with an ADR (Decided, spec feedback 3).
2. **Given** the administrator adds a stakeholder role named in the answer key's scripted change, **When** they save, **Then** the next pick-list request for stakeholder-side roles by a seeded engager includes it, in its set order, with no code release (FS-REG-08 acceptance "available on links immediately").
3. **Given** the administrator renames a value, **When** they save, **Then** every record and link that carries the value shows the new name, and the old and new names are both in the change log, which the seeded SRIH Compliance Reviewer reads (FR-017).
4. **Given** a list with a set order (the Role table's order field, or the order of a rating scale's values as FS §5.4 lists them), **When** the administrator moves a value up or down, **Then** the pick list shows the new order on the next request.
5. **Given** the administrator adds an interaction type and marks it "internal only", **When** they save, **Then** the interaction-type pick list includes it, and the type carries the "internal only" mark that FS-DM-02 relies on. Where the type and its mark are held is decided at G3 (CR-03; Decided, spec feedback 3).
6. **Given** the administrator adds a stakeholder group, topic or category under a parent of the same list, **When** they save, **Then** it shows under that parent. **Given** a parent that would make a value its own ancestor, **When** they save, **Then** the change is refused with a reason, and nothing changes.
7. **Given** a name that is empty, longer than the limit the plan sets, or the same as another value in the same list (ignoring case), **When** the administrator saves, **Then** the change is refused beside the field with what to change, and nothing changes.
8. **Given** the administrator adds a stakeholder group, **When** they save, **Then** it is available as a stakeholder group on organisations and people with no redesign (NFR-CAP-03, FS-DM-06). It is marked with the release from which it is live (FS §5.2 "live from release").
9. **Given** the status rating scale (Strong, Steady, Cooling, At risk), **When** the administrator tries to add a value to it, **Then** it is refused with the reason that the scale has exactly the four values FS §9.2 gives a status colour and icon for. Renaming, reordering, retiring and reinstating its values work as for any list (Decided, spec feedback 1).
10. **Given** the pack's interactions, each carrying its type as `srih_interactiontype` text, the two scales held as `srih_setting` rows (`statusRating.scale`, `sentiment.scale`), and the interactions and assessments that carry a scale value, **When** the storage that CR-03 decides is in place, **Then** every interaction shows the same type and every interaction and assessment the same scale value as before; each type and scale value the pack holds is in its reference list as Active, in the order FS §5.4 gives the scales; and the answer key's count of records carrying each value is unchanged (Decided, spec feedback 3 item 2).

---

### User Story 2 - A value is retired, never deleted, and history stays intact (Priority: P1)

The hub administrator retires a value that is no longer used. It disappears from every pick list. Every record and link that already carries it still shows it, marked as retired. The administrator can bring it back. No one can delete a value.

**Why this priority**: FS-ADM-02 and BRU-09. Deleting a value would break the history of every interaction, link and assessment that carries it.

**Independent Test**: Retire each kind of reference value that the pack seeds in use. Check the pick list, old records, a new record that tries to use the value, and the delete door. Compare each with the answer key.

**Acceptance Scenarios**:

1. **Given** a role that existing links carry, **When** the administrator retires it, **Then** it is no longer in any pick list, and every link that carries it still shows it with a "Retired" mark in words (FS-ADM-02 acceptance "A retired role still shows on old links but cannot be picked").
2. **Given** a retired value, **When** any user saves a new record or link that names it, **Then** the save is refused and the user is told the value is retired (F-005 FR-026).
3. **Given** an existing record that carries a retired value, **When** a user changes another field of that record and saves, **Then** the save succeeds and the record keeps the retired value.
4. **Given** a retired value, **When** the administrator reinstates it, **Then** it is back in the pick list in its set order, and the reinstatement is logged.
5. **Given** any reference value, **When** anyone asks to delete it by any route, **Then** the request is refused, and the value and every record that carries it are unchanged.
6. **Given** the last active value of a list, or the last active role of one side, **When** the administrator tries to retire it, **Then** it is refused with a reason. Every link must carry a role whose side matches the person's type (FS-DM-01), and every list must offer at least one value.
7. **Given** a value of a rating scale, such as the status rating "Cooling", **When** it is retired, **Then** assessments that carry it still show it, marked retired, and it is not offered on a new assessment. Where the value's state is held is decided at G3 (CR-03; Decided, spec feedback 3).

---

### User Story 3 - The hub administrator changes thresholds, review periods and notification defaults (Priority: P1)

The hub administrator changes a setting in the admin area. Examples are the stale threshold, the review period for a record type, the commitment reminder schedule, the default channel for a notification and the digest day. The new value is used from the next time it is read. The FS §5.4 defaults are where the pack starts.

**Why this priority**: FS-ADM-01 names thresholds, review periods and notification defaults. NFR-DAT-08 makes review periods configurable for each record type. FS §5.4 lists the client's defaults, and BI-02 makes them settings.

**Independent Test**: As the seeded hub administrator, change each kind of setting the pack holds. Read it back through the settings door as a seeded user of each business role. Compare with the answer key. Try values that should be refused.

**Acceptance Scenarios**:

1. **Given** the admin area, **When** the administrator opens the settings, **Then** each setting shows its name in plain words, its current value, its unit (days, months, minutes, a percentage, a day and time, a channel, a list, or fixed text), what it does, and the FS default it started from.
2. **Given** the stale threshold of 60 days, **When** the administrator changes it to another whole number of days within its limits and saves, **Then** the next read of the setting returns the new value, and the change is logged with the old and new values.
3. **Given** the review periods (person and organisation 6 months, position 3 months), **When** the administrator changes one record type's period, **Then** only that record type's period changes (NFR-DAT-08).
4. **Given** a value of the wrong kind, such as text where a whole number is needed, zero, a negative number or a value past the setting's stated limit, **When** the administrator saves, **Then** it is refused beside the field with what to change, and the setting keeps its value.
5. **Given** the notification defaults, one for each event FS-NOT-01 to FS-NOT-07 with the FS §6.17 channel as its starting value, and the digest default of Monday 7:00 am Canberra time (FS-DQ-05 "local time", read with FS §9.6 "times in Canberra time"), **When** the administrator changes a default channel or the digest day and time, **Then** the next read returns the new default, and it applies to every user who has not made their own choice. A user's own choice, including a mute, is not changed.
6. **Given** the notification default for "Risk escalated" (FS-NOT-04), **When** the administrator tries to set it so that it can be muted or sent on no channel, **Then** it is refused, because users may mute any channel except risk escalation (FS §6.17).
7. **Given** the setting "Sensitivity levels", **When** the admin area shows it, **Then** it is shown read only with the sentence "Changed only with the access settings", because the levels decide owning teams and clearance (FS-ACC-04, F-006).
8. **Given** a feature later adds a setting with its name, kind, limits and default, **When** the admin area opens, **Then** the new setting is shown and can be changed with no change to the admin area. An example is F-025's priority weights (FS-PRI-02).

---

### User Story 4 - Only the hub administrator changes anything, and every change is recorded (Priority: P1)

Only a user with the SRIH Hub Administrator role can change a reference value or a setting. That role still sees no business record through the admin area. The admin area never shows or changes F-006's access settings, which keep F-006's own checks. Every change is logged with who, when, the old value and the new value.

**Why this priority**: FS §2.2 gives the Hub Administrator "Config" rights only and "no access to restricted records by default". F-006 FR-006 makes that role the only writer of reference values. NFR-SEC-L01 requires that admin actions are logged, and NFR-SEC-A03 requires separation of duties.

**Independent Test**: Through the started system, call every admin-area door as each seeded user of the access answer key and compare each outcome with the key. Through the admin area's setting door, attempt a change to each access setting. Read the change log as the seeded SRIH Compliance Reviewer after a scripted run, and try to read it as the seeded hub administrator.

**Acceptance Scenarios**:

1. **Given** a seeded user who holds any role other than SRIH Hub Administrator, **When** they call any door that changes a reference value or a setting, **Then** it is refused as "not allowed", nothing changes, and the refusal is logged (F-006).
2. **Given** a user without the Hub Administrator role, **When** the navigation is drawn, **Then** Admin is not shown. **Given** they open the admin area's address directly, **Then** the backend refuses every admin door as "not allowed", the shell shows what it shows for an address the user's roles do not allow (F-010), and no admin data reaches the browser.
3. **Given** the seeded hub administrator, **When** they use every part of the admin area, **Then** no reply holds a field of any business record (FS §2.2 "Config"). The usage report and success measures hold totals only (FR-020).
4. **Given** any access setting row (F-006 FR-012), **When** anyone, including the hub administrator, asks the admin area's setting door to show or change it, **Then** the door refuses, and the setting can still be changed only through F-006's own doors with F-006's checks (fail closed, no self-grant, impact).
5. **Given** any successful change, retirement or reinstatement, **When** it is saved, **Then** one log entry records the user, the time, the list or setting, the value, the old value and the new value. These are configuration-class values, not business-record field values (precedent F-006 FR-012). One `admin.action` security event (SIM v1.5 §5.2) is sent through F-006's sender (NFR-SEC-L01). A failure to send does not undo the log entry.
6. **Given** the log cannot be written (forced in the test), **When** the administrator saves a change, **Then** the change does not complete, nothing changes, and the administrator is told it was not saved (F-006 FR-017 "no entry, no action").
7. **Given** two administrators change the same value, **When** the second saves after the first, **Then** the second is refused with "Someone changed this first. Nothing was changed." and **Reload**, as F-013 sets (F-013 FR-026).
8. **Given** the same change is sent twice with the same idempotency key within 24 hours, **When** the second arrives, **Then** access is decided again first, and only an allowed repeat gets the first reply. The value is changed once (F-013 FR-024; constitution P7).
9. **Given** the change log after a scripted run, **When** the seeded SRIH Compliance Reviewer reads it, **Then** every entry of scenario 5 is there. **When** the seeded hub administrator, or any other seeded user, asks to read it, **Then** it is refused as "not allowed" (F-006 FR-017; Decided, spec feedback 1).

---

### User Story 5 - The hub administrator sees how the hub is being used (Priority: P2)

The hub administrator opens the usage report and sees, for a week they choose, how many pilot users were active, and how many captures, confirmations and accepted AI suggestions there were. The figures are totals for the whole hub.

**Why this priority**: FS-ADM-03 and the "Use" success measure (FS §11: "Every pilot user active each week").

**Independent Test**: For each week the pack covers, open the usage report as the seeded hub administrator and compare each figure with the answer key's usage entry for that week. Check that no reply names a person or a record.

**Acceptance Scenarios**:

1. **Given** the pack's usage data, **When** the administrator opens the usage report, **Then** it shows the current week first, Monday to Sunday in Canberra time. For that week it shows: active users as "N of M pilot users active", captures (capture items created), confirmations (capture items confirmed), and AI suggestions made, with the number Accepted, Edited and Rejected each shown on its own (FS §5.2 AI Suggestion action). The "accepted" figure is Accepted plus Edited, out of AI suggestions made, and is labelled "accepted (including edited)". Each figure matches the answer key.
2. **Given** the administrator chooses an earlier week, **When** the report is shown, **Then** the figures are those of that week, matching the answer key.
3. **Given** a week with at least one pilot user not active, **When** the report is shown, **Then** it shows "N of M" with N less than M, and does not name who was not active (Decided, spec feedback 1, Q2).
4. **Given** any figure, **When** it is shown, **Then** it is a total for the whole hub, with no split by scope, sensitivity, organisation, record or person. No reply to the browser holds a person's name, a record identifier or a record field.
5. **Given** a week with no data, **When** the report is shown, **Then** each figure is 0 and the report says "No activity recorded for this week."

---

### User Story 6 - The hub administrator sees the pilot success measures on one page (Priority: P2)

The hub administrator opens the success measures page and sees each of the six FS §11 measures, its target, its current value and whether it is met.

**Why this priority**: FS-ADM-04, BI-03 ("Success for the pilot is defined in the Functional Specification, section 11"), and the pilot review against the success measures (NFR go-live step 10).

**Independent Test**: Open the page as the seeded hub administrator with the pack loaded. Compare each measure's target, value and status with the answer key. Then change a target and enter a manual check, and compare again.

**Acceptance Scenarios**:

1. **Given** the page, **When** it opens, **Then** it lists the six measures of FS §11, in this order: Capture rate, Six-week question, Briefing time, Commitments, AI trust, Use. Each shows its target, its value, the period it covers, where it is measured (the FS id), and its status as a word and an icon: "Met", "Not met" or "Not measured yet".
2. **Given** the targets, **When** the page first opens on the pack, **Then** they are the FS §11 targets: capture rate at least 80% of pilot users' ACT Government meetings in the hub; six-week question answered with sources and checked as accurate; briefing pack ready in under five minutes; 100% of commitments have an owner and a due date; 100% of AI lines carry a source and permission tests show no leaks; every pilot user active each week.
3. **Given** the administrator changes a target (FS O9 "to tune in the workshop"), **When** they save, **Then** the page shows the new target, the status is worked out again against it, and the change is logged. A numeric target keeps its kind (a percentage, or minutes for briefing time). A target that is not a number ("answered with sources; checked as accurate") is fixed text that can be replaced only as a whole (FR-010).
4. **Given** the pack's commitments, **When** the page opens, **Then** "Commitments" shows the percentage, of every commitment in state Open, In progress or Done that is not archived (Cancelled is left out), that has both an owner and a due date, matching the answer key. The pack holds one migrated legacy commitment without a due date (FR-033), so the status is "Not met" (Decided, spec feedback 1).
5. **Given** the pack's usage data, **When** the page opens, **Then** "Use" shows "N of M pilot users active" for the last full week, and the status is "Met" only when N equals M and M is greater than 0. **Given** a week with M equal to 0, **Then** "Use" shows "No data for this period" with status "Not measured yet" (Decided, spec feedback 1).
6. **Given** capture rate (FS-CAP-10, F-018), briefing time (FS-BRF-01, F-030) and the AI-lines part of AI trust (F-028, F-030), **When** the feature that defines the measure is not merged, **Then** the measure shows "Not measured yet" and names that feature. **When** it is merged, **Then** the page shows the value from that feature's published definition, with no second definition (constitution P3) (Decided, spec feedback 1, Q5).
7. **Given** the six-week question and the permission-test part of AI trust, which a person checks, **When** the hub administrator enters a result (met or not met, the date of the check, who checked, and a note of at most the length the plan sets), **Then** the page shows the latest result with its date and who checked. Each entry is logged and none is overwritten. In the pack, "who checked" is an invented seeded user (Decided, spec feedback 1, Q5).
8. **Given** every figure on the page, **When** it is shown, **Then** it is a total for the whole hub, with no record, name or split by scope or sensitivity (FR-020).

---

### User Story 7 - The admin area sits in the shell and works for everyone who uses it (Priority: P2)

The Admin item in the Care group of the navigation opens the admin area in place of F-010's "not ready yet" page. The admin area has sections for the reference lists, the settings, the usage report and the success measures, plus a section for AI field modes that F-019 fills. It is built from F-013's building blocks and meets the same accessibility and speed rules.

**Why this priority**: FS §9.3 places Admin under Care. FS §9.4 S18 sets its content. F-010 left the item opening a "not ready yet" page until F-034.

**Independent Test**: Through the started system, sign in as the seeded hub administrator, open Admin from the navigation, visit each section, run the accessibility check and the keyboard walk-through, and time the page loads with the Local pack.

**Acceptance Scenarios**:

1. **Given** the seeded hub administrator, **When** they choose Admin under Care, **Then** the admin area opens, not the "not ready yet" page. It has sections for Reference lists, Settings, Usage and Success measures.
2. **Given** no feature has filled the AI field modes section (F-019), **When** the admin area is shown, **Then** that section is not shown. **Given** a feature registers it, **Then** it is shown among the sections.
3. **Given** each admin page, **When** the automated accessibility check runs, **Then** it finds 0 WCAG 2.1 A or AA violations. A keyboard-only user can add, rename, reorder, retire and reinstate a value and change a setting, with visible focus. States such as "Retired" and "Met" are given in words and an icon, never by colour alone.
4. **Given** the started system with the Local pack, **When** the automated page test opens admin pages repeatedly, **Then** 95% load within 3 seconds.
5. **Given** a save that fails because the hub is busy, slow or down, **When** the administrator is told, **Then** the words and behaviour are F-013's (F-013 FR-025), their input stays on screen, and nothing is reported saved unless it was.
6. **Given** the started system, **When** the door inventory check and the access probe run, **Then** every F-034 door answers as its contract declares and is run by the probe (constitution P10).

---

### User Story 8 - Testers get the expected admin results from the pack (Priority: P2)

Every admin test uses pack data and compares what is shown with the answer key. Both are made by the pack generator, never typed by hand.

**Why this priority**: The brief requires it. Stories 1 to 6 cannot be checked without known right answers (SYN-PRN-04).

**Independent Test**: Run the generator twice with the same configuration and seed, and compare the admin answer-key entries byte for byte. Check them against the records seed.

**Acceptance Scenarios**:

1. **Given** the pack is generated, **When** the answer key is read, **Then** it gives: each reference list with its values, order, side, parent and state; the pick list a seeded engager gets before and after each scripted admin change; the records and links that carry each retired value; the count of records that carry each interaction type and scale value (Story 1 scenario 10); each setting's starting value and the values to be refused; the usage figures for each week; each success measure's target, value and status; and the expected outcome of each admin door, and of the access-report page and its navigation item (Story 9), for each seeded user.
2. **Given** the pack, **When** it is checked, **Then** it holds what FR-033 lists. Where it did not, the generator was extended and the new items come from the generator.
3. **Given** the same configuration and seed, **When** the generator runs twice, **Then** the admin answer-key entries are byte-identical.
4. **Given** the started system, **When** its loaded data is inspected, **Then** no answer-key entry is in it.

---

### User Story 9 - The compliance reviewer opens the access report (Priority: P2)

The SRIH Compliance Reviewer chooses "Access report" under Care, picks a period within the retention period, and sees every elevation with the requester, approver, role, the scopes and sensitivity levels the role opened, reason, requested duration, actual start, approved end and actual end, and every refused, lapsed or over-maximum request with its outcome (F-008 FR-008). The page reads only through F-008's existing access-report door. It adds no new data and no new export path. No other role sees the item or the page.

**Why this priority**: F-008 decision D-Q4 (product owner, 2026-12-01) gives this page to F-034, and spec feedback 1 decided Q1 option A. FS §2.2 gives the Compliance Reviewer "Audit, access reports", and FS-ACC-10's acceptance needs an access report. Without the page, that role sees Home only (F-010).

**Independent Test**: Through the started system, sign in as the seeded SRIH Compliance Reviewer, open "Access report" from the navigation, choose each period the answer key lists, and compare the entries shown with F-008's answer-key entries for the access report. Then sign in as each other seeded user and check the item is not shown and the address is refused.

**Acceptance Scenarios**:

1. **Given** the seeded SRIH Compliance Reviewer, **When** the navigation is drawn, **Then** an "Access report" item is shown under Care. **Given** any other seeded user, the hub administrator included, **Then** the item is not shown (Decided, spec feedback 1, Q1).
2. **Given** the compliance reviewer opens "Access report" and chooses a period within the retention period (seven years by default, F-008 D-Q10), **When** the report is shown, **Then** it lists every entry F-008's access-report door returns for that period, with the fields of F-008 FR-008, oldest submission first, page by page as the door returns them. Each entry matches F-008's answer key.
3. **Given** a period that is not within the retention period, or whose start is after its end, **When** the compliance reviewer asks for it, **Then** the page shows F-008's refusal beside the period with what to change, and no entry.
4. **Given** any seeded user other than the SRIH Compliance Reviewer, **When** they open the page's address directly, **Then** F-008's door refuses as "not allowed", the refusal is logged (F-006), the shell shows what it shows for an address the user's roles do not allow (F-010), and no entry reaches the browser.
5. **Given** the page, **When** its requests are inspected, **Then** it calls only F-008's existing access-report door through the backend-for-frontend. F-034 adds no door, field, record or export of its own for the access report.
6. **Given** the page, **When** it is shown, **Then** it offers an export only if F-008 publishes an export door for the access report. Today F-008 publishes none, so no export control is shown (A-07).
7. **Given** a period with no entries, **When** the report is shown, **Then** it says "No access report entries for this period."
8. **Given** the page, **When** the automated accessibility check runs, **Then** it finds 0 WCAG 2.1 A or AA violations, and a keyboard-only user can choose a period and move through the pages. In simulated mode with the Local pack, 95% of loads of the page complete within 3 seconds.

---

### Edge Cases

- A value is retired while a user has a form open that offers it. The user's save of a new record or link with that value is refused, and the user is told the value is retired. Nothing else on the form is lost (F-013 FR-022).
- A value is renamed to the name of a retired value in the same list. This is refused as a duplicate. The administrator is told to reinstate the retired value instead.
- A setting row in the store has an unknown key, or a value of the wrong kind. The admin area shows it as "Cannot be read" with no value, and it can't be edited there. The fault is reported for support, and nothing is guessed. Access settings follow F-006's fail-closed rule (F-006 FR-028).
- A notification default names a channel that a user has muted. The new default applies to every user who has not made their own choice; a user's own choice, including a mute, stands (Decided, spec feedback 1).
- A pilot user is a leaver during a week (F-009). They count as a pilot user for the weeks they held a business role, and not after.
- A week spans a change to or from daylight saving time. The week is still Monday 00:00 to Sunday 24:00 Canberra time.
- A success measure's source feature is merged, but its data is empty in the period. The value is shown as "No data for this period" and the status as "Not measured yet", never as "Met".
- The hub administrator also holds a business role. The admin area still shows totals only. Their business role's rights apply only on the business screens, through F-006.
- The access settings are unreadable. F-006 refuses every business request. The admin area's reference lists and settings still open for the hub administrator, but only to read them. Repairing the access settings is done through F-006's own doors (F-006 FR-028).

## Requirements *(mandatory)*

### Functional Requirements

**Reference lists (FS-ADM-01, FS-ADM-02)**

- **FR-001**: The admin area MUST let the hub administrator keep these reference lists without a code release or vendor help, each with only the fields FS §5.2 gives it: roles (name, side Stakeholder or Client, description, active, order); stakeholder groups (name, description, parent group, live from release, active); topics and categories (name, parent, active); interaction types (name and the "internal only" mark of FS-DM-02); and the values of the status rating scale and the sentiment scale (the values, in the order FS §5.4 lists them). No field is added to F-005's Role, Stakeholder Group, Topic or Category tables, so these four lists need no schema change (spec feedback 1 item 8, narrowed by spec feedback 3 item 3). F-005 holds no table for interaction types (only the interaction's own type field) and holds each rating scale as one setting whose value is its list of names, so it has nowhere to keep an interaction type's name, active state and "internal only" mark, or a scale value's active state. These stay in F-034's scope (spec feedback 3 item 1). Where they are held is change request CR-03 on F-005, raised next to CR-01 and CR-02. CR-03 is a schema change, so it needs an ADR and a G3 change request (AGENTS.md); the tech lead and the product owner decide it at G3. The spec states the need; the plan proposes the design. Until CR-03 is decided, nothing is built for them. Existing data MUST keep reading: today's `srih_interactiontype` text on each interaction and the scale values in the `srih_setting` rows MUST migrate to the CR-03 storage without loss (spec feedback 3 item 2). The starting values are those of FS §5.4: the stakeholder roles Owner, Policy setter, Regulator and Customer / developer; the ACT Government stakeholder group, live at MVP; status rating Strong, Steady, Cooling, At risk; sentiment Positive, Neutral, Negative. The starting interaction types are those of FS-INT-01: meeting, email, call, briefing, workshop and informal talk. "Groups" means stakeholder groups (Decided, spec feedback 1, Q3). (Decided, spec feedback 3, Q6) Acceptance: Story 1 scenarios 1 to 10. (src: FS-ADM-01, FS-REG-08, FS-INT-01, FS-DM-02, FS-DM-06, FS §5.2 Role, Stakeholder Group, Topic, Category, FS §5.4 @ Functional Specification v1.5; NFR-MNT-01, NFR-CAP-03 @ Non-Functional Specification v1.5; BI-02 @ Business intent 1.0; F-005 data model (no interaction-type table; `srih_setting` rows for the scales), **Observed**; spec feedback 3 items 1 to 3 for CR-03 and the migration; AGENTS.md "schema changes ... need an ADR and a G3 change request")
- **FR-002**: The hub administrator MUST be able to add a value and rename it. Description and order are changed only where FS §5.2 lists them: description on roles and stakeholder groups; order on the Role table only, and the order of a rating scale's values as its list (FS §5.4). For a role, they set its side; for a stakeholder group, topic or category, its parent in the same list; for a stakeholder group, the release from which it is live; for an interaction type, its "internal only" mark. The status rating scale MUST NOT gain a value: only rename, reorder, retire and reinstate are allowed on it, because FS §9.2 gives exactly four status tokens (`color.status.good / steady / cooling / risk`). A change MUST be in the pick list from the next request, with no code release. For interaction types and rating-scale values, where the change is held follows CR-03 (FR-001; Decided, spec feedback 3). (Decided, spec feedback 1) Acceptance: Story 1 scenarios 2 to 6 and 9. (src: FS-ADM-01, FS-REG-08 acceptance "A new role added in settings is available on links immediately", FS-INT-01 acceptance "a new type can be added in settings", FS §5.2 Role, Stakeholder Group, Topic, Category, FS §5.4, FS §9.2 status tokens @ Functional Specification v1.5; spec feedback 1 items 8 to 10)
- **FR-003**: A rename MUST show on every record and link that carries the value. The old name MUST stay in the change log, which only the SRIH Compliance Reviewer reads (FR-017). The old and new names are configuration-class values, not business-record field values (precedent F-006 FR-012; Decided, spec feedback 1). Acceptance: Story 1 scenario 3; Story 4 scenario 9. (src: FS-ADM-02 "so history stays intact" @ Functional Specification v1.5; NFR-SEC-L01 @ Non-Functional Specification v1.5; F-006 FR-012, FR-017)
- **FR-004**: A value MUST have a name that is not empty, is within the limit the plan states, and is not the same as another value in the same list, ignoring case. A stakeholder group, topic or category MUST NOT become its own ancestor, and its parent MUST be in the same list (Decided, spec feedback 1). A change that breaks these rules MUST be refused beside the field with what to change, and nothing MUST change. Acceptance: Story 1 scenarios 6 and 7; edge case on renaming to a retired name. (src: **Proposal** P-03 for the three rules; NFR-UX-10 @ Non-Functional Specification v1.5; API-06 input limits @ API contract standard 2.4.0)
- **FR-005**: Reference values MUST be retired, not deleted. A retired value MUST NOT be in any pick list or be accepted on a new record or link. It MUST stay on, and be shown on, every record and link that already carries it, marked "Retired" in words. A record that carries it MUST still save when its other fields change. Acceptance: Story 2 scenarios 1 to 3 and 7. (src: FS-ADM-02 and its acceptance "A retired role still shows on old links but cannot be picked", BRU-09 @ Functional Specification v1.5; F-005 FR-026)
- **FR-006**: The hub administrator MUST be able to reinstate a retired value, which returns it to the pick list in its set order. No route MUST delete a reference value. Acceptance: Story 2 scenarios 4 and 5. (src: BRU-09 @ Functional Specification v1.5; F-006 FR-004 "no role deletes a record" **Proposal** for reinstate)
- **FR-007**: The hub administrator MUST NOT be able to retire the last active value of a list, or the last active role of a side. Doing so would leave a list with nothing to pick, or links with no role whose side matches the person's type. Acceptance: Story 2 scenario 6. (src: FS-DM-01 @ Functional Specification v1.5; **Proposal** for the refusal)
- **FR-008**: A pick-list door MUST return, to any user who holds a hub role, the active values of a named reference list in their set order. A role pick list MUST be filterable by side. The full list, retired values included, MUST be returned only to the hub administrator. Reference values are hub-wide and General (F-005 DEC-F005-01). Acceptance: Story 1 scenarios 2, 4 and 5; Story 2 scenarios 1 and 4. (src: F-005 DEC-F005-01; F-006 FR-006; FS-DM-01 @ Functional Specification v1.5)

**Settings (FS-ADM-01)**

- **FR-009**: The admin area MUST let the hub administrator change each setting the store holds, other than the access settings (FR-013). Each setting is shown with a plain-words name, its current value, its unit, what it does, and the default it started from. The pack MUST start from the FS §5.4 defaults: review period for a person and an organisation 6 months; review period for a position 3 months; stale relationship threshold of no confirmed interaction in 60 days; commitment reminder 7 days before, 1 day before, on the day, then weekly while overdue. Acceptance: Story 3 scenarios 1 to 3. (src: FS-ADM-01, FS §5.2 Setting, FS §5.4, FS-DQ-02, FS-DQ-03, FS-PRI-05 @ Functional Specification v1.5; NFR-DAT-08, NFR-MNT-01 @ Non-Functional Specification v1.5)
- **FR-010**: Each setting MUST state its kind (a whole number of days, a whole number of months, a whole number of minutes, a day and time, a channel, a percentage, a list, or fixed text) and its limits. A value of the wrong kind, zero, a negative number or a value outside the limits MUST be refused beside the field with what to change, and the setting MUST keep its value. A target that is not a number, such as "answered with sources; checked as accurate", is fixed text that can be replaced only as a whole; it is never parsed or partly edited, and an empty replacement or one past the length limit is refused. The upper limit of each setting is stated in the plan. Acceptance: Story 3 scenario 4; Story 6 scenario 3. (src: NFR-UX-10 @ Non-Functional Specification v1.5; API-06 @ API contract standard 2.4.0; FS §11 targets @ Functional Specification v1.5; spec feedback 1 item 7 for "minutes" and fixed text; **Proposal** P-03 for the other kinds)
- **FR-011**: The notification defaults MUST be settings: one default channel for each event FS-NOT-01 to FS-NOT-07, starting from the channel in the FS §6.17 table: FS-NOT-01 commitment due soon or overdue, Teams and email; FS-NOT-02 position submitted for approval, Teams; FS-NOT-03 position approved or returned, Teams; FS-NOT-04 risk escalated, Teams and email; FS-NOT-05 review overdue, weekly digest; FS-NOT-06 new capture items waiting, daily Teams summary; FS-NOT-07 relationship owner changed, Teams. It also holds the weekly digest default of Monday 7:00 am Canberra time (FS-DQ-05 "Monday 7:00 am local time", read with FS §9.6 "times in Canberra time"). A change MUST apply to every user who has not made their own choice, and MUST NOT change a user's own choice, including a mute. The default for "Risk escalated" (FS-NOT-04) MUST NOT be set to a value that can be muted or that sends on no channel. Acceptance: Story 3 scenarios 5 and 6. (src: FS-ADM-01 "notification defaults", FS §6.17 "Users may mute any channel except risk escalation", FS-DQ-05, FS §9.6 @ Functional Specification v1.5)
- **FR-012**: A setting that a later feature adds, with its name, kind, limits and default, MUST be shown and changeable in the admin area with no change to the admin area. Examples are F-025's priority weights (FS-PRI-02) and F-023's risk matrix (FS-RSK-01). Acceptance: Story 3 scenario 8. (src: FS-ADM-01 "thresholds", FS-PRI-02, FS-RSK-01 @ Functional Specification v1.5; NFR-CAP-03, NFR-ARC-10 @ Non-Functional Specification v1.5; constitution 1.4.0 P3)
- **FR-013**: The admin area MUST NOT show or change any access setting (F-006 FR-012), and MUST NOT change the "Sensitivity levels" setting, which it shows read only. Its setting door MUST refuse any request that names an access setting, whoever sends it. Access settings MUST still be changed only through F-006's doors, with F-006's checks (fail closed, no self-grant, impact). (Decided, spec feedback 1, Q3) Acceptance: Story 3 scenario 7; Story 4 scenario 4; SC-010. (src: FS-ACC-04, FS-ACC-11 @ Functional Specification v1.5; F-006 FR-012, FR-028, FR-031; NFR-SEC-A03 @ Non-Functional Specification v1.5)

**Who may change what, and the record of changes**

- **FR-014**: Only a user who holds the SRIH Hub Administrator role MUST be able to change, retire or reinstate a reference value, change a setting, change a measure target or enter a manual measure result. Every other caller MUST be refused as "not allowed", with nothing changed, and the refusal logged. Each request MUST be decided by F-006's access decision against the current settings. Acceptance: Story 4 scenario 1. (src: FS §2.2 "SRIH Hub Administrator: Config" @ Functional Specification v1.5; F-006 FR-006, D5; NFR-SEC-A03 @ Non-Functional Specification v1.5)
- **FR-015**: The Admin navigation item MUST be shown only to users whose roles allow the admin area (F-006 FR-007). Opening the admin area's address without that role MUST get a "not allowed" refusal from every admin door; the shell shows what it shows for an address the user's roles do not allow (F-010), and no admin data reaches the browser. Acceptance: Story 4 scenario 2. (src: FS-ACC-01 acceptance, FS §9.3 @ Functional Specification v1.5; F-010 FR-006)
- **FR-016**: No reply from any admin-area door MUST hold a field of a business record. The hub administrator keeps "no access to restricted records by default". Acceptance: Story 4 scenario 3; SC-003. (src: FS §2.2 @ Functional Specification v1.5; NFR-SEC-A03, NFR-RF-03 @ Non-Functional Specification v1.5; F-006 D5)
- **FR-017**: Every change, retirement, reinstatement, target change and manual measure result MUST be logged in F-006's log with the user, the time, the list or setting, the value, and the old and new values. Reference and setting values are configuration-class values, not business-record field values, so F-006 FR-017's bar on field values does not apply to them; F-006 FR-012 is the precedent for logging old and new configuration values. The change log MUST be readable by the SRIH Compliance Reviewer only, not by the hub administrator (F-006 FR-017). One `admin.action` security event (SIM v1.5 §5.2 event types) MUST be sent through F-006's security-event sender. F-006's sender sends only `record.read`, `record.export`, `access.denied` and `permission.change` today (F-006 FR-034), so it gains this one event type by change request CR-02 on F-006, to be accepted at G3; it adds audit and removes nothing. A failed send MUST NOT undo the log entry. If the log entry cannot be written, the change MUST NOT complete, and the administrator MUST be told it was not saved. (Decided, spec feedback 1) Acceptance: Story 4 scenarios 5, 6 and 9; SC-004. (src: NFR-SEC-L01 "admin actions", "permission changes" @ Non-Functional Specification v1.5; SIM §5.2 `admin.action` @ Integration Simulation Specification v1.5; F-006 FR-012, FR-017, FR-034; constitution P11)
- **FR-018**: Every admin-area write MUST follow F-013's write conventions. These are one idempotency key per action with a fresh access decision on a repeat (constitution P7), a refusal when someone else saved first, the user's input kept on screen when a save fails, and nothing reported saved unless it was. Acceptance: Story 4 scenarios 7 and 8; Story 7 scenario 5. (src: F-013 FR-022 to FR-026, FR-030, FR-031; NFR-INT-03 @ Non-Functional Specification v1.5; constitution 1.4.0 P3, P7)

**Usage report (FS-ADM-03)**

- **FR-019**: The usage report MUST show, for one week (Monday 00:00 to Sunday 24:00 Canberra time) that the hub administrator chooses, with the current week first: active users as "N of M pilot users active"; captures (capture items created); confirmations (capture items confirmed); and AI suggestions made, with the number Accepted, Edited and Rejected each shown on its own. The "accepted" figure MUST count Accepted plus Edited, out of AI suggestions made, and MUST say so on screen ("accepted (including edited)") (Decided, spec feedback 1). Acceptance: Story 5 scenarios 1, 2 and 5; SC-005. (src: FS-ADM-03 and its acceptance "Usage report available", FS §5.2 Capture Item status and AI Suggestion action, FS §9.6 "times in Canberra time" @ Functional Specification v1.5)
- **FR-020**: Every figure in the usage report and on the success measures page MUST be a total for the whole hub: a count or a percentage. It MUST have no split by scope, sensitivity, organisation, record or person. No reply to the browser MUST hold a person's name, a record identifier or a record field. Who was or was not active MUST NOT be shown. (Decided, spec feedback 1, Q2) A new record kind for these totals MUST be added to F-006's access decision by a change request on F-006 (F-006 D5 classes), not by a second rule. Acceptance: Story 5 scenarios 3 and 4; Story 6 scenario 8; SC-003. (src: FS-ADM-03, FS §2.2 @ Functional Specification v1.5; NFR-SEC-A03, NFR-PRV-02 @ Non-Functional Specification v1.5; DC-05 @ data classification standard 2.4.0; constitution 1.4.0 P3)
- **FR-021**: A **pilot user** MUST be a hub user who holds at least one business role in the week: SRIH Engager, Relationship Owner, S&E Lead, Approver, Data Steward or Executive (FS §2.2). An **active user** MUST be a pilot user who opened the hub at least once in the week. Acceptance: Story 5 scenario 1; edge case on leavers. (src: FS §11 "Use: Every pilot user active each week", FS §2.2 @ Functional Specification v1.5; **Assumption** A-03 for both definitions)
- **FR-022**: Working out whether each pilot user was active MUST use only the fact that they opened the hub, and the week. It MUST keep no more about a person than the weekly count needs, and MUST NOT be used for anything other than the usage figures. Acceptance: Story 5 scenario 4. (src: NFR-PRV-02 @ Non-Functional Specification v1.5; DC-06 @ data classification standard 2.4.0; constitution P8)

**Success measures page (FS-ADM-04, FS §11)**

- **FR-023**: The success measures page MUST list the six measures of FS §11 in this order: Capture rate, Six-week question, Briefing time, Commitments, AI trust, Use. Each MUST show its target, its value, the period it covers, where it is measured, and its status in words and an icon: "Met", "Not met" or "Not measured yet". Acceptance: Story 6 scenario 1; SC-006. (src: FS-ADM-04 and its acceptance "Page shows each measure against its target", FS §11 @ Functional Specification v1.5; BI-03 @ Business intent 1.0)
- **FR-024**: Each target MUST be a setting that starts from FS §11 and that the hub administrator can change: capture rate ≥ 80% of pilot users' ACT Government meetings in the hub; six-week question answered with sources and checked as accurate; briefing pack ready in under five minutes; commitments 100% with an owner and a due date; AI trust 100% of AI lines carrying a source, and permission tests showing no leaks; use, every pilot user active each week. A change MUST work out each status again against the new target. Acceptance: Story 6 scenarios 2 and 3. (src: FS §11 "Target (to tune in the workshop)", O9 @ Functional Specification v1.5)
- **FR-025**: "Commitments" MUST be the percentage, of every commitment in state Open, In progress or Done that is not archived (Cancelled is left out), that has both an owner (the responsible person, FS-DM-08) and a due date, counted across the whole hub. "Use" MUST be the last full week's "N of M pilot users active" (FR-019), and "Met" only when N equals M and M is greater than 0. When M is 0, "Use" MUST show "No data for this period" with status "Not measured yet", as FR-026 does. (Decided, spec feedback 1, Q5) Acceptance: Story 6 scenarios 4 and 5. (src: FS §11 "Commitments", "Use", FS-COM-01, FS-DM-08, FS §8.4 commitment lifecycle @ Functional Specification v1.5)
- **FR-026**: Capture rate (FS-CAP-10), briefing time (FS-BRF-01) and the AI-lines part of AI trust MUST take their value from the definition published by the feature that owns each one (F-018, F-030, and F-028 or F-030). F-034 MUST NOT add a second definition. Until that feature is merged, the measure MUST show "Not measured yet" and name the feature. A measure with no data in its period MUST show "No data for this period" and MUST NOT show "Met". Acceptance: Story 6 scenario 6; edge case on empty data. (src: FS §11 "Where measured" @ Functional Specification v1.5; constitution 1.4.0 P3; Decided, spec feedback 1, Q5)
- **FR-027**: For the six-week question (FS-ASK-01, "checked as accurate") and the permission-test part of AI trust (FS-ACC-06), the hub administrator MUST be able to enter a result: met or not met, the date of the check, who checked, and a note within the limit the plan sets. The page MUST show the latest result. Every result MUST be kept and logged, and none overwritten. In the pack and the answer key, "who checked" MUST be an invented seeded user; no name from the baseline reaches a fixture or the answer key. Acceptance: Story 6 scenario 7. (src: FS §11 "Six-week question", "AI trust", FS-ASK-01, FS-ACC-06 @ Functional Specification v1.5; SYN-SAF-01 @ Synthetic Data Specification v1.3; Decided, spec feedback 1, Q5)
- **FR-028**: Totals for the success measures MUST follow FR-020: whole-hub counts and percentages only. Acceptance: Story 6 scenario 8. (src: as FR-020)

**Admin area in the shell (S18)**

- **FR-029**: The Admin item in the Care group of the navigation MUST open the admin area, in place of F-010's "not ready yet" page. The admin area MUST have sections for Reference lists, Settings, Usage and Success measures. Acceptance: Story 7 scenario 1. (src: FS §9.3 "Care (Data quality, Admin)", FS §9.4 S18 "Settings tables, ... success measures page" @ Functional Specification v1.5; F-010 spec "Admin opens the 'not ready yet' page until F-034 is built")
- **FR-030**: The admin area MUST be built from F-013's building blocks and FS §9.5 components, with no second list, form or problem-message design (constitution P3). It MUST meet WCAG 2.1 AA, with every state given in words and an icon, and every action usable by keyboard. In simulated mode with the Local pack, 95% of admin page loads MUST complete within 3 seconds, measured by an automated test through the started system. Acceptance: Story 7 scenarios 3 to 5; SC-007, SC-008. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-PERF-02 @ Non-Functional Specification v1.5; F-013 FR-008 to FR-027, FR-035, FR-038, FR-039; FS §9.2 "Colour is never the only signal" @ Functional Specification v1.5)
- **FR-031**: The admin area MUST keep a section for AI field modes that F-019 fills (FS-AIG-01, FS-AIG-02). A section no feature fills MUST NOT be shown. F-034 MUST NOT set or store an AI field mode, and MUST NOT offer Auto (manifest decision 1). (Decided, spec feedback 1, Q4) Acceptance: Story 7 scenario 2. (src: FS §9.4 S18 "AI field modes", FS-AIG-01, FS-AIG-02 @ Functional Specification v1.5; NFR-MNT-01 @ Non-Functional Specification v1.5; manifest decision 1)
- **FR-032**: Every F-034 door MUST be served by the started system, reached by a test through the start path, listed in the door inventory, and run by the access probe. Acceptance: Story 7 scenario 6. (src: constitution 1.4.0 P10; NFR-RF-01, NFR-RF-04 @ Non-Functional Specification v1.5; DC-05 @ data classification standard 2.4.0; F-013 FR-001 to FR-005)

**Test data from the synthetic data pack**

- **FR-033**: The pack MUST hold the following, and the generator MUST be extended to add whatever is missing:
  - topics and categories with at least one parent and child;
  - the six FS-INT-01 interaction types, with at least one marked "internal only";
  - at least one retired value of each reference list kind, each carried by at least one existing record or link;
  - the FS §6.17 notification defaults and the FS-DQ-05 digest default;
  - the FS §11 targets;
  - at least two weeks of usage data in which at least one pilot user is not active in one week;
  - capture items in each status (New, Confirmed, Dismissed) and AI suggestions in each action (Accepted, Edited, Rejected);
  - commitments in each FS §8.4 state (Open, In progress, Done, Cancelled), at least one of them archived;
  - exactly one commitment without a due date, which is a migrated legacy row (FS-MIG-01, FS-MIG-03) and is marked in the pack as migrated, so it is not a commitment created under FS-COM-01's "all fields required" rule;
  - at least one manual measure result for the six-week question and for the permission tests, whose "who checked" is an invented seeded user;
  - for Story 9, the access-report entries F-008's pack already holds (elevations and refused, lapsed or over-maximum requests), reused and not copied; the generator adds any period the answer key needs that they do not cover.

  No name from the baseline reaches a fixture or the answer key (Decided, spec feedback 1). New items MUST come from the existing cast, the FS defaults and the storyline settings of SYN §6, by script with no agent-written prose. They MUST keep simulation-domain addresses only. Any new name MUST be screened as manifest decision 5 sets out. Dates MUST be held as offsets from T. Acceptance: Story 8 scenario 2. (src: SYN-PRN-04, SYN-PRN-07, SYN-SEED-01, SYN-SEED-02, SYN-TIM-01, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN §8 content types 24 and 25 @ Synthetic Data Specification v1.3; FS §8.4, FS-MIG-01, FS-MIG-03 @ Functional Specification v1.5; manifest decisions 4 and 5; features.yml F-034 brief; spec feedback 1 items 11 and 14)
- **FR-034**: The answer key MUST hold the entries of Story 8 scenario 1. Each entry MUST name the seed it is checked against and the tests that use it. Entries MUST be made by the generator, and the same configuration and seed MUST give the same entries. Every admin test MUST sign in as a seeded user and compare what is shown with the answer key. The answer key MUST NOT be loaded into the hub. Acceptance: Story 8 scenarios 1, 3 and 4; SC-009. (src: SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-PRN-07 @ Synthetic Data Specification v1.3; NFR-SEC-D07 @ Non-Functional Specification v1.5)

**Handed to F-034 by other features**

- **FR-035**: F-034 MUST add an "Access report" page that shows F-008's access report (F-008 FR-008) for a period the SRIH Compliance Reviewer chooses within the retention period (a setting, seven years by default, F-008 FR-008 and D-Q10), with every field F-008 FR-008 lists, page by page as F-008's door returns them. The page MUST read only through F-008's existing access-report door, through the backend-for-frontend. It MUST add no new data, no door of its own for the report and no new export path. It MUST offer an export only through an export F-008 publishes; F-008 publishes none today, so none is shown (A-07). A period F-008 refuses MUST be shown beside the period field with what to change. Every other caller MUST get F-008's "not allowed" refusal, with no entry reaching the browser. (Decided, spec feedback 1, Q1 option A) Acceptance: Story 9 scenarios 2 to 7; SC-011. (src: F-008 spec FR-008, D-Q4; F-010 spec D5; FS-ACC-10 acceptance, FS §2.2 Compliance Reviewer "Audit, access reports" @ Functional Specification v1.5; NFR-INT-06 @ Non-Functional Specification v1.5)
- **FR-036**: The navigation MUST show an "Access report" item under Care to the SRIH Compliance Reviewer only (F-006 FR-007), and to no other role, the hub administrator included. FS §9.3 has no such item; it is added by the product owner's decision F-008 D-Q4, carried out by spec feedback 1. The page MUST meet the rules of FR-030 (F-013 building blocks, WCAG 2.1 AA, states in words and an icon, keyboard use, 95% of loads within 3 seconds in simulated mode with the Local pack), and MUST be reached by a test through the started system and run by the access probe (FR-032). The ring-fencing assessment (D14) covers the page. (Decided, spec feedback 1, Q1 option A) Acceptance: Story 9 scenarios 1, 4 and 8; SC-011. (src: F-008 D-Q4; FS §9.3, FS §2.2 @ Functional Specification v1.5; NFR-UX-01, NFR-PERF-02 @ Non-Functional Specification v1.5; F-010 FR-006; constitution 1.4.0 P10)

### Key Entities *(include if feature involves data)*

- **Reference value**: one entry in a reference list. It has a name and a state (Active or Retired), and only the other fields FS §5.2 gives its list: a side, a description and an order (roles); a description, a parent and a release from which it is live (stakeholder groups); a parent (topics, categories); an "internal only" mark (interaction types, FS-DM-02). A rating scale value's order is its place in the scale. No field is added to F-005's Role, Stakeholder Group, Topic or Category tables, so these four lists need no schema change. Interaction types (name, active state, "internal only" mark) and the active state of each rating-scale value are held where CR-03 on F-005 decides; CR-03 is a schema change needing an ADR, decided at G3, and today's `srih_interactiontype` text and `srih_setting` scale values migrate to it without loss (Decided, spec feedback 3). It is hub-wide and General. It is never deleted.
- **Setting**: a key with a value, a kind (days, months, minutes, a day and time, a channel, a percentage, a list, or fixed text replaced only as a whole), limits, a plain-words name, a description and the default it started from. Access settings are F-006's and are excluded here.
- **Notification default**: a setting for each FS-NOT event (default channel) and for the digest (day and time).
- **Measure target**: a setting for each FS §11 measure.
- **Commitments measure**: the percentage, of every commitment in state Open, In progress or Done that is not archived (Cancelled is left out), that has both an owner and a due date (FR-025). The answer key uses the same words.
- **Manual measure result**: the measure, met or not met, the date of the check, who checked, a note, who entered it and when. Kept; never overwritten.
- **Admin change log entry**: the user, the time, the list or setting, the value, the old value and the new value. The values are configuration-class values, not business-record field values (precedent F-006 FR-012). Append-only (F-006's log), readable by the SRIH Compliance Reviewer only.
- **Weekly usage figures**: for one week, pilot users, active users, captures, confirmations, AI suggestions made, and AI suggestions Accepted, Edited and Rejected, with "accepted (including edited)" as Accepted plus Edited. Whole-hub totals only.
- **Access report view**: F-008's access report as F-008's door returns it, shown on the "Access report" page. F-034 holds no copy and adds no field.
- **Admin answer-key entry**: the expected lists, pick lists, retired-value carriers, settings, usage figures, measures and door outcomes for each seeded user, and the expected access-report page and navigation outcome for each seeded user. Test material only.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The admin test script (NFR-MNT-01) completes every kind of change: add, rename, reorder, set side or parent, retire, reinstate, and change each kind of setting. No code release is needed, and in 100% of scripted cases the next pick-list or setting read matches the answer key.
- **SC-002**: After the scripted run, 0 reference values have been deleted. 100% of records and links that carried a retired value still show it, and 0 new records or links have been accepted with a retired value.
- **SC-003**: 100% of admin-area change requests by seeded users without the Hub Administrator role are refused. 0 replies to the hub administrator hold a business record field, a person's name or a record identifier.
- **SC-004**: 100% of successful admin changes have exactly one log entry with the user, the time, the old value and the new value. With the log made unwritable, 0 changes complete.
- **SC-005**: For every week in the pack, every usage figure matches the answer key exactly.
- **SC-006**: For each of the six measures, the target, value and status match the answer key, before and after a scripted target change and a manual result.
- **SC-007**: The automated accessibility check finds 0 WCAG 2.1 A or AA violations on each admin page, and a keyboard-only walk-through completes the admin test script.
- **SC-008**: In simulated mode with the Local pack, 95% of admin page loads complete within 3 seconds.
- **SC-009**: Regenerating the pack from the same configuration and seed gives byte-identical admin answer-key entries.
- **SC-010**: 100% of requests that name an access setting through the admin area's setting door are refused, and the access settings are unchanged.
- **SC-011**: For every period the answer key lists, the access-report page shown to the seeded SRIH Compliance Reviewer matches F-008's answer-key entries exactly. 100% of other seeded users do not see the "Access report" item and are refused at its address, and 0 access-report entries reach their browser.

## Assumptions

- **A-01 — Reused merged parts** (**Source**): The following come from merged features:
  - sign-in and the "no hub role" page: F-004;
  - the shell, the Admin navigation item and the "not ready yet" page it replaces: F-010;
  - the record store connector, the reference-row rule and the retired-value rule: F-005;
  - the access decision, the configuration class, the log, the security-event sender and the access settings: F-006;
  - the building blocks, the write conventions, the start command and the door inventory: F-013;
  - the access probe: F-043;
  - the pack generator and the Local pack: F-003 and F-048.

  Each is reused, not redefined (constitution 1.4.0 P3). **Observed**: the pack holds 5 roles (4 stakeholder and 1 placeholder client role), 1 stakeholder group, the 7 FS §5.4 setting rows and the 7 access setting rows. It holds no topics, categories, retired values, notification defaults, measure targets or usage data (`data/synthetic/hub-records.ts`).
- **A-02 — Client roles**: FS §5.4 leaves client roles undecided (FS O2). The pack's placeholder client role stays until the client supplies the list, which the hub administrator then enters through this feature. **Source**: FS §5.4, O2; F-005 A-03.
- **A-03 — Pilot user and active user**: FS §11 does not define them. This spec reads a pilot user as a user holding a business role, and an active user as one who opened the hub at least once in the Monday-to-Sunday week (FR-021). **Assumption**; the product owner confirms at G2.
- **A-04 — Words on screen**: "Retired", "Met", "Not met", "Not measured yet", "No data for this period", "No activity recorded for this week.", "accepted (including edited)", "No access report entries for this period." and "Changed only with the access settings" are proposed words. They meet FS §9.6. **Assumption**.
- **A-05 — Sandbox runs**: A person runs anything in sandbox mode; this feature is built and tested in simulated mode only (NFR-INT-11). **Source**: AGENTS.md.
- **A-06 — Monthly service report**: NFR-OPS-07's monthly service report includes the success measures. Producing it is a UST service process, not a hub screen. **Assumption**.
- **A-07 — Access report export**: Spec feedback 1 says the page offers "F-008's export" and adds "no new export path". F-008 publishes no export of the access report: its contract has only the read door `GET /v1/security/access-report` (`specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml`, **Observed**), and F-008 FR-008 names no export. The most restrictive reading is applied: the page shows an export control only once F-008 publishes an export door, and F-034 builds none. **Assumption** (most restrictive option, spec feedback 1 "Anything else"). Reviewer note: if the product owner wants an export now, it is a change request on F-008 (a new export door, with F-006's export logging and the `record.export` event), not an F-034 path. Reviewer note (spec feedback 2, which repeats "with F-008's export"): F-008 still publishes no export, so this reading is kept. Building an export in F-034 would break the same item's "no new export path". The approver confirms A-07 at G2 or raises the change request on F-008.
- **A-08 — Where interaction types and rating-scale value states are held** (now **Decided, spec feedback 3**; the ID is kept so that earlier references still resolve): FS-ADM-01 names interaction types and rating scales, and FS-ADM-02 says reference values are retired, not deleted. F-005's data model has no table for interaction types (only the `srih_interactiontype` field on an interaction) and holds each rating scale as one setting row whose value is its list of names (`data/synthetic/hub-records.ts`, **Observed**). So there is nowhere to keep an interaction type's active state and "internal only" mark, or a scale value's active state, without a schema change. Spec feedback 3, from the coordinator agent under the product owner's delegation, decides: (1) scope stays as FS-ADM-01 names it, so interaction types (add, rename, retire, reinstate, "internal only" mark) and retiring a rating-scale value stay in F-034; (2) their storage is change request CR-03 on F-005, next to CR-01 and CR-02, decided at G3 with an ADR; the spec states the need and the CR, and the plan proposes the design; existing data must keep reading, so today's `srih_interactiontype` text and the `srih_setting` scale values migrate without loss; (3) feedback 1 item 8's "no field is added, so no schema change" covers roles, stakeholder groups, topics and categories only, and CR-03 is a schema change that needs an ADR (AGENTS.md). The approver confirms this delegated decision by approving G2. If a person refuses CR-03 at G3, that person decides where the interaction-type and scale parts of FR-001, FR-002 and FR-005 go. **Source**: spec feedback 3.

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason, or the feature that carries it |
|---|---|---|---|---|
| FS-ADM-01 | FS v1.5 | Covered | FR-001, FR-002, FR-009 to FR-012; Stories 1 and 3 (Story 1 scenario 10 for the migration); SC-001 | AI field modes on S18: F-019 (FR-031). Where interaction types and rating-scale value states are held: CR-03 on F-005, a schema change with an ADR, G3 (Decided, spec feedback 3) |
| FS-ADM-02 | FS v1.5 | Covered | FR-005 to FR-007; Story 2; SC-002 | Retiring interaction types and scale values is held where CR-03 decides (Decided, spec feedback 3) |
| FS-ADM-03 | FS v1.5 | Covered | FR-019 to FR-022; Story 5; SC-005 | — |
| FS-ADM-04 | FS v1.5 | Covered | FR-023 to FR-028; Story 6; SC-006 | — |
| FS §11 (six measures and targets) | FS v1.5 | Covered | FR-023 to FR-027; Story 6 scenarios 1 to 7 | Values of capture rate, briefing time and AI lines: F-018, F-030, F-028 (FR-026). Evidence pack for the pilot review: F-036 |
| FS O9 (success measure targets) | FS v1.5 | Covered | FR-024; Story 6 scenario 3 | Target values: the design workshop |
| FS §9.4 S18 | FS v1.5 | Covered in part | FR-029, FR-031; Story 7 | AI field modes section content: F-019 |
| FS §9.3 (Care > Admin) | FS v1.5 | Covered | FR-029; Story 7 scenario 1; FR-036 adds "Access report" under Care for the Compliance Reviewer (F-008 D-Q4) | Navigation itself: F-010 |
| FS §8.4 (commitment lifecycle) | FS v1.5 | Covered in part | FR-025, FR-033; Story 6 scenario 4 (states counted by the Commitments measure) | The lifecycle itself: F-021 |
| FS-MIG-01, FS-MIG-03 | FS v1.5 | Covered in part | FR-033 (the pack's commitment without a due date is a migrated legacy row) | Migration itself: its migration feature |
| FS §9.2 (colour never the only signal; four status tokens) | FS v1.5 | Covered | FR-002, FR-030; Story 1 scenario 9; Story 7 scenario 3 | — |
| FS §9.5, FS §9.6 | FS v1.5 | Covered | FR-011, FR-019, FR-030 (Canberra time; F-013 components); Story 3 scenario 5, Story 5 scenario 1, Story 7 scenario 3 | — |
| FS §2.2 (Hub Administrator, Compliance Reviewer) | FS v1.5 | Covered | FR-014 to FR-016, FR-035, FR-036; Story 4 scenarios 1 to 3; Story 9; SC-003, SC-011 | — |
| FS §5.2 Role, Stakeholder Group, Topic, Category, Setting | FS v1.5 | Covered | FR-001, FR-009; Story 1 scenario 1, Story 3 scenario 1; Key Entities | — |
| FS §5.2 AI Field Mode | FS v1.5 | Out of scope | FR-031 keeps the section | F-019 (FS §6.15) |
| FS §5.2 Capture Item, AI Suggestion (counts only) | FS v1.5 | Covered in part | FR-019; Story 5 scenario 1 | Records themselves: F-018, F-020 |
| FS §5.4 defaults | FS v1.5 | Covered | FR-001, FR-009; Story 1 scenario 9, Story 3 scenarios 2 and 3 | Sensitivity levels read only (FR-013) |
| FS O2 (client roles) | FS v1.5 | Covered in part | A-02; FR-001, FR-002 let the administrator enter them; Story 1 scenario 2 | The list itself: the client |
| NFR-INT-06 | NFR v1.5 | Covered | Integration touchpoints (no direct call added); FR-035 (access report read through the backend-for-frontend); Story 9 scenario 5 | — |
| FS-REG-08 | FS v1.5 | Covered in part | FR-001, FR-002, FR-008; Story 1 scenarios 2 and 8 | Link pickers that use the pick list: F-014, F-016 |
| FS-INT-01 ("a new type can be added in settings") | FS v1.5 | Covered in part | FR-001, FR-002; Story 1 scenario 5 | Recording interactions: F-016 |
| FS-DM-01 (side matches person type) | FS v1.5 | Covered in part | FR-007, FR-008; Story 2 scenario 6 | Link rule itself: F-005, F-016 |
| FS-DM-02 ("internal only" type) | FS v1.5 | Covered in part | FR-001, FR-002; Story 1 scenario 5 | Rule on confirmed interactions: F-016 |
| FS-DM-06 | FS v1.5 | Covered in part | FR-001; Story 1 scenario 8 | New artefact types: by plan change, not settings |
| FS-DM-08 | FS v1.5 | Covered | FR-025; Story 6 scenario 4 | — |
| FS-DQ-02, FS-DQ-03 (configurable periods, threshold) | FS v1.5 | Covered in part | FR-009; Story 3 scenarios 2 and 3 | Use of the values: F-031 |
| FS-DQ-05 (digest default) | FS v1.5 | Covered in part | FR-011; Story 3 scenario 5 | Sending the digest: F-031, F-032 |
| FS-NOT-01 to FS-NOT-07, FS §6.17 mute rule | FS v1.5 | Covered in part | FR-011; Story 3 scenarios 5 and 6 | Sending notifications: F-032 |
| FS-PRI-02, FS-PRI-05, FS-RSK-01 (configurable weights, thresholds, matrix) | FS v1.5 | Covered in part | FR-012; Story 3 scenario 8 | Their settings and use: F-025, F-023 |
| FS-CAP-10, FS-BRF-01, FS-ASK-01, FS-COM-01, FS-ACC-06 (measure sources) | FS v1.5 | Covered in part | FR-025 to FR-027; Story 6 scenarios 4 to 7 | Definitions: F-018, F-030, F-028, F-021, F-019 |
| FS-AIG-01, FS-AIG-02 | FS v1.5 | Out of scope | FR-031 keeps the section | F-019 |
| FS-ACC-01 | FS v1.5 | Covered in part | FR-015; Story 4 scenario 2 | Rule: F-006 |
| FS-ACC-04 | FS v1.5 | Covered in part | FR-013 (sensitivity levels read only); Story 3 scenario 7 | F-006 |
| FS-ACC-10 (access report) | FS v1.5 | Covered in part | FR-035, FR-036; Story 9; SC-011 (the page) | The report, its records and its door: F-008 (FR-008) |
| FS-ACC-08 | FS v1.5 | Out of scope | — | "Who saw what" logging and report: F-006 (F-008 coverage row). Not part of F-008's access report that FR-035 shows |
| FS-ACC-11 | FS v1.5 | Out of scope | FR-013 refuses access settings; Story 4 scenario 4 | F-006 doors, F-049. A screen for access settings: next replanning (Q3) |
| BRU-09 | FS v1.5 | Covered | FR-005, FR-006; Story 2 | — |
| NFR-MNT-01 | NFR v1.5 | Covered in part | FR-001, FR-009; Stories 1 and 3; SC-001 | "Taxonomies" and "classifications" are read as topics, categories and stakeholder groups (FS-REG-08); sensitivity levels stay read only (FR-013, F-006). AI field modes: F-019 |
| NFR-CAP-03 | NFR v1.5 | Covered | FR-001, FR-012; Story 1 scenario 8 | Release 2 groups switched on: Release 2, outside this build |
| NFR-DAT-08 | NFR v1.5 | Covered in part | FR-009; Story 3 scenario 3 (review periods per record type) | Recertification periods: no carrier, tied to NFR-SEC-A08 (P-02, next replanning) |
| NFR-ARC-10 | NFR v1.5 | Covered in part | FR-012 (client values as settings); Story 3 scenario 8 | Core and client-settings solutions: F-011 |
| NFR-SEC-A03, NFR-RF-03 | NFR v1.5 | Covered | FR-013, FR-014, FR-016, FR-020; Story 4; SC-003, SC-010 | — |
| NFR-SEC-L01 | NFR v1.5 | Covered | FR-003, FR-017; Story 4 scenarios 5, 6 and 9; SC-004 | Sending to the monitoring tool: F-008 |
| SIM §5.2 event type `admin.action` | SIM v1.5 | Covered | FR-017; Story 4 scenario 5 | F-006's sender gains the type by CR-02 (G3) |
| NFR-PRV-02 | NFR v1.5 | Covered | FR-020, FR-022; Story 5 scenarios 3 and 4 | Privacy assessment (D12) before G3 |
| NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-10 | NFR v1.5 | Covered | FR-004, FR-010, FR-030; Story 7 scenario 3; SC-007 | — |
| NFR-PERF-02 | NFR v1.5 | Covered | FR-030; Story 7 scenario 4; SC-008 | At 200 users: F-036 |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered in part | FR-032; Story 7 scenario 6 | Release test pack: F-036 |
| NFR-INT-03 | NFR v1.5 | Covered | FR-018; Story 4 scenario 8 | — |
| NFR-INT-11 | NFR v1.5 | Out of scope | A-05 (this feature is built and tested in simulated mode only) | Evidence from real services comes from the sandbox suite, run by a person: F-036 |
| NFR-SEC-D07 | NFR v1.5 | Covered | FR-033, FR-034; Story 8 scenarios 2 and 4; SC-009 | — |
| NFR-OPS-07 | NFR v1.5 | Out of scope | A-06 | UST service report |
| NFR-SEC-A08 (recertification) | NFR v1.5 | Out of scope | — | Not in the F-034 brief. F-004's open question proposed F-034; a person decides at the next replanning |
| BI-02, BI-03 | Business intent 1.0 | Covered | FR-001, FR-023; Story 1 scenario 2, Story 6 scenario 1 | — |
| BI-21 (integration console) | Business intent 1.0 | Out of scope | — | F-047, which depends on F-034 |
| SYN-PRN-04, SYN-PRN-07 | SYN v1.3 | Covered | FR-033, FR-034; Story 8 scenario 3; SC-009 | — |
| SYN-KEY-04, SYN-KEY-06 | SYN v1.3 | Covered | FR-034; Story 8 scenarios 1 and 4 | — |
| SYN-SEED-01, SYN-SEED-02, SYN-TIM-01 | SYN v1.3 | Covered | FR-033; Story 8 scenario 2 | — |
| SYN-SAF-01, SYN-SAF-06 | SYN v1.3 | Covered | FR-027, FR-033; Story 6 scenario 7, Story 8 scenario 2 | — |
| SYN-SAF-02 | SYN v1.3 | Covered in part | FR-033; Story 8 scenario 2 | Real office-holder screening: manifest decision 5, F-036 |
| SYN §8 content types 24, 25 | SYN v1.3 | Covered in part | FR-033 (usage data from users and audit events); Story 8 scenario 2 | The content types themselves: F-003, F-048 |
| SYS-006, CON-08 | integration-catalogue v2.7.0 | Covered | FR-001 to FR-012, FR-019; Stories 1, 3 and 5 | Through F-005's connector; no new connector |
| Manifest decision 1 | Baseline manifest | Applied | FR-031 (Auto not offered) | — |
| Manifest decisions 2, 6 | Baseline manifest | Applied | A-05 (simulated only) | — |
| Manifest decisions 4, 5 | Baseline manifest | Applied | FR-033 (by script; names screened) | WVR-002 not used |
| F-005 DEC-F005-01, FR-026 | F-005 merged spec | Covered | FR-005, FR-008, FR-014; Story 2 scenarios 1 and 2 | — |
| F-005 data model (no interaction-type table; scales held as setting rows) | F-005 merged | Applied | FR-001, FR-002; Story 1 scenario 10; A-08 | Change request on F-005: CR-03, a schema change with an ADR, at G3; existing `srih_interactiontype` text and `srih_setting` scale values migrate without loss (spec feedback 3) |
| F-006 FR-006, FR-007, FR-012, FR-017, FR-028, FR-031, FR-034, D5 | F-006 merged spec | Applied | FR-013, FR-014, FR-016, FR-017, FR-020, FR-036 | Change requests on F-006: CR-01 (totals record kind, FR-020) and CR-02 (`admin.action` event type, FR-017), both at G3 |
| F-008 D-Q4, FR-008 | F-008 merged spec | Applied | FR-035, FR-036; Story 9; SC-011 | Export of the access report: none published by F-008 (A-07) |
| F-010 D5, "not ready yet" Admin page | F-010 merged spec | Covered | FR-029, FR-036 | — |
| F-013 FR-001 to FR-005, FR-008 to FR-027, FR-030, FR-031, FR-035, FR-038, FR-039 | F-013 merged spec | Applied | FR-018, FR-030, FR-032 | — |
| F-013 FR-044 (palette capture actions "F-034 or later") | F-013 merged spec | Out of scope | — | Not in the F-034 brief; next replanning |
| Roadmap X3, X5, X8, X12 (proposals naming F-034) | `docs/roadmap.md` | Out of scope | — | Proposals not in the brief; P-01 |
| Constitution 1.4.0 P3, P7, P8, P10, P11 | Constitution 1.4.0 | Applied | FR-012, FR-017, FR-018, FR-020, FR-022, FR-026, FR-030, FR-032 | — |

Standards cited (not baseline): API-06 @ API contract standard 2.4.0; DC-05, DC-06 @ data classification standard 2.4.0.

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| SRIH Hub Administrator | Keeps reference lists and settings, changes measure targets, enters manual measure results, reads usage and success measures | Configuration only (F-006 D5), plus whole-hub totals (FR-020). No business record, no access setting through the admin area |
| Business roles (SRIH Engager, Relationship Owner, S&E Lead, Approver, Data Steward, Executive) | Read pick lists and settings that their own screens use; counted as pilot users | Any role reads hub-wide General reference rows (F-005 DEC-F005-01); no admin change |
| SRIH Compliance Reviewer | Opens the "Access report" page (Story 9) and reads the admin change log (FR-017) | Reports class (F-006 D5); the access report through F-008's door; F-006's log |
| SRIH Support Admin (UST) | None. Refused every admin change | Technical only; no standing access (FS-ACC-10) |
| Developer or tester (person) | Runs the admin test script and the generator | No hub role; simulated mode and synthetic data only |
| Seeded test users (invented) | Used by tests to compare outcomes with the answer key | One per role, including the seeded hub administrator |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Reference values (roles, stakeholder groups, topics, categories, interaction types, scale values) | general (hub-wide, General) | Roles, stakeholder groups, topics and categories: existing tables (F-005); no field added, so no schema change. Interaction types and the state of rating-scale values: held where CR-03 on F-005 decides; CR-03 is a schema change needing an ADR, decided at G3, and the existing `srih_interactiontype` text and `srih_setting` scale values migrate without loss (Decided, spec feedback 3). Topics, categories, types and retired values new in the pack | No |
| Settings (thresholds, review periods, notification defaults, measure targets) | general | Existing table; new rows | No |
| Admin change log entry | security (holds configuration-class values only) | Existing log (F-006) | Names the administrator (an invented user in the pack) |
| Access report entries (shown, not held) | security | Existing (F-008); F-034 holds no copy | Names requester and approver (invented users in the pack) |
| Weekly usage figures | general (whole-hub totals) | New | No; totals only (FR-020) |
| Per-user weekly activity used to work out the count | general-personal | New, internal to the count; never shown (FR-022) | Yes; privacy assessment D12 |
| Manual measure result | general-personal (who checked) | New | Names the checker (an invented user in the pack) |
| Admin answer-key entries | general-personal (invented people only) | New | Invented people only |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 (F-005; no new connector. F-005's schema changes only as CR-03 decides at G3) | Read and write, through the backend-for-frontend, as the signed-in hub administrator | Reference values and settings (read and write); whole-hub counts of capture items, AI suggestions, commitments and active users (read) | general; security for the log | Foundation and MVP; in this build simulated only, sandbox by a person, never live |

The "Access report" page (FR-035) reads F-008's existing access-report door through the backend-for-frontend; that door reads F-008's elevation records in the same store, and F-034 adds no connector or door for it. The web app calls only the backend-for-frontend; F-034 adds no direct call. If the plan finds that "opened the hub" (FR-021) must come from Microsoft 365 audit (SYS-010, CON-12) and not from the hub's own records, it names it there as a read of existing events through F-008's connector. **Assumption**. (src: SYS-006 @ integration-catalogue.yaml v2.7.0; NFR-INT-06)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-MNT-01, NFR-CAP-03, NFR-DAT-08, NFR-ARC-10 | Business administrators change lists and settings without vendor help or redesign |
| NFR-SEC-A03, NFR-RF-03 | Administrators get configuration only; no business record |
| NFR-SEC-L01 | Admin actions and permission changes are logged |
| NFR-PRV-02 | Usage figures keep no more about a person than the count needs |
| NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-10 | Accessible admin pages; plain error words |
| NFR-PERF-02 | Admin pages load within 3 seconds for 95% of requests |
| NFR-RF-01, NFR-RF-04 | New doors are run by the access probe |
| NFR-INT-03, NFR-INT-11, NFR-SEC-D07 | Save once; sandbox evidence by a person; synthetic test data |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Ring-fencing and residency assessment (D14) before G3. The surfaces are the admin area's lists and settings (hub-wide General rows), the pick-list door, the usage report and the success measures page. The last two are whole-hub totals drawn from records in every scope and level, so the assessment must show they reveal no record (FR-020). The "Access report" page (FR-035, FR-036) shows F-008's security-class report to the compliance reviewer only, through F-008's door; D14 covers it. Each door and page goes into the access probe (FR-032, DC-05) |
| Scores, ranks, profiles or records opinion about a person | Yes | Privacy and automated-decision assessment (D12) before G3. Working out "active" records whether each pilot user opened the hub in a week, which is monitoring of staff use, even though only totals are shown (FR-021, FR-022). No score or rank of a person is shown |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006 through F-005's CON-08 (no new connector; F-005's connector specification D11 stands). SYS-010/CON-12 only if the plan needs it (Integration touchpoints) |
| Needs live use of a system the catalogue marks `not_approved` | No | — |
| The web app would call a service directly, not through the backend-for-frontend | No | — |
| Sends anything to a person or system outside the organisation | No | Notification defaults change settings only; sending is F-032, to hub users only |
| Adds an AI behaviour, source or agent | No | No AI runs, and nothing in this feature is written, decided or suggested by AI. The usage report counts AI suggestions and AI trust reports a measure, but neither calls AI. AI field modes are F-019's (FR-031). Pack extensions are made by script from FS defaults, the cast and SYN §6 settings, with no agent-written prose; WVR-002 is not used |
| Adds a licence, service or usage charge | No | — |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing on the totals surfaces) and `REG-003` (privacy by design for usage tracking). The compliance owner decides whether and how they apply |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Source | Merged parts of F-003 to F-006, F-010, F-013, F-043 and F-048 are reused; P3 reuse is named in the plan's Constitution Check | Tech lead | G3 |
| A-02 | Source | The placeholder client role stays until the client supplies roles (FS O2) | Product owner | Client |
| A-03 | Assumption | Pilot user = business role holder; active = opened the hub in the week | Product owner | G2 |
| A-04 | Assumption | Words on screen | Product owner | G2 |
| A-05 | Source | Sandbox runs by a person | Tech lead | G5 |
| A-06 | Assumption | The monthly service report is a UST process | Product owner | G2 |
| A-07 | Assumption (most restrictive) | No export control on the access-report page until F-008 publishes an export door | Product owner, security lead | G2 |
| A-08 | Decided by the coordinator agent under the product owner's delegation, spec feedback 3 | Interaction types and rating-scale retirement stay in F-034. Where they are held is CR-03 on F-005, a schema change decided at G3 with an ADR; existing `srih_interactiontype` text and `srih_setting` scale values migrate without loss (Q6) | Product owner (decision); tech lead, product owner (CR-03) | Confirmed by approving G2; CR-03 at G3 |
| Q1 | Decided by the coordinator agent under the product owner's delegation, spec feedback 1 and 2 (option A) | Access-report page and Compliance Reviewer navigation item (FR-035, FR-036, Story 9). A person updates the F-034 brief in `features.yml` | Product owner | Confirmed by approving G2; brief update by a person |
| Q2 to Q5 | Decided by the coordinator agent under the product owner's delegation, spec feedback 1 and 2 (option A each) | See Clarifications and `clarifications-pending.md` | Product owner | Confirmed by approving G2 |
| Q6 | Decided by the coordinator agent under the product owner's delegation, spec feedback 3 (option A) | As A-08 | Product owner | Confirmed by approving G2 |
| P-01 | Proposal (not in the brief) | Roadmap X3 tamper-evident audit chain, X5 impact preview, X8 ring-fence canary board, X12 elevation receipt, and F-013's command palette capture actions all name F-034 as a possible carrier. None is built here | Product owner | Next replanning |
| P-02 | Proposal (not in the brief) | A screen for F-006's access settings (Q3 option B), NFR-SEC-A08 recertification and the recertification periods of NFR-DAT-08 have no carrier | Product owner, security lead | Next replanning |
| P-03 | Proposal | FR-004, FR-006, FR-007, FR-010 refusal rules (duplicate names, reinstate, last active value, setting kinds other than "minutes" and fixed text, which spec feedback 1 decided) are not stated by a source | Product owner | G2 |
| CR-01 | Change request to raise at plan | F-006 D5 gains a record kind for whole-hub totals that the hub administrator may read (FR-020) | Tech lead, security lead | G3 |
| CR-02 | Change request to raise at plan (decided, spec feedback 1) | F-006's security-event sender (F-006 FR-034) gains the SIM v1.5 §5.2 event type `admin.action` (FR-017). It adds audit and removes nothing | Tech lead, security lead | G3 |
| CR-03 | Change request to raise at plan, with an ADR (decided, spec feedback 3) | F-005 gains a place to hold interaction types (name, active state, "internal only" mark) and the active state of each rating-scale value (FR-001, FR-002, FR-005). CR-03 is a schema change, so it needs an ADR and the G3 change request (AGENTS.md). The plan proposes the design. Existing data keeps reading: today's `srih_interactiontype` text and the `srih_setting` scale values migrate without loss (Story 1 scenario 10) | Tech lead, product owner | G3 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Admin area, Reference list, Reference value, Setting, Pick list, Retire, Access settings, Pilot user, Active user, Access report (F-008's term) | Not in the glossary (its entries are placeholders); defined in this spec from FS v1.5 §5.2, §5.4, §6.19, §11 and F-006. The glossary owner decides whether to add them |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-034 brief, 2026-12-04 | Not a file |
| `features.yml` (F-034 entry) | Draft backlog | `1e6a6a679132` |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/approvals/project/G1.yaml` | 2026-12-04 | `59c5c07c40c1` |
| `governance/prompts/A1-system-baseline.md` | A1 2.7.0 | `0fd0fc2549fb` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 2.7.0 | `5c45237a61a4` |
| `governance/prompts/A6-output-and-evidence-conventions.md` | A6 2.7.0 | `864787499c68` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | Draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `docs/roadmap.md` (F-034 line, X3, X5, X8, X12) | 2026-12-04 | `1d160f01c143` |
| `specs/005-record-store-connector-and/spec.md` (observed only) | F-005 merged | `92a4e3930a25` |
| `specs/006-access-model/spec.md` (observed only) | F-006 merged | `96fd3dc3aafd` |
| `specs/008-audit-labels-security-monitoring/spec.md` (observed only) | F-008 merged | `99176c4147c3` |
| `specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml` (observed only) | F-008 merged | `4869ac9db63e` |
| `specs/010-web-app-shell/spec.md` (observed only) | F-010 merged | `f8d8e959c8ae` |
| `specs/034-administration/review/spec-feedback-1.md` (the decision) | Spec feedback 1, 2026-12-04 | `d088d87ae630` |
| `specs/034-administration/review/spec-feedback-2.md` (repeats feedback 1) | Spec feedback 2, 2026-12-05 | `412a757e10a8` |
| `specs/034-administration/review/spec-feedback-3.md` (the decision on Q6) | Spec feedback 3, 2026-12-05 | `c679881f40dc` |
| `specs/034-administration/reviews/spec-review.md` | Independent review, pass 3 | `f297aecc5d02` |
| `specs/005-record-store-connector-and/data-model.md` (observed only) | F-005 merged | `867e12f0f8bb` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `specs/013-record-screens-framework/spec.md` (observed only) | F-013 merged | `46d06b2158a4` |
| `data/synthetic/hub-records.ts` (observed only) | Pack at merge of F-013 | `ac1069fb85f7` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
