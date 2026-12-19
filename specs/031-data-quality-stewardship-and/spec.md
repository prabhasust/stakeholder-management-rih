# Feature Specification: Data Quality, Stewardship and Weekly Digest

**Feature Branch**: `sdd/F-031`

**Created**: 2026-12-08

**Status**: Draft (revised after spec gate feedback 1)

**Input**: User description: "Feature F-031 - Data quality, stewardship and weekly digest. Create the feature with --number 31 --short-name data-quality-stewardship-and. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.16. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Decision** (a decision recorded in writing, with owner and date), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-08. **(assumed - pending review)** marks a default applied under `prompts/clarify-headless.md` step 3 because no person was available; it is not a person's decision.

**Decision FB1**: a decision in `review/spec-feedback-1.md`, made on 8 Dec 2026 by the product owner, acting also as security lead and, under the single-approver waiver, compliance owner. "FB1-B1" to "FB1-B5" are its blocking items.

**Decision FB3**: coordinator rulings under DLG-001, the most restrictive reading, in `review/spec-feedback-3.md`. "FB3-1" to "FB3-8" are its numbered items. They clarify and narrow; they do not decide the data handling scope of the digest and notice, which is **not delegated** and stays with the owner (FB3-7).

**Short names used below**: FS v1.5 = Functional Specification v1.5; NFR v1.5 = Non-Functional Specification v1.5; SIM v1.5 = Integration Simulation Specification v1.5; SYN v1.3 = Synthetic Data Specification v1.3; BI 1.0 = Business intent 1.0. "F-014 FR-012" means requirement FR-012 of the approved and merged F-014 spec (`specs/014-stakeholder-register-and-organisation/spec.md`); likewise F-006, F-009, F-012 and F-017. "Roadmap" means `docs/roadmap.md` after replanning R-F-028 (**Observed**). "T" is the simulation's "today" (SYN-TIM-01).

**Terms**: an **external person** and an **internal person** are as F-014 defines them (an internal person is one of the client's own staff). A **stewarded record** is an external person, an organisation, an issue or a position. A **business role** is SRIH Engager, SRIH Relationship Owner, SRIH S&E Lead, SRIH Approver, SRIH Data Steward or SRIH Executive. A review is **due** from its review date, and **overdue** only from the day after it. A user's **digest time** is the latest 7:00 am Canberra time on their digest day that is not in the future.

## What this feature is, in one paragraph

The register (F-014) holds people and organisations, and the record store holds issues and positions, but nobody is yet accountable for keeping any of them current. F-031 makes someone accountable and makes the gaps visible. Every external person, organisation, issue and position gets a **named steward**. External people, organisations and positions get a **next review date** from configurable review periods. The hub **flags stale records**: no confirmed contact within 60 days, or a person marked Moved or Left. The client's own staff carry only the Moved or Left mark, set from the directory. A steward **recertifies** a record in one action. All of this comes together on the **Data quality** page (screen S17), with the four data quality measures. When a hub user leaves, the records they looked after are listed so that someone takes them over. Each week every user with a business role also gets a short **notice** that their **weekly digest** is ready. The notice holds no record data. When they open it, the digest is built in the hub as that signed-in user: what changed on their stakeholders, what is overdue and what is next. The S&E lead's digest also lists new interactions across their scope, by role. The digest replaces the S&E lead's weekly manual chase. The synthetic pack is extended so that every one of these behaviours has a known expected result.

## Clarifications

### Session 2026-12-08 (specify, then spec gate feedback 1)

Each question, its options and the answer are in `clarifications-pending.md`. Q1 to Q7 are decided (**Decision FB1**). Q8 was raised while applying feedback 1 and is decided by spec gate feedback 2, 8 Dec 2026 (**Decision FB2**, `review/spec-feedback-2.md`): FB2-B6 is the digest's dates; the group-to-role mapping and Story 6 scenario 5 are the two "worth fixing" items.

- Q1: How does the digest reach the user "by email or Teams", and what may the message hold? → **Decided** (FB1-B1, FB1-B2): the scheduled job reads **no business record**. It only asks F-032 to send each recipient a **notice** that their weekly digest is ready, with a link and no record data or counts. The notice is `general`. When the user opens the link, the digest is built **as that signed-in user**, with their own access, and stays in the hub. Sending by mail (CON-02) and Teams (CON-04) is F-032's. This keeps the integration catalogue's one service use of the record store (the directory sync) unchanged.
- Q2: FS-DQ-01 says records without a steward "are listed for the hub administrator", but F-006 FR-006 says the hub administrator "MUST receive no business record by any route by default". → **Decided, interim** (FB1-B3): the hub administrator sees **nothing** of the "No steward" list, not even a count, until the G02 report is decided. Data stewards and the S&E lead see the list for the records each may open. The G02 draft is `review/G02-FS-DQ-01-vs-F006-FR-006.md`.
- Q3: Who may be a named steward, who assigns one, and who recertifies? → **Decided** (FB1 "Defaults"): a steward holds SRIH Data Steward and may open the record. SRIH Data Steward or SRIH S&E Lead with an update right that covers the record by scope assigns. SRIH Data Steward with update right recertifies, the named steward included. With FB1-B4: **internal people** have no steward, no review date and no contact-age stale rule, and are not counted in completeness or currency. They carry only the Moved or Left mark.
- Q4: What planted data does the Local pack hold? → **Decided** (FB1 "Defaults"): the SYN figures of FR-025, now including 14 unverified records (SYN §9.4) and 6 stakeholders with no primary owner (SYN §9.5).
- Q5: Digest details the FS does not set → **Decided** (FB1 "Defaults"): "their stakeholders" are the people and organisations where the user is primary owner, secondary owner or steward. 7 days back and 7 days ahead. Canberra time with daylight saving. Default day Monday, default channel a Teams notice; each user may pick email or Teams and a weekday. An empty digest says "Nothing new this week". No notice and no digest for a user whose only roles are hub administrator, compliance reviewer or support administrator.
- Q6: Review dates and completeness → **Decided** (FB1 "Defaults"): review dates on external people, organisations and positions only. A changed period applies the next time a date is set. Completeness lists are settings, seeded as FR-014.
- Q7: What does the digest hold? → **Decided** (FB1-B5): a **change** is an edit to a field, an owner or steward change, a recertification or a status change on a person or organisation record, taken from dates held on the records themselves (FB2-B6), not from the change history; changes to linked records are out. A **new interaction** is one confirmed in the window, dated by its own confirmed-on date, not by when it occurred. **Commitments due and overdue are left out** until F-021 defines which statuses are open.
- Q8: The change history is class `security`; F-014 DEC-F014-13 shows it to the compliance reviewer only. What may the digest read to know what changed? → **Decided** (FB2-B6, option 1): **the digest does not read the change history.** It reads three dates from the records themselves, each at the record's own class: when an interaction was **confirmed**, when the record was last **changed**, and when it was last **recertified**. A date field that already exists is used (`modifiedOn` is on every table, **Observed**: `packages/canonical-model/schemas/common.schema.json`). For any date with no field today (**Observed**: `interaction.schema.json` has no confirmed-on date; no schema holds a last-recertified date) the plan lists the new field, each with an ADR and a G3 change request (OI-09). No business-user route to the history is added, so F-014 DEC-F014-13, T-21 and P-04 stand and OI-F014-08 stays as it is. An item shows the record, the date and the kind (confirmed, changed or recertified), never an earlier or new value or a field name. This replaces the "from the hub's change history" wording of feedback 1 B5.

- Q9: What clears Moved on an internal person, now that no user may (FB3-4)? → **(assumed - pending review)**: Moved stays until the directory pick-up next sets another status (a further mover change sets Moved again; a leaver change sets Left; a rejoin from Left sets Active). No timer, no new F-009 rule, no user action. Options are in `clarifications-pending.md`.
- **Not delegated (FB3-7)**: the data handling scope of the digest and the notice (FR-016 to FR-018, Q1, Q8) stays with the owner. The decisions of feedback 1 and 2 are recorded as made; the owner approves that scope at G2. Nothing in feedback 3 widens or confirms it.

### Reviewer notes

- **Reviewer note 1 (FB1-B1, who gets a notice)**: the job needs each user's roles and also their chosen day and channel. This spec lets it use directory accounts and hub-group membership, the group-to-role mapping, and the digest choices and defaults. None is a business record. The mapping is the one the hub uses at sign-in (F-006 FR-012, the setting `identity.hubGroupRoles`), so a hub administrator's change applies from the next digest; the job MUST NOT use the environment profile's copy. How the job reads that setting, which is held as a setting row and not read from the record store with a user present, is decided at plan (OI-04). The choices and defaults must reach the job **without** any read of the record store with no user present; where they are held is a plan decision (OI-04).
- **Reviewer note 2 (FB1-B4, "Moved")**: FB1 says "an F-009 mover change (a group or scope change)". This spec uses F-009's defined mover: membership changes from one scope's group to another's. An acting role, a clearance change or an added second scope does **not** mark a person Moved. Say so if any group change was meant.
- **Reviewer note 3 (FB1-B4, clearing Moved)**: F-014 FR-023 and SC-007 refuse every user change to an internal person. **Rejected by spec gate feedback 3 (FB3-4):** there is no steward exception. No user changes an internal person, and **Moved is cleared only by F-009's directory pick-up**. F-014's rule stands unchanged. The Moved or Left mark is written by the directory sync only, never by a user (OI-07).
- **Reviewer note 4 (feedback "Worth fixing", Story 8 scenario 4)**: after FB1-B1 no restricted line goes into mail or Teams. The scenario now gives the fixed wording of the notice and of each digest section.

## User Scenarios & Testing

### User Story 1 - Every record has a named steward, and gaps are found (Priority: P1)

A data steward is named for each set of records and keeps them right. For that to work, every stewarded record needs a steward the hub can name. When a record has none, or its steward can no longer see it or has left, the people who can fix it need to see that.

**Source**: FS-DQ-01, FS §2.1 (Data steward: "Named per record set"; "Review, merge, fix, recertify"), FS §2.2 (SRIH Data Steward), FS §5.2 (steward on Organisation and Person; Relationship Assignment type "Steward") @ FS v1.5; BR-27, BR-31 (FS §12) @ FS v1.5.

**Why this priority**: Review dates, recertification and the digest's "overdue" section all depend on a named steward. **Source**: FS-DQ-02 ("listed for the steward"), FS-NOT-05 @ FS v1.5.

**Independent Test**: In simulated mode, sign in as the two seeded data stewards (Ming Raghavan, Network; Rui Saeed, Retail-facing), the two S&E leads (Kai Yadav, Yumi Rowntree), an engager and the hub administrator. Open the Data quality page and the record pages, assign and change stewards, and compare what is shown and refused with the answer key.

**Acceptance Scenarios**:

1. **Given** a stewarded record with a named steward, **When** a user who may open it views it, **Then** the record shows the steward's name. **Source**: FS-DQ-01, FS §5.2 @ FS v1.5.
2. **Given** a user holding SRIH Data Steward or SRIH S&E Lead whose update right covers the record by scope, **When** they assign or change its steward to a hub user who holds SRIH Data Steward and may open the record, **Then** the record shows the new steward, and the change history records who changed it, when, and the earlier and new steward (read by the compliance reviewer, F-014 DEC-F014-13). **Source**: FS-DQ-01, FS §2.2 @ FS v1.5; NFR-DAT-01 @ NFR v1.5; Q3 (decided).
3. **Given** a user who does not hold SRIH Data Steward or SRIH S&E Lead, or whose update right does not cover the record, **When** they try to assign or change its steward, **Then** the hub refuses in plain words and nothing changes. **Source**: FS §2.2 @ FS v1.5; F-006 FR-004; Q3 (decided).
4. **Given** a proposed steward who does not hold SRIH Data Steward, or who may not open the record, **When** a permitted user tries to name them, **Then** the hub refuses, says the person cannot be steward of this record, and reveals nothing about the record to that person. **Source**: FS-ACC-03, FS-ACC-04 @ FS v1.5; Q3 (decided).
5. **Given** the pack at T, **When** each seeded user opens the "No steward" list, **Then** it lists only records they may open, with record type, name and reason: **Ming Raghavan 10** (8 with no steward named, 2 whose steward is not eligible), **Rui Saeed 5** (4 and 1), **Kai Yadav 15** and **Yumi Rowntree 15** (12 and 3). Archived records and internal people are left out. **Source**: FS-DQ-01, FS §9.4 S17 @ FS v1.5; SYN §9.5 ("Records with no steward: 12") @ SYN v1.3; Q4 (decided); **Assumption** A-13 (the figures count records in the Network or Retail-facing scope alone).
6. **Given** the hub administrator, **When** they try to open the "No steward" list or the Data quality page by any route, **Then** they are refused with a plain message and receive no record, name or count. **Source**: F-006 FR-006; F-014 FR-002; Q2 (decided, interim).
7. **Given** a record whose named steward has left, or no longer holds SRIH Data Steward, or may not open the record, **When** the "No steward" list is read, **Then** the record is in it, with one reason in words, the first that applies of "steward has left", "steward no longer has the role" and "steward can no longer see this record". **Assumption** A-03.

### User Story 2 - Review dates, overdue reviews and one-action recertify (Priority: P1)

Records go out of date quietly. Each record that needs regular checking carries a next review date, worked out from a review period the client sets. A steward sees which reviews are due, checks each record, and recertifies it in one action. That resets the date and records who checked it and when.

**Source**: FS-DQ-02, FS-DQ-04, FS-POS-07, FS §5.4 ("Review period: person and organisation, 6 months"; "Review period: position, 3 months"), FS §9.4 S17 ("reviews due ... RECERTIFY") @ FS v1.5; NFR-DAT-08, NFR-DAT-01 @ NFR v1.5.

**Why this priority**: This is the heart of "basic data quality at MVP". **Source**: FS §6.16 ("named stewards, review dates and stale-record flags") @ FS v1.5.

**Independent Test**: In simulated mode with the pack re-based to T, sign in as each seeded data steward and S&E lead, open "Reviews due", recertify a record, and compare the list and the new date with the answer key. Change a review period as the hub administrator and create a record.

**Acceptance Scenarios**:

1. **Given** an external person or organisation created on day D with no review date, **When** it is saved, **Then** its next review date is D plus the person and organisation review period (default 6 months). For a position the default is 3 months. **Source**: FS-DQ-02, FS §5.4 @ FS v1.5; NFR-DAT-08 @ NFR v1.5.
2. **Given** the pack at T, **When** each seeded user opens "Reviews due", **Then**: **Ming Raghavan** sees 14 items on "my records" (9 people and organisations overdue, 4 positions overdue, 1 "due today"); **Rui Saeed** sees 1 (an overdue position); **Kai Yadav** and **Yumi Rowntree** each see 15 (14 overdue, 1 "due today"). Each item shows its review date. **Source**: FS-DQ-02 ("Overdue reviews are listed for the steward"), FS-POS-07 @ FS v1.5; SYN §9.4 ("Reviews overdue: 9 records for the steward"), §9.5 ("Positions past review date: 5") @ SYN v1.3; Q4 (decided).
3. **Given** a due or overdue record, **When** a user holding SRIH Data Steward who may update it selects **Recertify** on the Data quality page, **Then** in that one action the next review date becomes today plus the period for its type, the record leaves "Reviews due", and the change history records who recertified it and when. **Source**: FS-DQ-04 ("Recertify logs who and when") @ FS v1.5; NFR-DAT-01 @ NFR v1.5; Q3 (decided).
4. **Given** any other user, **When** they try to recertify, **Then** the hub refuses in plain words and nothing changes. **Source**: FS §2.1 ("Data steward ... recertify") @ FS v1.5; Q3 (decided).
5. **Given** a position, **When** its owner or steward opens it or the Data quality page, **Then** a position whose review date is before today shows "review overdue", and one whose date is today shows "review due today", never "overdue". **Source**: FS-POS-07 ("overdue reviews are flagged to the owner and steward"; "Flag appears on the data quality view") @ FS v1.5; FB1.
6. **Given** the hub administrator changes the person and organisation review period through the settings, **When** a record's review date is next set (by creation or by recertify), **Then** the new period is used. Existing dates are unchanged, and no release is needed. **Source**: NFR-DAT-08, NFR-MNT-01 @ NFR v1.5; FS-ADM-01 @ FS v1.5; Q6 (decided).
7. **Given** an issue, **When** it is viewed, **Then** it shows its steward and no review date. **Source**: FS §5.2 (Issue key fields) @ FS v1.5; Q6 (decided).
8. **Given** a record page for a record the user may recertify, **When** they select **Recertify** there, **Then** the result is the same as from the Data quality page, whether or not the review is due. **Source**: FS-DQ-04 @ FS v1.5.
9. **Given** an archived record, **When** anyone tries to recertify it by any route, **Then** the hub refuses in plain words and nothing changes. **Source**: BRU-10 @ FS v1.5; F-014 FR-022.
10. **Given** two permitted users who recertify the same record at the same moment, **When** both actions finish, **Then** one recertification is recorded, and the other user is told the record was just recertified. **Assumption** A-11.

### User Story 3 - Stale records are flagged, including people who moved or left (Priority: P1)

A relationship nobody has touched in two months, or a contact who has moved on, is a risk the hub should point out. Stale records carry a flag that says why, both on the record and in the steward's view. When the directory shows that one of the client's own staff has moved or left, their internal person record says so too.

**Source**: FS-DQ-03, FS §5.2 (Person status Active, Moved, Left), FS §5.4 ("Stale relationship threshold: No confirmed interaction in 60 days"), FS-DM-09 @ FS v1.5; SYN §7.3 ("Leave ... Marked Left; stale flags; handover") @ SYN v1.3; F-009 Q3 (decided A) and P-01; F-014 FR-023; roadmap F-031 entry ("Moved/Left of internal people"); FB1-B4.

**Why this priority**: Stale flags are one of the three MVP data quality functions. **Source**: FS §6.16 @ FS v1.5.

**Independent Test**: In simulated mode at T, open each stale case in the pack as several seeded users. Compare each flag and its reason on the record page and in the "Stale" list with the answer key. Then play the pack's internal leaver, mover and rejoiner directory changes and open their internal person records.

**Acceptance Scenarios**:

1. **Given** an external person or organisation with no confirmed interaction in the last 60 days that the viewer may open (including one with none at all), **When** the viewer opens it or the "Stale" list, **Then** it shows a stale flag with the reason "no confirmed contact in 60 days". **Source**: FS-DQ-03, FS §5.4 @ FS v1.5.
2. **Given** a person whose status is Moved or Left, **When** they are viewed, **Then** they show a stale flag with the reason "moved" or "left", whatever their contact history. **Source**: FS-DQ-03 @ FS v1.5.
3. **Given** the pack's boundary cases (last confirmed contact exactly 60 days before T, and 61 days before T), **When** they are viewed at T, **Then** the 60-day case is not stale and the 61-day case is stale. **Assumption** A-04.
4. **Given** a person whose only interaction in the last 60 days is a draft, **When** they are viewed, **Then** they are stale, because only confirmed interactions count. **Source**: FS-DQ-03 ("no confirmed interaction") @ FS v1.5.
5. **Given** a person whose only recent confirmed interaction is one the viewer may not open, **When** that viewer looks at the person, **Then** the flag is worked out from what the viewer may open, so the viewer learns nothing about the hidden interaction. A viewer who may open it sees no flag. **Source**: FS-ACC-03, FS-ACC-04 ("cannot find a restricted record by any route") @ FS v1.5; **Assumption** A-05.
6. **Given** an organisation, **When** its stale state is worked out, **Then** it uses the same "last contact" rule that F-014 shows on the organisation's card, over confirmed interactions the viewer may open. **Assumption** A-06.
7. **Given** an F-009 **leaver** change (removed from every hub group, or account disabled), **When** the directory is next picked up, **Then** that user's internal person shows status Left and a stale flag "left". Their links, history and records stay (F-009 FR-009). **Source**: FS-DQ-03, FS-DM-09 @ FS v1.5; NFR-DAT-09 @ NFR v1.5; FB1-B4.
8. **Given** an F-009 **mover** change (from one scope's group to another's), **When** the directory is next picked up, **Then** the internal person shows status Moved and a stale flag "moved". An acting role, a clearance change or an added second scope does not mark them. **Source**: FB1-B4; F-009 Terms ("mover"). See Reviewer note 2.
9. **Given** an internal person marked Left, **When** the user rejoins (an enabled account with a hub group again) and the directory is picked up, **Then** the status is Active again with no person acting. **Decision** FB1-B4.
10. **Given** an internal person marked Moved or Left, **When** any user, a data steward included, tries to recertify them, change their status or change them in any other way, by any route, **Then** the hub refuses in plain words and nothing changes. Moved is cleared only by the directory pick-up (Q9, assumed - pending review); Left only by a rejoin (scenario 9). **Decision** FB1-B4, FB3-4. See Reviewer note 3.
11. **Given** an internal person with no steward, no review date and no interaction in 60 days, **When** the lists, flags and measures are shown, **Then** they appear on none of "Reviews due", "No steward" or "Unverified", carry no stale flag, and are counted in none of the four measures. **Decision** FB1-B4.
12. **Given** the stale threshold changed through the settings, **When** records are next viewed, **Then** the new threshold is used, with no release. **Source**: FS-ADM-01 @ FS v1.5; NFR-MNT-01 @ NFR v1.5.

### User Story 4 - The Data quality page brings the steward's work together (Priority: P1)

A steward needs one place to start: what is due for review, what is stale, what is unverified, what has no steward, and what a leaver left behind. Each item comes with the action that fixes it. The page also shows the four data quality measures, so the steward and the S&E lead can see whether things are getting better.

**Source**: FS §9.4 S17 ("Steward work list: reviews due, stale, unverified, no steward; RECERTIFY"), FS-DQ-01 to FS-DQ-04, FS-REG-10 @ FS v1.5; NFR-DAT-07 ("completeness, currency, steward coverage, unverified count"; measure "Data quality dashboard"), NFR-DAT-09 @ NFR v1.5; F-010 navigation ("Care > Data quality" for SRIH Data Steward and SRIH S&E Lead, **Observed** in `specs/010-web-app-shell/spec.md`).

**Why this priority**: Without the page, the flags and dates have nowhere to be acted on. **Source**: FS §9.4 S17 @ FS v1.5.

**Independent Test**: In simulated mode, sign in as each seeded user type. Open the Data quality page and each of its lists and measures, and compare them with the answer key. Act from each list.

**Acceptance Scenarios**:

1. **Given** a user holding SRIH Data Steward or SRIH S&E Lead, **When** they open **Data quality** from the navigation, **Then** the page shows five lists: Reviews due, Stale, Unverified, No steward and Leaver handover. Each shows a count, and each item shows its record type, name, steward, review date and the reason in words (an internal person shows no steward or review date). Only records the user may open are listed and counted, and archived records are left out. **Source**: FS §9.4 S17, FS-ACC-03 @ FS v1.5; F-010 navigation; F-014 FR-002.
2. **Given** the page opened by a data steward, **When** it first loads, **Then** Reviews due, Stale and Unverified show the records they are named steward of, and a filter switches to "all I may open in my scope". No steward and Leaver handover always show all they may open. The S&E lead sees "all I may open in my scope" first. Internal people marked Moved or Left show on "Stale" in the "all" view. **Source**: FS-DQ-02 ("listed for the steward") @ FS v1.5; **Assumption** A-07.
3. **Given** an item on any list, **When** the user selects it, **Then** its record page opens. Where the user may act, the list offers the action that clears the item: **Recertify** (Reviews due), **Assign steward** (No steward), **Confirm** (Unverified, the F-014 action), and **Assign steward** or **Change owner** (Leaver handover, using F-014's owner change). After the action the list shows the new state. **Source**: FS §9.4 S17, FS-DQ-04, FS-REG-10 @ FS v1.5; F-014 FR-012, FR-025.
4. **Given** the four measures, **When** the page is shown, **Then** it shows completeness, currency, steward coverage and unverified count as FR-012 defines them, over the records the user may open, each as a count and a percentage in words and figures, never colour alone, matching the answer key. A record is complete only when the FR-014 fields for its type are all filled, and when the hub administrator changes a completeness list, the measure uses the new list with no release. **Source**: NFR-DAT-07, NFR-UX-04 @ NFR v1.5; Q6 (decided).
5. **Given** a user holding neither SRIH Data Steward nor SRIH S&E Lead (engager, relationship owner, approver, executive, hub administrator, compliance reviewer, support administrator), **When** they try to open the Data quality page by any route, **Then** they are refused with a plain message and nothing is shown. **Source**: FS §2.2 @ FS v1.5; F-006 FR-004, FR-006; F-010 navigation; Q2 (decided, interim).
6. **Given** the page at each of the three widths of FS §9.7, **When** it is shown, **Then** it composes the shared design-system components (list or card family, status pill, sensitivity badge, trust strip) like the other record lists. On a phone each list collapses to cards. **Source**: FS §9.1, §9.7 @ FS v1.5; NFR-UX-06, NFR-UX-07 @ NFR v1.5; F-050 shared primitives.
7. **Given** any list, flag, measure or digest from this feature, **When** it is produced, **Then** no AI label appears, nothing is sent to the assistant, and no record has changed except by a person's action, the directory pick-up or the review-date rule. **Source**: BRU-02, FS-AIG-05 @ FS v1.5; BI-18 @ BI 1.0; manifest decision 1.
8. **Given** the ring-fencing test pack (F-006) and the Retail-side probe (F-043), **When** they run at the end of this feature, **Then** they cover the Data quality page, the record flags, the profile page's digest choices, the digest page and the notice. Every probe attempt on a Network record through these surfaces by a Retail-side probe user gets nothing. **Source**: NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-35 @ SIM v1.5.
9. **Given** the review, stale or completeness settings cannot be read, **When** the page or a record's flags are opened, **Then** they say the information is unavailable and what to do next, no guessed value is used, and support is told. **Source**: NFR-UX-10 @ NFR v1.5; **Assumption** A-10.

### User Story 5 - When a hub user leaves, nothing they looked after is lost (Priority: P2)

Knowledge must not leave with a person. When a hub user leaves, the records they were steward or owner of stay, and they are listed for a data steward or the S&E lead to hand over.

**Source**: NFR-DAT-09 ("when a user leaves, their records stay and are reassigned"; measure "Leaver test") @ NFR v1.5; F-009 FR-009, Q3 (decided A), P-01; F-014 Edge case ("flagging and reassignment are F-031"); SYN §7.3 ("handover") @ SYN v1.3.

**Why this priority**: The records already stay (F-009). This story adds part of the reassignment half, which affects few records in the pilot. **Source**: F-009 FR-009.

**Independent Test**: In simulated mode, play the pack's leaver change for Rui Saeed. Open "Leaver handover" as Ming Raghavan and as Kai Yadav, reassign each record, and compare with the answer key.

**Acceptance Scenarios**:

1. **Given** a leaver who was steward, primary owner or secondary owner of records, **When** their leaving is picked up, **Then** each such record that the viewer may open appears on "Leaver handover" with the leaver's name and the part they held. Their stewarded records also appear on "No steward" as "steward has left". **Source**: NFR-DAT-09 @ NFR v1.5; **Proposal** P-01.
2. **Given** an item on "Leaver handover", **When** a permitted user names a new steward (Story 1) or changes the owner (F-014 FR-012), so that the leaver no longer holds the part, **Then** the item leaves the list, and the change history records who made the change and when. **Source**: NFR-DAT-09, NFR-DAT-01 @ NFR v1.5; F-014 FR-012.
3. **Given** the leaver's draft records, **When** the list is built, **Then** none appears, because drafts are private to their owner. **Source**: BRU-03 @ FS v1.5.
4. **Given** the leaver's records, **When** the handover list is read, **Then** no record has been changed, hidden or deleted by the leaving itself. **Source**: F-009 FR-009; NFR-DAT-09 @ NFR v1.5.

### User Story 6 - Each user gets a weekly notice, and their digest when they open it (Priority: P1)

Engagers and owners are busy. Once a week, at the start of the week, each person is told their digest is ready. Opening it shows one short summary of what changed on the stakeholders they look after, what is overdue and what is coming up. It holds only what they are allowed to see at that moment.

**Source**: FS-DQ-05 ("Sent Monday 7:00 am local time by default; users choose channel"), FS-NOT-05 ("Review overdue | Steward | Weekly digest"), FS-ACC-08, D18, D19 @ FS v1.5; NFR-SEC-A11, NFR-SEC-L01 @ NFR v1.5; IT-20 ("Each user gets their own stakeholders only"), SIM §8 step 1 ("Monday morning ... weekly digest") @ SIM v1.5; SYN §12.1 step 1 ("Changes in the last 7 days across the lead's stakeholders") @ SYN v1.3; FB1-B1, FB1-B5.

**Why this priority**: The digest is an MVP function and the first step of the showcase. **Source**: FS §1 MVP scope ("weekly digest") @ FS v1.5; SIM §8 step 1 @ SIM v1.5.

**Independent Test**: In simulated mode, set the clock to the seeded users' digest time and run the job by a scenario `tick`. Check the notice requests and the records mock's request log. Then, for each seeded user, open their digest and compare every section and item with the answer key.

**Acceptance Scenarios**:

1. **Given** the default settings, **When** the time reaches Monday 7:00 am Canberra time, **Then** within 5 minutes a notice request exists for each hub user with a business role, for their channel. A user who chose another day gets theirs at 7:00 am on that day. **Source**: FS-DQ-05 @ FS v1.5; NFR-PERF-08 ("within 5 minutes of the event") @ NFR v1.5; SYN-TIM-02 @ SYN v1.3; Q5 (decided).
2. **Given** a run of the job, **When** the record store's request log is read, **Then** it shows no request from the job. The recipients come only from directory accounts and hub-group membership, the group-to-role mapping, and the digest choices and defaults. **Source**: D19 @ FS v1.5; NFR-SEC-A11 @ NFR v1.5; **Decision** FB1-B1.
3. **Given** a user who opens the link in their notice, **When** they have signed in, **Then** the digest is built then, as that user, with three sections. **What changed**: changes (Q7) in the 7 days before their digest time to the people and organisations where they are primary owner, secondary owner or steward, and new interactions linked to them. **What is overdue**: overdue reviews on records they steward, and positions past review date that they own or steward. **What is next**: reviews due on the digest date or in the 7 days after it, on records they steward. Every item links to its record, and none is listed twice in one section. **Source**: FS-DQ-05, FS-NOT-05, FS-POS-07 @ FS v1.5; Q5, Q7 (decided).
4. **Given** each seeded user, **When** their digest is compared with the answer key, **Then** it holds exactly the items the answer key lists for that user, and nothing from a record they may not open, in any form, not even a count. **Source**: IT-20 @ SIM v1.5; FS-ACC-03, FS-ACC-04 @ FS v1.5; NFR-RF-01 @ NFR v1.5.
5. **Given** the pack's change cases, **When** a digest is opened, **Then** a record last changed in the window appears with the record, the date and the kind **changed**; a record recertified in the window appears with the kind **recertified**; an interaction confirmed in the window appears with the kind **confirmed**. No item says a generic "updated", and none shows an earlier or new value or a field name. A change only to a linked record (a commitment, issue, risk, position or document) does not appear. **Decision** FB1-B5, FB2-B6; Q8.
5a. **Given** a record recertified in the window and then edited again in the window, **When** a digest is opened, **Then** the record appears once, as **recertified**, dated by its last-recertified date, and not as **changed** (FR-017 display rule). A record edited in the window and not recertified in it appears once, as **changed**, dated by `modifiedOn`. **Decision** FB3-1.
6. **Given** an interaction that occurred before the window but was confirmed inside it, and one that occurred inside the window but was confirmed before it, **When** the digest is opened, **Then** the first appears as new and the second does not, because the interaction's own confirmed-on date decides. **Decision** FB1-B5, FB2-B6.
7. **Given** a user with open or overdue commitments, **When** their digest is opened, **Then** no commitment appears in any section. **Decision** FB1-B5 (hand-off to F-021).
8. **Given** a record with hidden fields (notes, sentiment, stakeholder views, relationship comment), **When** it appears in any digest, **Then** no hidden-field value appears, and the item carries its sensitivity badge in words. **Source**: FS-ACC-05, FS-SOC-05 @ FS v1.5; NFR-PRV-04 @ NFR v1.5.
9. **Given** a digest that reads a restricted record or a record in a ring-fenced scope, **When** the compliance reviewer reads the access log, **Then** it holds the read against that user, as for any other screen. **Source**: FS-ACC-08 @ FS v1.5; NFR-SEC-L01 @ NFR v1.5; F-006 FR-016.
10. **Given** a user with nothing in any section, **When** they open their digest, **Then** it says "Nothing new this week". **Source**: FS-DQ-05 ("shall go to each user") @ FS v1.5; Q5 (decided).
11. **Given** a user whose only roles are hub administrator, compliance reviewer or support administrator, **When** the job runs and when they try to open a digest, **Then** no notice is requested for them and the digest page refuses them in plain words. **Source**: F-006 FR-006; FS-ACC-10 @ FS v1.5; Q5 (decided).
12. **Given** the job is run again for the same week (a re-run or a retry), **When** it finishes, **Then** each user still has exactly one notice request for that week. **Source**: NFR-INT-03 @ NFR v1.5; **Assumption** A-08.
13. **Given** the notice cannot be requested for one user, **When** the run continues, **Then** the other users' notices are still requested, the failure is reported to support with no record content, and that user's notice is retried. **Source**: NFR-INT-03 ("retry on failure, never lose an item, and report failures") @ NFR v1.5.
14. **Given** the scheduled time passed while scheduled work was not running, **When** it runs again, **Then** each missed user gets one notice for the latest week, and no more. **Source**: NFR-INT-03 @ NFR v1.5; F-012 D-Q4; **Assumption** A-08.
15. **Given** simulated mode, **When** the scenario engine sends a `tick`, **Then** the job runs at once with the same result as a scheduled run, and the run history shows it was started by hand. **Source**: SIM §7.2 (`tick`: "digest, reminders, stale check"), SIM-RT-04 @ SIM v1.5; F-012.

### User Story 7 - The S&E lead's digest also lists new interactions by role (Priority: P1)

The Strategy and Engagement lead today chases engagers every week to find out who met whom. Their digest should answer that: every new interaction across the stakeholders in their scope, grouped by the role each stakeholder played.

**Source**: FS-DQ-06 ("also list new interactions across all stakeholders in scope, by role"; "Replaces the weekly manual chase"), D2, FS-DM-01, FS-DM-05 @ FS v1.5.

**Why this priority**: It is the S&E lead's own pain point and MVP. **Source**: FS-DQ-06 (Trace "Alison pain point") @ FS v1.5.

**Independent Test**: With the clock at the digest time, open each seeded S&E lead's digest. Compare the "New interactions by role" section with the answer key, including an interaction with two roles and one that lead may not open.

**Acceptance Scenarios**:

1. **Given** a seeded S&E lead, **When** they open their digest, **Then** it has a fourth section, **New interactions by role**. It lists every interaction confirmed in the 7 days before the digest time (dated as Q7) that is linked to a stakeholder in the lead's scope and that they may open, grouped under the role held on each link. **Source**: FS-DQ-06, D2 @ FS v1.5.
2. **Given** an interaction where people hold different roles, or one person holds two roles (FS-DM-03), **When** it is listed, **Then** it appears under each of those roles. **Source**: FS-DM-03, FS-DM-05 @ FS v1.5.
3. **Given** an interaction in a scope the lead may not open, or above their clearance, **When** the section is built, **Then** it does not appear in any form. **Source**: FS-ACC-03, FS-ACC-04 @ FS v1.5.
4. **Given** a user who does not hold SRIH S&E Lead, **When** they open their digest, **Then** it has no such section. **Source**: FS-DQ-06 @ FS v1.5.
5. **Given** a role that has been retired, **When** it is held on a link in the window, **Then** the interaction is listed under that role's name as it was on the link. **Source**: FS-ADM-02, BRU-09 @ FS v1.5.

### User Story 8 - Users choose how they are told, and nothing leaves the organisation (Priority: P2)

People work in different places. Some live in Teams, some in email. Each user chooses the channel and day for their weekly notice. Whatever they choose, the notice goes only to their own work account and carries no record data.

**Source**: FS-DQ-05 ("users choose channel"), FS §9.4 S20 ("notification channels, digest day"), FS-AIG-05, BRU-12 @ FS v1.5; NFR-INT-08, NFR-INT-13 @ NFR v1.5; BI-19 @ BI 1.0; SIM §3.2 (CON-02, CON-04 "Reminders and the digest are sent on a schedule, to hub users only"), IT-127 @ SIM v1.5; F-017 Decision Q4 and OI-05; FB1-B2.

**Why this priority**: The defaults already work for everyone. Choice is a refinement, and sending is F-032's. **Source**: F-017 Decision Q4.

**Independent Test**: In simulated mode, sign in as a seeded user. Open the profile page, change the channel and day, and run the job. Check the notice request: its channel, recipient and full text.

**Acceptance Scenarios**:

1. **Given** a signed-in user with a business role on their profile page (S20), **When** they choose email or Teams and a weekday and save, **Then** their next notice is requested on that day for that channel. The choice is theirs alone, and no other user can change it. **Source**: FS-DQ-05, FS §9.4 S20 @ FS v1.5; Q5 (decided).
2. **Given** a user who has never chosen, **When** the job runs, **Then** it uses the defaults: Teams, Monday. The hub administrator can change the defaults through the settings, with no release. **Source**: FS-DQ-05, FS-ADM-01 @ FS v1.5; NFR-MNT-01 @ NFR v1.5; Q5 (decided).
3. **Given** any notice request, **When** it is read, **Then** its only recipient is the user's own work account in the organisation's directory. No outside address is ever a recipient, and nothing is written or sent by AI. **Source**: FS-AIG-05, BRU-12 @ FS v1.5; NFR-INT-13 @ NFR v1.5; BI-19 @ BI 1.0; IT-127 @ SIM v1.5.
4. **Given** any notice, mail or Teams, **When** its text is read, **Then** it is exactly "Your weekly digest is ready. Open it in the hub." followed by one link to the digest page, the same link for every user, with no name, record data or count. **Given** the digest page, **Then** its section headings are "What changed", "What is overdue", "What is next" and (S&E lead) "New interactions by role"; an empty section says "Nothing changed on your stakeholders.", "Nothing is overdue.", "Nothing is due in the next 7 days." or "No new interactions."; and a digest with every section empty shows only "Nothing new this week". **Source**: NFR-INT-08, NFR-UX-09 @ NFR v1.5; **Decision** FB1-B1, FB1-B2. See Reviewer note 4.
5. **Given** this feature, **When** its scope is read, **Then** the sending of mail (CON-02) and Teams messages (CON-04) is not in it. It is F-032's, with its send permission and ADR (F-017 OI-05). Until then the notice request is what a test observes. **Source**: F-017 Decision Q4; Q1 (decided).
6. **Given** a user opens **Your weekly digest** from their profile page, **When** it is shown, **Then** it is the same digest as the notice link opens, with its digest date, built with their access at that moment: an item they can no longer open is not shown. **Source**: FS-ACC-09 @ FS v1.5; Q1 (decided).

### User Story 9 - Every behaviour has test data from the synthetic pack (Priority: P2)

A test author and a reviewer need a fixed, known expected result for every behaviour in this feature, taken from the synthetic data pack and its answer key. Where the pack has no data for a requirement, the pack generator is extended. Test data is never written by hand.

**Source**: Brief; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01, SYN-CHK-08, SYN-CHK-19, §9.4, §9.5, §7.3, §12.1 step 1, §12.2 ("FS-DQ (data quality): Planted defects; leavers; overdue reviews") @ SYN v1.3; SIM-DAT-05, SIM-DAT-08 @ SIM v1.5; manifest decisions 4 and 5.

**Why this priority**: Every story above depends on it, and the pack lacks the data today. **Observed** (pack 2.10.0): no record in the records seed names a steward; the generator gives people, organisations and positions a fixed review date of 2027-06-01 or 2027-03-01, so none is overdue at T; only one external person is Moved (GOV-010) and one Left (GOV-016); the register plan marks 1 person and 1 organisation unverified; there is no digest choice.

**Independent Test**: Rebuild the pack, count each new kind of item against FR-025, and look up each new item's answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended pack, **When** it is counted with the fault fixtures excluded, **Then** it holds every minimum and exact count in FR-025, and a test fails if any is short or an exact count differs. **Source**: SYN-CHK-08, SYN-CHK-19 @ SYN v1.3; Q4 (decided).
2. **Given** any new item, **When** its answer-key entry is read, **Then** it names the backends it is seeded into. For each test that uses it, it gives the expected result for each seeded user type: the lists and measures on the Data quality page, the flags on the record, each digest section and the notice request. **Source**: SYN-KEY-06 @ SYN v1.3.
3. **Given** the pack re-based to a new T, **When** the tests run, **Then** overdue, due, stale and digest-window results are the same, because every date is derived from T. **Source**: SYN-TIM-01, SYN-SEED-03 @ SYN v1.3; **Assumption** A-14.
4. **Given** the generator extended by this feature, **When** the seeds are inspected, **Then** the new pack version is a minor increase of the pack version on the base branch when the plan starts (**Observed**: 2.10.0 on 2026-12-08). Every seed in `data/synthetic/seeds/` has been re-derived by script in the same change and records the new version, and every existing mock's start-up test passes. **Source**: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5.
5. **Given** a new name or text, **When** it is checked, **Then** it names only invented people and organisations, passes the pack's name screening, and was written at build time under waiver WVR-002, with no AI running in the hub or a mock. **Source**: SYN-GEN-04 @ SYN v1.3; manifest decisions 4 and 5; AGENTS.md "Never".

### User Story 10 - The new screens work for everyone (Priority: P3)

Every user, including people who use a keyboard only or a screen reader, must be able to use the Data quality page, the record flags, the profile digest choices and the digest page, on desktop, tablet and phone.

**Source**: NFR-UX-01, NFR-UX-03 to NFR-UX-06, NFR-UX-09, NFR-UX-10 @ NFR v1.5; FS §9.7 @ FS v1.5; `REG-008` (candidate).

**Why this priority**: The rules apply to every screen and are proved by the shared checks. This story makes sure the new screens are included. **Source**: NFR-UX-01 @ NFR v1.5.

**Independent Test**: Walk through Stories 4 and 8 with the keyboard only and with an automated accessibility check, at each of the three widths.

**Acceptance Scenarios**:

1. **Given** a keyboard only, **When** the user moves through the Data quality lists, recertifies, assigns a steward, and changes digest choices, **Then** every step works with a visible focus indicator. **Source**: NFR-UX-05 @ NFR v1.5.
2. **Given** a flag (stale, review due today, review overdue, no steward, unverified), **When** it is shown, **Then** it has words as well as any colour or icon, and a screen reader reads the reason. **Source**: NFR-UX-01, NFR-UX-04 @ NFR v1.5.
3. **Given** the automated accessibility check on the new screens, **When** it runs in the simulated browser suite, **Then** it reports no WCAG 2.1 AA violation. The independent audit of all MVP screens is F-036's. **Source**: NFR-UX-01 @ NFR v1.5.
4. **Given** the new fixed text (labels, reasons, messages, digest headings), **When** it is reviewed, **Then** it is plain English at about a Year 8 reading level, and every error says what happened and what to do next. **Source**: NFR-UX-09, NFR-UX-10 @ NFR v1.5.

### Edge Cases

- **A record is archived**: it leaves every data quality list and every digest. Its steward and review date are kept. **Source**: FS-REG-01, BRU-10 @ FS v1.5; F-014 FR-022.
- **A person is stale for two reasons** (for example Left and no contact): one flag, with both reasons in words. **Assumption** A-04.
- **A record is recertified while it is stale**: the review date resets, and the stale flag stays until its cause goes (new contact, or status back to Active). Recertifying is not contact. Internal people are not recertified at all (FR-029). **Source**: FS-DQ-03, FS-DQ-04 @ FS v1.5.
- **An unverified record is due for review**: it appears on both lists. Recertifying does not confirm it; confirming stays F-014's separate action. **Source**: FS-REG-10 @ FS v1.5; F-014 FR-025; **Assumption** A-09.
- **A steward is named on a record they can no longer open after a scope change**: the record appears under "No steward" with the reason in words. The former steward sees nothing of it. **Source**: FS-ACC-09 @ FS v1.5.
- **A user owns no stakeholders and stewards nothing**: they still get a notice, because the job reads no business record, and their digest says "Nothing new this week" unless they own a position past review date.
- **A user's access changed after their digest time**: the digest is built with the access they have when they open it. **Source**: FS-ACC-09 @ FS v1.5.
- **A user opens the digest days after the notice**: the windows are still counted from their digest time, and records are shown as they are now (a record recertified since is no longer overdue). **Assumption** A-08.
- **Daylight saving changes on the weekend before the digest day**: the notice is still requested at 7:00 am Canberra time. **Source**: SYN-TIM-02 @ SYN v1.3.
- **The directory, the role mapping or the digest choices cannot be read by the job**: no notice is requested on a guessed value; the run is retried and support is told. **Assumption** A-10.
- **A user leaves before their digest day**: no notice is requested for them. **Source**: F-009 FR-002, FR-003.

## Requirements

### Functional Requirements

**Stewards (FS-DQ-01)**

- **FR-001**: **Source** — Each external person, organisation, issue and position MUST be able to carry exactly one named steward, a hub user, shown by name on the record to anyone who may open it. (src: FS-DQ-01, FS §5.2 @ FS v1.5; FB1-B4) — Story 1 scenario 1.
- **FR-002**: **Source**, with Q3 for who — A steward MUST hold SRIH Data Steward and be able to open the record, judged on that user's own access the way F-014 FR-015 judges a named owner. Only a user holding SRIH Data Steward or SRIH S&E Lead whose update right covers the record by scope MUST be able to assign or change it. Every other attempt, and every naming of an ineligible user, MUST be refused in plain words, revealing nothing about the record to the proposed user. Each change MUST be recorded with who, when, and the earlier and new steward. (src: FS-DQ-01, FS §2.1, §2.2, FS-ACC-03, FS-ACC-04 @ FS v1.5; NFR-DAT-01 @ NFR v1.5; F-014 FR-012, FR-015; Q3 decided) — Story 1 scenarios 2 to 4.
- **FR-003**: **Source**, with Q2 for the hub administrator — Records with no steward MUST be listed on the Data quality page for users holding SRIH Data Steward or SRIH S&E Lead, limited to records each may open. A record whose steward has left, has lost SRIH Data Steward, or may not open it MUST count as having no steward, with the reason in words. The hub administrator MUST receive nothing of this list, not even a count, until the G02 report is decided. No count anywhere in this feature MUST include a record the viewer may not open. (src: FS-DQ-01, FS §9.4 S17 @ FS v1.5; F-006 FR-006; F-014 FR-002; Q2 decided, interim; **Assumption** A-03) — Story 1 scenarios 5 to 7.

**Review dates and recertify (FS-DQ-02, FS-DQ-04, FS-POS-07)**

- **FR-004**: **Source**, with Q6 for issues and period changes — Every external person, organisation and position MUST carry a next review date. When the record is created with none, and whenever it is recertified, the date MUST be set to that day plus the review period for its type. The periods MUST be settings per record type, seeded with the FS defaults: person and organisation 6 months, position 3 months. A changed period MUST apply the next time a date is set, with no release, and existing dates MUST NOT be recalculated. Issues carry no review date at MVP. (src: FS-DQ-02, FS §5.2, FS §5.4, FS-ADM-01 @ FS v1.5; NFR-DAT-08, NFR-MNT-01 @ NFR v1.5; Q6 decided) — Story 2 scenarios 1, 6, 7.
- **FR-005**: **Source** — A record whose next review date is on or before today MUST be listed on "Reviews due" for its steward, marked "due today" on the date itself and "overdue" only after it. A position MUST show the same words as a flag, on the position and on the Data quality page, to its owner and steward. The digest MUST count a record due on the digest date as next, not overdue. (src: FS-DQ-02, FS-POS-07 @ FS v1.5; FB1) — Story 2 scenarios 2, 5; Story 6 scenario 3.
- **FR-006**: **Source**, with Q3 for who — A user holding SRIH Data Steward who may update the record MUST be able to recertify it in one action, from the Data quality page and from the record page. Recertifying MUST reset the next review date (FR-004) and record who and when. Every other user MUST be refused in plain words. An archived record MUST NOT be recertified. Two recertifications at the same moment MUST record one. (src: FS-DQ-04, FS §9.4 S17 @ FS v1.5; NFR-DAT-01 @ NFR v1.5; Q3 decided; **Assumption** A-11) — Story 2 scenarios 3, 4, 8 to 10.

**Stale records (FS-DQ-03)**

- **FR-007**: **Source** — An external person or organisation MUST be flagged stale when it has no confirmed interaction within the stale threshold, and a person (external or internal) when their status is Moved or Left. The threshold MUST be a setting, seeded at 60 days, with the 60th day counted as within it. Draft interactions MUST NOT count. Every flag MUST give its reason or reasons in words. (src: FS-DQ-03, FS §5.4, FS-ADM-01 @ FS v1.5; NFR-MNT-01 @ NFR v1.5; FB1-B4; **Assumption** A-04) — Story 3 scenarios 1 to 4, 11, 12.
- **FR-008**: **Source** — The stale flag MUST be worked out from the interactions the viewer may open, so that it reveals nothing about an interaction outside their scope or clearance. For an organisation, it MUST use the same last-contact rule as F-014's organisation card. Flags MUST show on the record page and on the Data quality page's "Stale" list. (src: FS-DQ-03 ("Flags shown on the record and the steward view"), FS-ACC-03, FS-ACC-04 @ FS v1.5; **Assumptions** A-05, A-06) — Story 3 scenarios 1, 5, 6.
- **FR-009**: **Source** — From the directory pick-up, an F-009 leaver change MUST mark the user's internal person Left; an F-009 mover change (from one scope's group to another's) MUST mark them Moved; and a rejoin after Left MUST set them Active again. Moved MUST be cleared only by a later directory pick-up (Q9, assumed - pending review), never by a user (FR-029). The mark is written by the directory sync's listed service use (people of type Internal only). Links, history and records MUST stay unchanged (F-009 FR-009). (src: FS-DQ-03, FS §5.2, FS-DM-09, D19 @ FS v1.5; NFR-DAT-09, NFR-SEC-A11 @ NFR v1.5; F-009 Q3, P-01; F-014 FR-023; FB1-B4) — Story 3 scenarios 7 to 9.
- **FR-029**: **Decision** FB1-B4 — Internal people MUST have no steward, no review date and no contact-age stale rule, MUST NOT appear on "Reviews due", "No steward" or "Unverified", and MUST NOT be counted in the four measures. No user MUST be able to change an internal person, recertify them or clear Moved or Left by any route; F-014 FR-023 and SC-007 stand unchanged. Moved MUST be cleared only by F-009's directory pick-up (Q9), and Left only by a rejoin picked up from the directory (FR-009). (src: FB1-B4; FB3-4; F-014 FR-023; NFR-DAT-01 @ NFR v1.5) — Story 3 scenarios 10, 11.

**Data quality page (FS §9.4 S17, NFR-DAT-07)**

- **FR-010**: **Source** — Users holding SRIH Data Steward or SRIH S&E Lead MUST have a Data quality page, reached from the navigation, with five lists: Reviews due, Stale, Unverified, No steward and Leaver handover. Each list MUST show a count, and each item its record type, name, steward, review date and reason in words. Only records the user may open MUST be listed or counted, and archived records MUST be left out. For a data steward, Reviews due, Stale and Unverified MUST first show the records they are named steward of, with a filter for everything they may open in their scope; No steward and Leaver handover MUST always show everything they may open. The S&E lead MUST first see everything they may open in their scope. Every other role MUST be refused by every route. If the settings the page needs cannot be read, it MUST say so, use no guessed value and tell support. (src: FS §9.4 S17, FS-DQ-01 to FS-DQ-04, FS-REG-10, FS-ACC-03 @ FS v1.5; F-006 FR-004, FR-006; F-010 navigation; **Assumptions** A-07, A-10) — Story 4 scenarios 1, 2, 5, 9.
- **FR-011**: **Source** — From each list item the user MUST be able to open the record and, where permitted, act on the item: Recertify (FR-006), Assign steward (FR-002), Confirm (F-014 FR-025), or Change owner (F-014 FR-012). After the action, the list MUST show the item's new state. (src: FS §9.4 S17, FS-DQ-04, FS-REG-10 @ FS v1.5; F-014 FR-012, FR-025) — Story 4 scenario 3.
- **FR-012**: **Source**, with Q6 for completeness — The Data quality page MUST show four measures over the records the user may open, not archived and with internal people excluded, each as a count and a percentage: **completeness** (stewarded records with every field on their type's list filled), **currency** (external people, organisations and positions whose review date is today or later), **steward coverage** (stewarded records with an eligible steward, FR-003) and **unverified count** (unverified external people and organisations). The completeness lists MUST be settings, changed with no release. (src: NFR-DAT-07, NFR-MNT-01 @ NFR v1.5; FS-ADM-01 @ FS v1.5; Q6 decided; FB1-B4) — Story 4 scenario 4.
- **FR-013**: **Source** — The page MUST compose the hub's shared design-system components and follow the three widths of FS §9.7. Statuses and flags MUST use words, never colour alone. (src: FS §9.1, §9.7 @ FS v1.5; NFR-UX-04, NFR-UX-06, NFR-UX-07 @ NFR v1.5) — Story 4 scenario 6; Story 10.
- **FR-014**: **Decision** Q6 — The seeded completeness lists MUST be, by type (fields from FS §5.2 key fields):
  - **External person**: organisation, position title, work email, steward, next review date.
  - **Organisation**: organisation type, steward, next review date.
  - **Issue**: owner, steward.
  - **Position**: owner, steward, next review date.

  (src: FS §5.2 @ FS v1.5; NFR-DAT-07 @ NFR v1.5; Q6 decided) — Story 4 scenario 4.

**Leaver handover (NFR-DAT-09, in part)**

- **FR-015**: **Source**, with **Proposal** P-01 for the list — When a hub user leaves, every record they were steward, primary owner or secondary owner of MUST stay unchanged and MUST be listed on "Leaver handover" for users holding SRIH Data Steward or SRIH S&E Lead who may open it. The list MUST show the leaver's name and the part they held. Drafts MUST NOT be listed. An item MUST leave the list once the leaver no longer holds the part. (src: NFR-DAT-09 @ NFR v1.5; BRU-03 @ FS v1.5; F-009 FR-009, P-01; F-014 FR-012) — Story 5.

**Weekly notice and digest (FS-DQ-05, FS-DQ-06, FS-NOT-05)**

- **FR-016**: **Source**, with FB1-B1 — Each hub user with a business role MUST get one notice a week that their digest is ready, requested at 7:00 am Canberra time (with daylight saving) on their digest day, by default Monday, and within 5 minutes of that time. A user whose only roles are hub administrator, compliance reviewer or support administrator MUST get none. The scheduled job MUST read **no business record** and MUST NOT read or write the record store with no user present. It MUST decide recipients only from directory accounts and hub-group membership (read-only), the group-to-role mapping, and the digest choices and defaults. The mapping MUST be the one the hub uses at sign-in (F-006 FR-012, the setting `identity.hubGroupRoles`), so an administrator's change applies from the next digest; the job MUST NOT use the environment profile's copy. (src: FS-DQ-05, D18, D19 @ FS v1.5; NFR-PERF-08, NFR-SEC-A11 @ NFR v1.5; SYN-TIM-02 @ SYN v1.3; F-006 FR-006; Q1, Q5 decided) — Story 6 scenarios 1, 2, 11.
- **FR-017**: **Source**, with Q5, Q7 and Q8 — The digest MUST be built when the user opens it, as that signed-in user, and MUST NOT be built or kept by the scheduled job. It MUST have three sections. **What changed**: changes in the 7 days before the user's digest time to the people and organisations where the user is primary owner, secondary owner or steward, and interactions newly confirmed in those days that are linked to them (for an organisation, to its people as F-014 works it out). A change is an edit to a field, an owner or steward change, a recertification or a status change on the person or organisation record itself; changes to linked records are not changes. The digest MUST NOT read the change history. It MUST read three dates from the records themselves, each at the record's own data class: the interaction's **confirmed-on** date, the record's **last-changed** date (`modifiedOn` where it exists) and the record's **last-recertified** date. **Display rule for a person or organisation record**, applied in this order, which gives at most one change item per record: (a) if its last-recertified date is in the window, one item of kind **recertified**, dated by the last-recertified date; (b) otherwise, if its last-changed date (`modifiedOn`) is in the window, one item of kind **changed**, dated by `modifiedOn`; (c) otherwise no item. Rule (a) wins even when `modifiedOn` is also in the window, whether that is the recertification's own write or a later edit; a record is therefore never shown as both **recertified** and **changed**, and an edit made after a recertification in the same window is not shown separately. An interaction confirmed in the window is its own item of kind **confirmed**, dated by its confirmed-on date, not by when it occurred. **The window** is from 7 days before the user's digest time, inclusive, to the digest time, inclusive (**Assumption** A-15). **Scope of `modifiedOn`** is as OI-09 states it. **What is overdue**: overdue reviews on records the user stewards, and positions past review date that they own or steward. **What is next**: reviews due on the digest date or in the 7 days after it, on records the user stewards. Commitments MUST NOT appear until F-021 defines which statuses are open. A change item MUST show the record, the date and the kind, named as confirmed, changed or recertified and never as a generic "updated", and no value or field name. Each item MUST link to its record. An empty digest MUST say "Nothing new this week". (src: FS-DQ-05, FS-NOT-05, FS-POS-07 @ FS v1.5; SYN §12.1 step 1 @ SYN v1.3; Q5, Q7 decided; Q8 decided FB2-B6) — Story 6 scenarios 3, 5 to 7, 10.
- **FR-018**: **Source** — A user holding SRIH S&E Lead MUST also get **New interactions by role**: every interaction whose confirmed-on date falls in the 7 days before their digest time (FR-017), linked to a stakeholder in their scope, that they may open, listed under each role held on its links. Retired roles are shown by the name held on the link. No other user gets this section. (src: FS-DQ-06, D2, FS-DM-03, FS-DM-05, FS-ADM-02 @ FS v1.5) — Story 7.
- **FR-019**: **Source** — The digest MUST hold nothing from a record the user may not open, in any form, including counts, no hidden-field value and no other user's draft. Each item MUST carry its sensitivity badge in words. Reads of restricted and ring-fenced records made to build it MUST be logged in the hub as for any other screen. (src: FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-08, FS-SOC-05, BRU-03 @ FS v1.5; NFR-RF-01, NFR-PRV-04, NFR-SEC-L01 @ NFR v1.5; F-006 FR-016; IT-20 @ SIM v1.5) — Story 6 scenarios 4, 8, 9; Story 7 scenario 3.
- **FR-020**: **Source** — Each user MUST have at most one notice request per week and, when they are due one, exactly one, even when the run is repeated or retried. A failure for one user MUST NOT stop the others; it MUST be reported to support with no record content and retried. After scheduled work was not running, each missed user MUST get one notice for the latest week. In simulated mode the run MUST be startable on demand by the scenario engine's `tick`. (src: NFR-INT-03 @ NFR v1.5; SIM §7.2, SIM-RT-04 @ SIM v1.5; D18 @ FS v1.5; F-012 D-Q4; **Assumption** A-08) — Story 6 scenarios 12 to 15.
- **FR-021**: **Source**, with Q5 — On their profile page (S20), a user with a business role MUST be able to choose email or Teams and a weekday for their own notice. No other user may change it. The defaults, Teams and Monday, MUST be settings the hub administrator can change with no release. A user MUST be able to open **Your weekly digest** from the profile page and from the notice link. (src: FS-DQ-05, FS §9.4 S20, FS-ADM-01, FS-ACC-09 @ FS v1.5; NFR-MNT-01 @ NFR v1.5; Q5 decided) — Story 8 scenarios 1, 2, 6.
- **FR-022**: **Source**, with FB1-B2 — Each notice MUST be handed to F-032 to send on the user's chosen channel, addressed only to the user's own work account in the organisation's directory. Its content MUST be only the fixed words "Your weekly digest is ready. Open it in the hub." and one link to the digest page, so it is class `general`, which Teams (SYS-003) is approved to receive. It MUST hold no record data, name or count. No outside address may ever be a recipient, and nothing may be written or sent by AI. Sending by mail (CON-02) and Teams (CON-04) is F-032's. (src: FS-DQ-05, FS-AIG-05, BRU-12 @ FS v1.5; NFR-INT-08, NFR-INT-13 @ NFR v1.5; BI-19 @ BI 1.0; SIM §3.2, IT-127 @ SIM v1.5; SYS-002, SYS-003 @ integration catalogue; F-017 Decision Q4, OI-05; Q1 decided) — Story 8 scenarios 3 to 5.

**No AI, and access surfaces**

- **FR-023**: **Source** — Nothing in this feature MUST be written, suggested or decided by AI. Flags, lists, measures and digests come only from records and settings. No record MUST change except by a person's action, by the directory pick-up (FR-009), or by the review-date rule (FR-004). (src: BRU-02, FS-AIG-05 @ FS v1.5; BI-18 @ BI 1.0; manifest decision 1) — Story 4 scenario 7.
- **FR-024**: **Source** — The Data quality page, the record flags, the profile page's digest choices, the digest page and the notice MUST be added as surfaces to F-006's ring-fencing test pack and F-043's Retail-side probe, and both MUST run in the simulated suite. (src: NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-35 @ SIM v1.5; FS §4 ("The same rules apply to screens, documents, reports and AI") @ FS v1.5) — Story 4 scenario 8; Story 6 scenario 4.

**Synthetic test data (brief; SYN §7.3, §9.4, §9.5, §12)**

- **FR-025**: **Source**, with Q4 for the Local pack counts — The pack generator MUST be extended, by script, so that the pack holds, with every date derived from T (counts are of records not archived, in the Network or Retail-facing scope alone, internal people excluded; A-13):
  - a named, eligible steward on every external person, organisation, issue and position, apart from the two groups below;
  - exactly **12** records with no steward named, 8 Network and 4 Retail-facing, spread over all four types, at general or sensitive level;
  - exactly **3** records whose named steward is not eligible, at general or sensitive level: 1 Network record whose steward's account is disabled, 1 Network record whose steward lacks SRIH Data Steward, and 1 Retail-facing record stewarded by the Network data steward;
  - exactly **9** people and organisations with review dates before T, stewarded by the Network data steward;
  - exactly **5** positions with review dates before T: 4 stewarded by the Network data steward and 1 by the Retail-facing data steward;
  - exactly **1** record due on T, stewarded by the Network data steward, not one of the 9 or the 5;
  - the 15 records of the three lines above at general or sensitive level, and every other review date after T, at least 2 of them within the 7 days after T;
  - exactly **14** unverified external people and organisations (SYN §9.4), in both scopes;
  - exactly **6** external people and organisations with no current primary owner (SYN §9.5); every other has one;
  - at least **3** external people or organisations with no confirmed contact in 60 days (SYN §9.4);
  - the 60-day and 61-day boundary pair;
  - 1 person whose only recent interaction is a draft;
  - 1 person whose only recent confirmed interaction some seeded users may not open;
  - at least **3** external people marked Moved and **3** marked Left;
  - directory changes: a leaver (the Retail-facing data steward, who also holds owner parts), a mover, and a rejoiner;
  - for the digest, with seeded last-changed, last-recertified and confirmed-on dates (no change history is read): a change, a recertification and a confirmed interaction on stakeholders of each seeded user type with a business role, each of the five edit kinds (field edit, owner change, steward change, recertification, status change) among them; 1 change only to a linked record; 1 record recertified and then edited again in the window; 1 interaction that occurred before the window and was confirmed inside it, and 1 the other way round; overdue and due reviews; 1 interaction with two roles; 1 in the other scope; 1 restricted item; 1 record with a hidden-field plant; 1 retired role on a link in the window; 1 archived record with changes in the window; 1 user with an empty digest;
  - digest choices for seeded users: at least 1 email, 1 Teams and 1 day other than Monday;
  - the review-period, stale-threshold, completeness and digest-default settings at their FS and Q values.

  All of these MUST come from the pack generator, never written by hand. A test MUST count each figure, with the fault fixtures excluded, and fail if a minimum is short or an exact count differs. Where a new value changes an earlier feature's expected result, its answer key MUST be regenerated by script in the same change. (src: FS-DQ-01 to FS-DQ-06, FS-POS-07 @ FS v1.5; SYN §7.3, §9.4, §9.5, §12.1 step 1, §12.2, SYN-CHK-08, SYN-CHK-19 @ SYN v1.3; SIM-DAT-05, SIM-DAT-08 @ SIM v1.5; brief; Q4 decided) — Story 9 scenario 1.
- **FR-026**: **Source** — Every new item MUST have an answer-key entry naming the backends it is seeded into and, for every test that uses it, the expected result for each seeded user type: Data quality lists, measures, flags, each digest section and the notice request. The answer key MUST be loaded into neither the hub nor a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ SYN v1.3) — Story 9 scenario 2.
- **FR-027**: **Source** — Extending the generator MUST give a new pack version, a minor increase of the base branch's version when the plan starts. Every seed MUST be re-derived by script in the same change and record the new version, and every existing mock's start-up test MUST pass. Every date MUST be derived from T. Every new name MUST be invented, pass name screening, and be written at build time under waiver WVR-002, with no AI running in the hub or a mock. (src: SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01, SYN-GEN-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; manifest decisions 4, 5; brief) — Story 9 scenarios 3 to 5.

**Accessibility (NFR-UX)**

- **FR-028**: **Source** — Every new screen and action MUST work by keyboard with a visible focus indicator. Flags and measures MUST be read as words by screen readers. The fixed text MUST be plain English at about a Year 8 level, and every error MUST say what happened and what to do next. The automated accessibility check MUST report no WCAG 2.1 AA violation on the new screens. (src: NFR-UX-01, NFR-UX-03 to NFR-UX-06, NFR-UX-09, NFR-UX-10 @ NFR v1.5) — Story 10.

(FR-029 sits with the stale-record requirements above; earlier numbers are unchanged.)

### Non-Functional Requirements

- **NFR-001**: Each notice is requested within 5 minutes of its scheduled time (FR-016). (src: NFR-PERF-08 @ NFR v1.5)
- **NFR-002**: The Data quality page and the digest page load within 3 seconds for 95% of requests under normal load. Only a few quick loads at the budget are run in this feature; long runs are left to the single end-to-end performance pass before F-036. (src: NFR-PERF-02 @ NFR v1.5; **Assumption** A-12)
- **NFR-003**: The new screens meet WCAG 2.1 AA, checked automatically here. The independent audit is F-036's. (src: NFR-UX-01 @ NFR v1.5)
- **NFR-004**: This feature's simulated suite, browser tests included, passes with no Microsoft tenant and no external system. (src: NFR-INT-09 @ NFR v1.5; SIM-ENV-05 @ SIM v1.5)
- **NFR-005**: Every steward change, recertification and Moved or Left marking is audited and kept for at least seven years. (src: NFR-DAT-01 @ NFR v1.5)

### Key Entities

- **Steward**: the hub user named as accountable for keeping one stewarded record current. FS §5.2 gives it as a field on Organisation and Person and as the "Steward" type of Relationship Assignment. How it is held for issues and positions is a plan decision (OI-03).
- **Next review date**: the date by which an external person, organisation or position should be checked again.
- **Review period, stale threshold, completeness list, digest defaults**: settings (FS §5.2 Setting) with seeded FS or Q values.
- **Stale flag**: a worked-out mark on a person or organisation, with one or more reasons (no contact in the threshold, Moved, Left). It is not stored as a person's opinion.
- **Recertification**: the act of a data steward confirming a record is current, recorded with who and when.
- **Leaver handover item**: a record a departed hub user held a steward or owner part on, until they no longer hold it.
- **Data quality measures**: completeness, currency, steward coverage and unverified count.
- **Weekly digest notice**: one fixed message and link for one user for one week. It holds no record data.
- **Weekly digest**: one user's summary, built when they open it, with three sections (four for the S&E lead). It is not stored.
- **Digest choice**: a user's channel (email or Teams) and weekday.
- Reused without change: Person, Organisation, Issue, Position, Interaction, Link, Commitment, Relationship Assignment, Setting, unverified flag, archived state. The internal person gains the Moved or Left mark, written by the directory sync only (OI-07).

## Success Criteria

### Measurable Outcomes

- **SC-001**: For every seeded user type, the Data quality page's five lists and four measures match the answer key exactly (100%), and 0 records outside the user's scope or clearance appear or are counted.
- **SC-002**: At T the "No steward" list shows Ming Raghavan 10, Rui Saeed 5, Kai Yadav 15 and Yumi Rowntree 15 of the planted single-scope records (any other the user may open is as the answer key gives). The hub administrator receives 0 names and 0 counts.
- **SC-003**: At T "Reviews due" shows Ming Raghavan 14 on "my records", Rui Saeed 1, Kai Yadav 15 and Yumi Rowntree 15. 100% of recertifications reset the date and record who and when. 0 recertifications by other roles or of archived records succeed.
- **SC-004**: 100% of planted stale cases, boundary pair included, show the answer key's flag and reason on the record page and the Stale list. 0 flags differ between a user and the answer key for that user.
- **SC-005**: After the leaver, mover and rejoiner changes are played, 100% of their internal person records show the expected status. 100% of the leaver's steward and owner parts appear on Leaver handover, and 0 records other than internal people are changed by a directory change.
- **SC-006**: For every seeded user with a business role, the digest matches the answer key section by section (100%). 0 items, counts or hidden-field values from records the user may not open appear, 0 commitments appear, and 100% of restricted and ring-fenced reads are in the access log.
- **SC-007**: Each S&E lead's "New interactions by role" lists 100% of the answer key's interactions under each of their roles, and 0 they may not open.
- **SC-008**: 100% of notices are requested within 5 minutes of the scheduled time in simulated runs. After a repeated run there is exactly 1 per due user per week. The job makes 0 requests to the record store.
- **SC-009**: 100% of notice requests are addressed only to the user's own work account and hold exactly the fixed words and link: 0 record names, values or counts.
- **SC-010**: Every minimum and exact count in FR-025 is met when counted with the fault fixtures excluded, and 100% of new items have an answer-key entry for each seeded user type.
- **SC-011**: The automated accessibility check reports 0 WCAG 2.1 AA violations on the new screens. A keyboard-only walk-through of Stories 4 and 8 completes at each of the three widths.
- **SC-012**: Changing a review period, the stale threshold, a completeness list or a digest default as the hub administrator takes effect with no release, in 100% of the settings tests.

## Assumptions

Listed with owners in "Assumptions and proposals" below: A-01 to A-16 and P-01. Q8 is decided (FB2-B6). One default is assumed and pending review: what clears Moved (Q9, Story 3 scenario 10).

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS §6.16 lead text ("named stewards, review dates and stale-record flags") | FS v1.5 | Covered | FR-001 to FR-009, FR-029 | "Duplicate merge and gap reporting follow in Release 2": FS-R2-03, out of scope |
| FS-DQ-01 | FS v1.5 | Covered in part | FR-001 to FR-003; Story 1; SC-002 | "Listed for the hub administrator" is withheld until the G02 report is decided (Q2; OI-01) |
| FS-DQ-02 | FS v1.5 | Covered | FR-004, FR-005; Story 2 scenarios 1, 2, 6, 7; SC-003 | Issues carry no review date at MVP (Q6) |
| FS-DQ-03 | FS v1.5 | Covered | FR-007 to FR-009, FR-029; Story 3; SC-004, SC-005 | Internal people: Moved or Left only (FB1-B4) |
| FS-DQ-04 | FS v1.5 | Covered | FR-006; Story 2 scenarios 3, 4, 8 to 10; SC-003 | - |
| FS-DQ-05 | FS v1.5 | Covered in part | FR-016, FR-017, FR-019 to FR-022; Stories 6, 8; SC-006, SC-008, SC-009 | Weekly delivery "by email or Teams" is met by the notice at the chosen time, which opens the digest built in the hub (FB1-B1). Sending is F-032's. "What is overdue" and "next" hold no commitments until F-021 |
| FS-DQ-06 | FS v1.5 | Covered | FR-018; Story 7; SC-007 | Read in the hub; the notice is FS-DQ-05's |
| FS-NOT-05 | FS v1.5 | Covered | FR-017 ("What is overdue"); Story 6 scenario 3 | Other FS-NOT rows are F-032's |
| FS-POS-07 | FS v1.5 | Covered in part | FR-005; Story 2 scenarios 2, 5 | Flag on the data quality view and on the position. The position screens are F-022's |
| FS-REG-10 | FS v1.5 | Used | FR-010, FR-011 (Unverified list, F-014's confirm) | Confirm action is F-014's |
| FS-REG-01 (archive), BRU-10 | FS v1.5 | Applied | FR-006, FR-010; Edge cases | - |
| FS-DM-01, 03, 05, 09; D2; BRU-09 | FS v1.5 | Applied | FR-009, FR-018 | - |
| FS-ADM-01, FS-ADM-02 | FS v1.5 | Covered for the settings this feature adds | FR-004, FR-007, FR-012, FR-018, FR-021 | The admin screens are F-034's |
| FS-AIG-05, BRU-02, BRU-03, BRU-12 | FS v1.5 | Covered for the notice, digest and lists | FR-015, FR-019, FR-022, FR-023 | Full IT-127 run is F-036's |
| FS-ACC-03, 04, 05, 09, 10 | FS v1.5 | Covered for the new surfaces | FR-002, FR-008, FR-010, FR-016, FR-019, FR-021, FR-024 | Rules are F-006's |
| FS-ACC-08 | FS v1.5 | Covered for the new surfaces | FR-019; Story 6 scenario 9 | Logging is F-006's |
| FS §2.1, §2.2 (Data steward, S&E lead, hub administrator rows) | FS v1.5 | Applied | FR-002, FR-003, FR-006, FR-010 | - |
| FS §4 | FS v1.5 | Applied | FR-024 | - |
| FS §5.2 (steward, next review date, status, Setting), §5.4 (review periods, stale threshold) | FS v1.5 | Covered | FR-001, FR-004, FR-007, FR-012, FR-014 | "Digest Preference" is listed as a Release 2 table; where the MVP choice is held is the plan's (OI-04) |
| FS §9.4 S17 | FS v1.5 | Covered | FR-010 to FR-013; Story 4 | - |
| FS §9.4 S20 | FS v1.5 | Covered in part | FR-021; Story 8 | Digest channel and day here. Calendar opt-in is F-018's; muting channels is F-032's |
| FS §9.1, §9.7 | FS v1.5 | Covered for the new screens | FR-013, FR-028 | - |
| D12, D18, D19 | FS v1.5 | Applied | FR-009, FR-016, FR-017, FR-020; Story 6 scenario 2 | This feature adds no service use of the record store |
| FS §12 BR-27, BR-31 | FS v1.5 | Covered for FS-DQ-01 to 04 | FR-001 to FR-012 | FS-R2-03 part of BR-31 is Release 2 |
| FS-R2-03 (duplicate merge; gap reporting) | FS v1.5 | Out of scope | - | Release 2, not brought forward by manifest decision 2 |
| FS-R2-14 (contact updates) | FS v1.5 | Out of scope | - | F-044 |
| FS-PRI-05 (stakeholders needing attention) | FS v1.5 | Out of scope | - | F-025; it uses the same stale threshold setting |
| FS §11 ("Commitments: 100% have an owner and a due date") | FS v1.5 | Out of scope | - | F-021 |
| NFR-DAT-01 | NFR v1.5 | Covered for this feature's changes | FR-002, FR-006, FR-009, FR-029; NFR-005 | - |
| NFR-DAT-07 | NFR v1.5 | Covered on the Data quality page | FR-012, FR-014; Story 4 scenario 4 | A Power BI data quality report is F-027's if wanted |
| NFR-DAT-08 | NFR v1.5 | Covered | FR-004; Story 2 scenario 6; SC-012 | - |
| NFR-DAT-09 | NFR v1.5 | **Covered in part** | FR-009, FR-015; Story 5; SC-005 | Only a leaver's steward and owner parts are listed for reassignment. Dropped parts and proposed carriers are in "NFR-DAT-09 parts not covered" below; they are **not confirmed** (OI-11) |
| NFR-MNT-01 | NFR v1.5 | Covered for this feature's settings | FR-004, FR-007, FR-012, FR-021; SC-012 | Admin screens F-034 |
| NFR-PERF-02, NFR-PERF-08 | NFR v1.5 | Covered (quick checks) | NFR-001, NFR-002 | Long runs in the end-to-end pass before F-036 (A-12) |
| NFR-INT-03 | NFR v1.5 | Covered for the notice run | FR-020; Story 6 scenarios 12 to 14 | - |
| NFR-INT-06, 09, 11 | NFR v1.5 | Covered | NFR-004; Governance flags | Nothing set live |
| NFR-INT-08, NFR-INT-13 | NFR v1.5 | Covered for the notice | FR-022; Story 8 scenarios 3, 4 | The connector's own class filter is F-032's |
| NFR-SEC-A11 | NFR v1.5 | Applied | FR-009, FR-016, FR-017; Story 6 scenario 2 | No new service use of the record store; the directory read is the existing read-only one (OI-08) |
| NFR-SEC-L01 | NFR v1.5 | Covered for this feature | FR-002, FR-006, FR-019 | - |
| NFR-RF-01, NFR-RF-04; IT-35 | NFR v1.5; SIM v1.5 | Covered for the new surfaces | FR-024; Story 4 scenario 8 | - |
| NFR-PRV-02, NFR-PRV-04 | NFR v1.5 | Covered for the new surfaces | FR-019, FR-022 | Privacy review (NFR-PRV-01) is a person's |
| NFR-UX-01, 03 to 07, 09, 10 | NFR v1.5 | Covered for the new screens | FR-013, FR-028; Story 10 | Independent audit F-036 |
| NFR-AVL-02 | NFR v1.5 | Used (Canberra time) | FR-016 | - |
| SIM §3.2 (CON-02, CON-04 "the digest ... to hub users only") | SIM v1.5 | Covered in part | FR-022 | Sending F-032's |
| SIM §7.2 `tick`, §8 step 1 | SIM v1.5 | Covered in part | FR-020; Story 6 | The showcase shows a Teams notice then the digest in the hub; the Teams display waits for F-032 |
| IT-20 | SIM v1.5 | Covered (in-hub digest and notice request) | FR-019; Story 6 scenario 4; SC-006 | Teams and mail legs after F-032 |
| IT-127 | SIM v1.5 | Covered in part | FR-022, FR-023 | Full run F-036 |
| SIM-DAT-05, SIM-DAT-08, SIM-MCK-14, SIM-ENV-05, SIM-RT-04 | SIM v1.5 | Used | FR-020, FR-025, FR-027; NFR-004 | - |
| SYN §9.4 "Reviews overdue: 9", "Unverified migrated records: 14", three with no contact in 60 days | SYN v1.3 | Covered | FR-025 | - |
| SYN §9.4 "Commitments due this week: 6, of which 2 overdue" | SYN v1.3 | Out of scope | - | F-021 (FB1-B5) |
| SYN §9.4 other rows (capture inbox; one At risk; positions in review; escalated risks; calendar meeting) | SYN v1.3 | Out of scope | - | F-018 and F-020; F-025; F-022; F-023; F-030 |
| SYN §9.5 "no steward: 12", "past review date: 5", "no primary owner: 6" | SYN v1.3 | Covered | FR-025 | The "no primary owner" words on the record are F-014's |
| SYN §9.5 other rows (ARIA duplicates, leavers, disagreements, missing organisation; issue with no approved position) | SYN v1.3 | Out of scope | - | F-033; gap reporting is Release 2 |
| SYN §7.3 (leavers, moves), §12.1 step 1, §12.2 FS-DQ row | SYN v1.3 | Covered for the Local pack | FR-025 | Pilot pack totals over 24 months wait for the Pilot pack carrier (OI-05) |
| SYN §8 content type 28 (Teams notifications: digests) | SYN v1.3 | Out of scope | - | Teams mock seed is F-032's |
| SYN-KEY-01, 04, 06; SYN-SEED-01 to 05; SYN-TIM-01, 02; SYN-GEN-04; SYN-CHK-08, 19 | SYN v1.3 | Covered | FR-025 to FR-027 | - |
| BI-01, BI-02, BI-17, BI-18, BI-19 | BI 1.0 | Covered for this feature | FR-012, FR-019, FR-022, FR-023 | - |
| Manifest decisions 1, 2, 4, 5 | BASELINE-MANIFEST | Applied | FR-023, FR-027 | - |
| F-009 P-01, Q3; F-014 hand-offs (stewards, review dates, Moved and Left of internal people, owner leaves); roadmap F-031 entry | F-009, F-014 specs; roadmap | Covered in part | FR-001 to FR-009, FR-015 | F-009 P-01's manager list is not built (see below). Roadmap differentiators X10 and X13 are not in the brief and not taken (A-01) |

### NFR-DAT-09 parts not covered (carriers proposed; **not confirmed**, open item OI-11 for the owner)

| Part dropped | Proposed carrier |
|---|---|
| A leaver's interactions (responsible person) | F-016 (interactions) |
| A leaver's documents | F-024 (documents and correspondence) |
| A leaver's open commitments | F-021 (commitments), with its definition of "open" |
| A leaver's drafts (private to their owner, BRU-03: who may take them over needs a rule) | F-016 |
| Responsible person on issues and positions; on risks | F-022; F-023 |
| Movers: handover of open commitments | F-021 |
| Movers: handover of owned and stewarded relationships, and F-009 P-01's list "for their manager" | F-034 (administration). A mover's lost-access steward parts already show on "No steward" |

None of these features' briefs carries the part today (**Observed**: `features.yml`). **These parts stay dropped from F-031 and are not confirmed as carried by any feature.** The product owner adds each one to a carrier or drops it (OI-11, FB3-6).

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Data steward (SRIH Data Steward) | Named as steward; works the Data quality lists; assigns stewards; recertifies external people, organisations and positions; hands over a leaver's records; gets a notice and digest | Their scopes and clearance; acts only on records they may update (never an internal person) |
| Strategy and Engagement lead (SRIH S&E Lead) | Uses the Data quality page for their scope; assigns stewards; hands over; digest has "New interactions by role" | All in their scope and clearance |
| Engager, relationship owner, approver, executive | Get a notice and a digest of their own stakeholders; see flags and stewards on records; choose channel and day | Their own scopes and clearance; no Data quality page |
| Hub administrator | Changes review periods, stale threshold, completeness lists and digest defaults through settings; no Data quality page, list or count (Q2, interim) | Configuration only; no business record (F-006 FR-006) |
| SRIH Compliance Reviewer | Reads the change history and access log, including steward changes, recertifications and digest reads | Audit and access reports |
| UST support administrator | Receives job failure reports with no record content | None for business records (FS-ACC-10) |
| Scheduled notice job (no user) | Works out who is due a notice and hands it over | Directory accounts and groups, read-only; **no business record** |
| Directory sync service identity (existing) | Writes the Moved, Left or Active mark | People of type Internal only |
| Hub developer and test author | Builds against the mocks; reads the answer key | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Steward on person and organisation | `general-personal` (names a hub user) | Existing field (F-005 schemas, **Observed**); values new | Yes, names a staff member |
| Steward on issue and position | `general-personal` | New: how it is held is for the plan (OI-03; schema change needs an ADR and a G3 change request) | Yes, names a staff member |
| Next review date (person `general-personal`; organisation and position `general`) | As in the F-005 schemas (**Observed**) | Existing fields; values new | Person: yes |
| Person status Moved or Left for internal people | `general-personal` | Existing field; new use on internal people (OI-07) | Yes, a staff member |
| Stale flag and reasons | Worked out, not stored as opinion; shown with the record's class | New (derived) | Yes, about a person's contact or work state |
| Recertification (who, when) | In the change history, class `security` | New entry | Names the steward |
| Dates the digest reads: interaction confirmed-on, record last-changed (`modifiedOn`, existing), record last-recertified | At each record's own class; the change history is **not read** by the digest (Q8, FB2-B6) | `modifiedOn` existing; confirmed-on and last-recertified are new fields unless the plan finds an existing one (OI-09; each new field needs an ADR and a G3 change request) | No new person data |
| Review periods, stale threshold, completeness lists, digest defaults | `general` | New setting rows | No |
| Digest choice (channel, day) | `general-personal` | New (store decided at plan, OI-04) | Yes, the user's own preference |
| Weekly digest (built on opening, not stored) | The highest class of its items, up to `restricted`; never `opinion`; stays in the hub | New | Names stakeholders and staff |
| Weekly notice (fixed words and link) | `general` | New | No; the recipient address routes it |
| Job failure report | `general` (no record content) | New | Names the recipient user |
| New synthetic stewards, dates, statuses, directory changes, history, preferences, answer-key entries | Synthetic | Generated by script | Invented people only |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 (records) | Read and write **as the signed-in user**. The one service write is the directory sync's existing use (people of type Internal only). The notice job makes no call | Stewards, review dates, statuses, recertifications, settings, digest choices; records and their own dates read for lists, flags and digests (no history entry is read for a digest) | general, general-personal, sensitive, restricted, security (access log only); hidden fields never read into a digest | MVP (existing connector; not set live) |
| SYS-001 Microsoft Entra ID | CON-01 (identity mock in simulated mode) | In, service, read-only | Accounts and hub-group membership: leaver, mover and rejoin changes; who is due a notice | general-personal | Existing (F-004, F-009, F-014) |
| SYS-002 Outlook mail | CON-02 | Out (F-032) | The weekly notice to the user's own mailbox: **sending is not in this feature** | general | F-032 |
| SYS-003 Microsoft Teams | CON-04 | Out (F-032) | The weekly notice to the user: **sending is not in this feature** | general (the only class SYS-003 may receive) | F-032 |
| SYS-007 Power Automate | CON-09 (flows mock) | Out, service | The job runs in F-012's background service, not as a flow. CON-09 carries only a manual tick or run status where F-012 uses it | general | Existing (F-012) |
| SYS-011 Security monitoring tool | CON-13 | Out (F-008's event path) | Change events for steward changes and recertifications, if the plan routes them there | security | Existing (F-008) |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-DAT-01 | Steward changes, recertifications and status markings audited for seven years |
| NFR-DAT-07 | Four configurable data quality measures |
| NFR-DAT-08 | Review periods per record type as settings |
| NFR-DAT-09 | A leaver's records stay and are reassigned (in part) |
| NFR-MNT-01 | Periods, thresholds and notification defaults changed without vendor help |
| NFR-PERF-02 | Page load budget (quick checks only) |
| NFR-PERF-08 | Notice within 5 minutes of its time |
| NFR-INT-03 | Notice run retries, never loses an item, reports failures |
| NFR-INT-06, 09, 11 | Through the BFF; mocks only; sandbox is evidence |
| NFR-INT-08, NFR-INT-13 | Only `general` content to Teams; notices to hub users only |
| NFR-SEC-A11 | As the user wherever one is present; no new service use |
| NFR-SEC-L01 | Changes and restricted reads logged |
| NFR-RF-01, NFR-RF-04 | New surfaces join the ring-fencing pack and probe |
| NFR-PRV-02, NFR-PRV-04 | Only work information; no hidden fields in lists or digests |
| NFR-UX-01, 03 to 07, 09, 10 | Accessible, responsive, plain screens and messages |
| NFR-AVL-02 | Canberra time for the schedule |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The Data quality page, record flags and the digest page. The notice holds no record. Ring-fencing and residency assessment (D14) before G3. The surfaces join the ring-fencing pack and Retail-side probe (FR-024). |
| Scores, ranks, profiles or records opinion about a person | Yes | Stale flags label stakeholders by contact state and by Moved or Left. Internal staff are marked Moved or Left from the directory. A digest lists people by name with their changes. The flags are worked out from records, not opinion, and no field of opinion is added. Privacy and automated-decision assessment (D12) before G3; `REG-003` and `REG-004` are candidates for the compliance owner. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08, SYS-001/CON-01 and SYS-007/CON-09, all existing with existing mocks; SYS-011/CON-13 only if the plan routes change events there. SYS-002/CON-02 and SYS-003/CON-04 sending is F-032's. No new connector and no new service use of the record store. |
| Needs live use of a system the catalogue marks `not_approved` | No | All are `status: baseline`; nothing is set live. |
| The web app would call a service directly, not through the backend-for-frontend | No | Every screen goes through the BFF. |
| Sends anything to a person or system outside the organisation | No | The notice is addressed only to the user's own work account (FR-022). Sending is F-032's. |
| Adds an AI behaviour, source or agent | No | Nothing is written, suggested or decided by AI (FR-023). New synthetic names are written at build time under WVR-002 (manifest decision 4), not by AI in the hub. |
| Adds a licence, service or usage charge | No | No new service, licence or SaaS product. The scheduled job runs in F-012's service. Sending cost, if any, is F-032's. The cost model at plan states zero with this reason. |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing of the digest and lists), `REG-003` (privacy: staff Moved and Left, people named in digests), `REG-004` (stale flags as automated labels, to confirm), `REG-006` (how long recertification and access entries are kept), `REG-008` (accessibility). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | Reused without rebuilding: F-014's register, record pages, owner change, owner eligibility check, confirm action, last-contact rule and directory sync; F-009's leaver and mover pick-up; F-006's access decision, access log and fail-closed settings rule; F-005's Setting table; F-012's scheduled work and manual start; F-043's scenario engine (`tick`) and Retail-side probe; F-010's navigation ("Care > Data quality"); F-050's shared components (F-051's families if merged by plan). Roadmap differentiators X10 (record trust badge) and X13 (mixed-message warning) are not in the brief and are not built. | Tech lead | G3 |
| A-02 | Assumption | The Leaver handover list covers steward and owner parts only. The other parts of NFR-DAT-09 are in "NFR-DAT-09 parts not covered". | Product owner | G2 |
| A-03 | Assumption | A steward who has left, lost SRIH Data Steward, or may not open the record counts as no steward. One reason is shown, in that order. | Product owner | G2 |
| A-04 | Assumption | "Within the threshold" counts the 60th day. A person stale for several reasons shows one flag with each reason. | Product owner | G2 |
| A-05 | Assumption | Stale flags are worked out per viewer from what they may open, so a flag never reveals a hidden interaction. | Security lead | G3 |
| A-06 | Assumption | An organisation's stale state uses F-014's organisation last-contact rule. | Tech lead | G3 |
| A-07 | Assumption | A data steward's Reviews due, Stale and Unverified lists open on "my records"; the S&E lead's open on "all in my scope". | Product owner | G2 |
| A-08 | Assumption | One notice per user per week. After an outage only the latest week's notice is raised. The digest's windows are counted from the digest time, and records are shown as they are when opened. | Tech lead | G3 |
| A-09 | Assumption | Recertifying does not confirm an unverified record; the two stay separate actions. | Product owner | G2 |
| A-10 | Assumption | If a setting or input cannot be read, the page says it is unavailable and the job requests nothing; no guessed value is used (as F-006 Q6). | Security lead | G3 |
| A-11 | Assumption | Two recertifications of one record at the same moment give one recorded recertification. | Tech lead | G3 |
| A-12 | Assumption | Only quick speed checks run in this feature. Long performance runs go to one end-to-end pass before F-036, under the product owner's standing decision of 7 Dec 2026 (waiver WVR-PERF-01, drafted). | Product owner | G3 |
| A-13 | Assumption | The planted counts are over records in the Network or Retail-facing scope alone. A record needing both scopes may have no eligible seeded data steward; the answer key lists any such record separately. | Product owner | G2 |
| A-14 | Assumption | T can fall on any weekday, so the pack places digest-window items by script relative to the digest time at T. | Tech lead | G3 |
| A-15 | Assumption | The digest window runs from 7 days before the digest time, inclusive, to the digest time, inclusive; a date at either end is in the window. | Product owner | G2 |
| A-16 | Assumption | The record store sets `modifiedOn` on every write to a record's own row and on no other write (OI-09). The plan confirms this against the store before relying on it. | Tech lead | G3 |
| Q8 | Decided (FB2-B6) | The digest does not read the change history. It reads confirmed-on, last-changed and last-recertified dates from the records, at their own class, and shows record, date and kind (confirmed, changed or recertified), never a value or field name. | Compliance owner (decided) | - |
| P-01 | Proposal | The Leaver handover list (from F-009 P-01 and roadmap X11), limited to steward and owner parts, records the viewer may open, and no drafts. | Product owner | G2 |
| OI-01 | Open item (Q2) | FS-DQ-01 ("listed for the hub administrator") against F-006 FR-006. Interim, kept by FB3-5: the hub administrator sees nothing of the stewardless list, not even a count, until the G02 report is decided. G02 report draft: `review/G02-FS-DQ-01-vs-F006-FR-006.md`. | Product owner; security lead | G02 report before G5 |
| OI-02 | Open item | F-032 sends the notice by mail (CON-02) and Teams (CON-04): add the hand-over to F-032's brief and **add F-031 to F-032's `depends_on`** (the owner edits `features.yml`). F-032 brings the send permission and service-identity ADR (F-017 OI-05) and the catalogue entry for sending with no user present. | Product owner | Before F-032's spec |
| OI-03 | Open item (for the plan) | Issue and position have no steward field today (**Observed**: `issue.schema.json`, `position.schema.json`). Adding one, or using Relationship Assignment, is a schema change needing an ADR and a G3 change request. | Tech lead; architect | G3 |
| OI-04 | Open item (for the plan) | The job must use the group-to-role mapping the hub uses at sign-in (F-006 FR-012, setting `identity.hubGroupRoles`, held as a `srih_setting` row per F-006 DEC-F006-01), not the environment profile's copy, so that an administrator's change applies from the next digest; the plan decides how the job reads it with no user present and without a record-store read. Also: where the digest choices and defaults are held so that the job can read them with no user present **without** any read of the record store. FS §5.2 lists "Digest Preference" as a Release 2 table. A new store or table needs an ADR and a G3 change request. If no way exists without a new service use, the plan stops and raises it. | Tech lead; architect; security lead | G3 |
| OI-05 | Open item | The Pilot pack's totals (SYN §7.3: 25 moves and 15 leavers over 24 months) wait for the carrier of the Pilot pack (F-028 OI-05). | Product owner | Before F-036 |
| OI-06 | Open item | Glossary holds placeholders only; steward, stale flag, recertify and digest are taken from FS v1.5. | Term owners | Before G7 |
| OI-07 | Open item (for the plan) | **Decided, steward exception rejected (FB3-4).** F-014 FR-023 and SC-007 stand unchanged; no user clears Moved. No change request is raised for a steward exception. The plan checks only whether the directory sync's own write of the Moved or Left mark needs a change request against F-014 (its internal person holds directory fields only); if it does, it raises one at G3. | Tech lead; security lead | G3 |
| OI-08 | Open item | The notice job is a new user of the approved read-only directory permission; the permission register update is a person's. It adds no scope. | Security lead | G3 |
| OI-09 | Open item (for the plan) | The digest reads three dates from the records, not the history (FR-017, Q8, FB2-B6): interaction confirmed-on, record last-changed, record last-recertified. The plan uses a field that already exists where one does (`modifiedOn` does), lists every new field, and gives each an ADR and a G3 change request. It does not read the history, use the occurrence date, or add a business-user route to history; F-014 DEC-F014-13, T-21, P-04 and OI-F014-08 are untouched. **Exact scope of `modifiedOn`** (FB3-2): it is a field of the common schema on every record, class `general`, read-only (**Observed**: `packages/canonical-model/schemas/common.schema.json`). It is the time the record's **own row** was last written. It moves on any write to that row, by any writer: a user's field edit, an owner or steward change, a recertification, a status change, an archive, and a directory-sync write. It does **not** move on a write to another row (a link, interaction, commitment, issue, risk, position or document), so a change to a linked record is never a change here. It does not say which field changed or who changed it. The digest uses it only on external person and organisation records, and only for the **changed** kind under the FR-017 display rule. One consequence for the owner to note: an edit to a hidden field held on the same row moves `modifiedOn`, so the digest shows the record as **changed** with no field name and no value. That the store sets `modifiedOn` on every write to the row is A-16, for the plan to confirm. | Tech lead; compliance owner (data handling of the digest is not delegated, FB3-7) | G3 |
| OI-11 | Open item (owner) | NFR-DAT-09 parts dropped from this feature, with their proposed carriers (table "NFR-DAT-09 parts not covered"), are **not confirmed**. Until the owner decides each, the part has no carrier and NFR-DAT-09 is covered in part only (FB3-6). | Product owner | Before G3 |
| OI-10 | Open item (hand-off) | **F-021** adds commitments due and overdue to the digest once it defines which statuses are open (FB1-B5). | Product owner | F-021's spec |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Steward, next review date, stale, recertify, weekly digest, data quality | Not listed (**Observed**: glossary 2.2.0 holds placeholders only); names from FS v1.5 §2.1, §5.2, §6.16, §9.4 |
| Leaver handover, weekly notice | Not listed; named here after SYN v1.3 §7.3 ("handover"), F-009 P-01 and FB1-B1 |

## Sources used

Hashes taken on 2026-12-08 in this checkout (**Observed**). `check_gate.py --gate G1` and `check_gate.py --baseline` results are in the G2 pack.

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-031 brief, 2026-12-08 | Not a file |
| `specs/031-data-quality-stewardship-and/review/spec-feedback-1.md` | Spec gate feedback 1 | `8d4994906133` |
| `specs/031-data-quality-stewardship-and/reviews/spec-review.md` | Independent review, pass 1 | `f56f6e4acacd` |
| `features.yml` (F-021, F-031, F-032, F-044 entries) | Draft backlog | `11669a7267aa` |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | Unversioned | `fd8752be20b0` |
| `governance/regulatory/obligations-register.yaml` | 2.4.0 | `57fa401f20fb` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `docs/roadmap.md` (F-009, F-014, F-031, F-032 lines; X10, X11, X13) | After R-F-028 | `16748d34976d` |
| `specs/006-access-model/spec.md` (observed only) | Approved, merged | `96fd3dc3aafd` |
| `specs/009-joiners-movers-and-leavers/spec.md` (observed only) | Approved, merged | `78b6708d75b2` |
| `specs/012-background-service-and-scheduled/spec.md` (observed only) | Approved, merged | `c5c7fc6d6cfa` |
| `specs/014-stakeholder-register-and-organisation/spec.md` (observed only) | Approved, merged | `80f19385b670` |
| `specs/014-stakeholder-register-and-organisation/data-model.md` (observed only) | Merged | `653e07ee11c2` |
| `specs/005-record-store-connector-and/data-model.md` (observed only) | Merged | `867e12f0f8bb` |
| `specs/017-outlook-mail-and-calendar/spec.md` (observed only) | Approved, merged | `75e5dc642c22` |
| `services/bff/src/register/owners.ts` (observed only) | Merged | `2cb2919faf38` |
| `data/synthetic/config/register-plan.json` (observed only) | Plan 1.0.0, pack 2.10.0 | `ec6f839ccce7` |
| `data/synthetic/config/directory.json` (observed only; steward and lead placements) | Pack 2.10.0 | `0ba8e94f58dd` |
| `data/synthetic/seeds/sys-001.json` (observed only; seeded user names) | Pack 2.10.0 | `c45103fc2940` |
| `data/synthetic/seeds/sys-006.json` (observed only) | Pack 2.10.0 | `e2915cf1ab93` |
| `data/synthetic/hub-records.ts` (observed only) | Pack 2.10.0 | `8e4ee94962b2` |
| `data/synthetic/register-items.ts` (observed only) | Pack 2.10.0 | `d6e8b1c58879` |
| `packages/canonical-model/schemas/person.schema.json` (observed only) | Merged | `e07f79f7b310` |
| `packages/canonical-model/schemas/organisation.schema.json` (observed only) | Merged | `12bafbb33d8e` |
| `packages/canonical-model/schemas/issue.schema.json` (observed only) | Merged | `080d718bfa28` |
| `packages/canonical-model/schemas/position.schema.json` (observed only) | Merged | `edbd96127f58` |
| `packages/canonical-model/schemas/relationship-assignment.schema.json` (observed only) | Merged | `891c845fa31c` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
