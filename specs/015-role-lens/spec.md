# Feature Specification: Role lens

**Feature Branch**: `sdd/F-015`

**Created**: 2026-12-07

**Status**: Draft, for spec gate G2.

**Input**: User description: "Feature F-015 - Role lens. Create the feature with --number 15 --short-name role-lens. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.2. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

## Clarifications

### Session 2026-12-07 (specify, no person available)

Five questions were raised (`clarifications-pending.md`). All five were decided at spec gate review 1 (`review/spec-feedback-1.md`) by the coordinator agent under DLG-001 on 7 Dec 2026. The product owner has not decided them in person.

- Q1: Which views get the role lens in this feature, given that most list screens of interactions, issues, commitments, risks, documents and positions are built by later features? → **A, without Home** (decided, spec gate review 1): this feature defines the lens and its rule once, and shows it on (a) the person and organisation record pages, filtering their linked activity, and (b) every list screen or list section of the six record types that is on the base branch when the plan is approved. Each later feature that adds such a list (F-021 to F-024, F-026) shows the same lens. An automated check fails any list of the six types that has no lens. Applied in FR-004, FR-005, FR-022, Story 3, SC-005.
- Q2: Who owns the rule "a role is needed before the parent can be confirmed" (FS-ROL-02) and the role-per-person choice? → **Reuse F-016** (decided, spec gate review 1): F-016 owns the confirm rule (F-016 FR-021), the side and retired-role rule (F-016 FR-015) and the role-per-person form. F-015 adds only what is missing: the case of a person the owner can no longer open (FR-012), the "AI suggested" marker and its confirm (FR-014, FR-015), and the lens itself. Applied in FR-011 to FR-013, Story 4.
- Q3: How is FS-ROL-03 ("AI shall suggest a role for each person") split with AI capture (F-020, FS-AIC-01), which makes the suggestion? → **B** (decided, spec gate review 1): no AI runs in this feature. A suggestion is held as a pending AI Suggestion log entry, and the link has no role until a person confirms or changes it. F-020 creates the entries. In this feature's tests the entries are seeded with the answer key's role per person (SYN-KEY-02). When the AI mode is Off, no suggestion is shown. Applied in FR-014, FR-015, Story 5.
- Q4: How do the stakeholder role and the client role work together, and how long does a chosen role stay? → **A, with two groups of pills** (decided, spec gate review 1): the lens has two labelled groups, "Internal role" (client roles) and "External role" (stakeholder roles). Each group holds "Any" and one pill per role, with one choice in each. When a role is chosen in both, a record must match both. "All contexts" sets both groups to "Any". The choice stays while the user moves between pages that show the lens, until they clear it or sign out. It is never stored on a record and never shared with another user. Applied in FR-002, FR-006, FR-007, Story 1.
- Q5: Does Home get role pills in this feature? → **No** (decided, spec gate review 1). On this branch Home is one sentence and a button, and no Home card of the six record types holds data. The first feature that fills such a card adds the pills to Home (OI-F015-02). Applied in FR-004, Story 3, SC-007.

**Reviewer note on Q5**: the feedback says the decision matches F-023, which registers no Home card (OI-F023-12). **Observed** on branch `sdd/F-023` at `ec1956a`: its spec FR-031 and task T056 still register an "Open risks" Home card, and no OI-F023-12 is committed there. A later change that is not committed may not be visible from this checkout. The decision is applied as given. If F-023 keeps the card, F-023 is the first feature to fill one, and OI-F015-02 falls to it, although its spec does not carry it. Please check before F-023 merges.

## User Scenarios & Testing

Terms: the six **record types** are interaction, issue, commitment, risk, document and position: the artefacts a link can join a person to (FS 5.1, FS 5.2 `srih_link`). A **link** joins one person to one record of these types and holds the role that person played there (D2, FS-DM-01, FS-DM-04). A **stakeholder role** is a role on the Stakeholder side and a **client role** is one on the Client side (FS 5.2 `srih_role`, side). A record **has role X** when any of its links holds role X (FS-DM-05). The **role lens** is the control that narrows a list to records that have a chosen role. It has two groups of pills, **"Internal role"** (client roles) and **"External role"** (stakeholder roles), each with an **"Any"** choice. "All contexts" is the lens with no role chosen (owner concept screens, 7 Dec 2026). A **list screen or list section** is a screen, or part of a screen, that shows records for the user to browse; a pick list inside a form is not one (**Proposal**). A **pending suggestion** is an AI Suggestion log entry for one person's role that has no outcome yet. A record or link the user **may open** is one the access model (F-006) returns to that user. A link takes the stricter scope and sensitivity of its record and its person (F-005, RS-03), so a user may open a record but not every link on it. **Seeded user** is as defined in the F-004 spec. (src: FS 5.1, FS 5.2, FS-DM-01, FS-DM-04, FS-DM-05, D2 @ Functional Specification v1.5)

### User Story 1 - Narrow any list to one role (Priority: P1)

The same official is a policy setter in one meeting and a customer in the next. A strategy and engagement lead wants to see only the records where someone acted as Regulator, or only those where a client colleague took a given role. They choose the role once and the list narrows. They clear it with one action.

**Source**: FS-ROL-01, FS-DM-05 @ Functional Specification v1.5; SYN 4.2 (closing paragraph) @ Synthetic Data Specification v1.3.

**Why this priority**: Showing a stakeholder in each of their roles is what the role lens exists for. It meets the SoR's "Stakeholder and client personas" requirement (BR-32) and FR-55. **Source**: FS 12 (BR-32 row and the FR-55 note) @ Functional Specification v1.5; SYN 4.2 @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal**: in simulated mode, sign in as each seeded user of the answer key. On each surface that shows the lens, choose each stakeholder role, each client role, one pair, and "All contexts", and compare the results with the answer key.

**Acceptance Scenarios**:

1. **Given** a list of one of the six record types, **When** the user chooses "Regulator", **Then** only records with a Regulator link that the user may open are listed, and every such record the user may open is listed. **Source**: FS-ROL-01 acceptance, FS-DM-05 @ Functional Specification v1.5.
2. **Given** a list, **When** the user chooses a client role, **Then** only records with a link in that client role are listed. **Source**: FS-ROL-01 ("by stakeholder role and by client role") @ Functional Specification v1.5.
3. **Given** a role is chosen in each group, **When** the list is shown, **Then** only records that have both roles are listed; **and when** the user chooses "Any" in one group, **Then** only the other group's role applies. **Source**: FS-ROL-01, FS-DM-05 @ Functional Specification v1.5; Q4 (decided, spec gate review 1).
4. **Given** a meeting where one official is linked as Regulator and also as Owner, **When** the user chooses either role, **Then** that meeting is listed. **Source**: FS-DM-03 @ Functional Specification v1.5; SIM 8 step 5 @ Integration Simulation Specification v1.5; SYN 12.1 step 5 @ Synthetic Data Specification v1.3.
5. **Given** a role is chosen, **When** the list is shown, **Then** the chosen role is stated in words above the results with the other active filters, the chosen pill is marked by more than colour, and "All contexts" clears it in one action. **Source**: FS 9.3, FS 9.5 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; F-013 FR-011.
6. **Given** a role is chosen and no record the user may open has it, **When** the list is shown, **Then** it says so in one sentence and offers one action, "Show all contexts". **Source**: FS 9.5 ("Empty state") @ Functional Specification v1.5.
7. **Given** a role is chosen on one page, **When** the user opens another page that shows the lens, **Then** the same role is still chosen and stated in words, until they clear it on the lens or sign out. **Source**: FS 9.3 ("A persistent role filter") @ Functional Specification v1.5; Q4 (decided, spec gate review 1).
8. **Given** the hub administrator adds a role, **When** a user next opens a page with the lens, **Then** the new role can be chosen, with no code release; **and given** a retired role that links still hold, **Then** it is offered after the active roles, marked "Retired". **Source**: FS-REG-08 acceptance, FS-DM-06, BRU-09 @ Functional Specification v1.5; **Proposal** for offering retired roles.
9. **Given** the records mock is down, slow (10-second delay) or throttled (HTTP 429), **When** the user chooses a role, **Then** the page says in plain words that the hub is busy and what to do next, and the chosen role is kept for when the user tries again. **Source**: IT-121 @ Integration Simulation Specification v1.5; NFR-UX-10 @ Non-Functional Specification v1.5.
10. **Given** a list that has its own role filter (the F-016 timeline; the F-023 risk register) and a role chosen on the lens, **When** the list is shown, **Then** only records that pass both are listed; **and when** the user uses that list's "clear all", **Then** the list's own filters are cleared and the lens stays set. **Source**: F-016 FR-012; F-023 FR-017; spec gate review 1 (B3).

---

### User Story 2 - The role lens is a filter, not a wall (Priority: P1)

A user who chooses a role must never see more than they are allowed to, and must never lose sight of a record because of the lens. Ring-fencing and sensitivity decide access; the lens only narrows what the user may already see.

**Source**: FS-ROL-04 @ Functional Specification v1.5.

**Why this priority**: A filter that leaked a hidden record, or hid a record so well that a user believed it did not exist, would break trust in every list. **Source**: FS-ROL-04, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal**: for each seeded user and each surface with the lens, compare the "All contexts" list with the list before the lens was used, then run the ring-fencing test pack and the canary sweep with each role chosen.

**Acceptance Scenarios**:

1. **Given** a role is chosen, **When** the user chooses "All contexts", **Then** they see exactly the records they would see with no lens: every record they may open, and nothing else. **Source**: FS-ROL-04 acceptance @ Functional Specification v1.5.
2. **Given** a record whose only link in role X is one the user may not open (for example the person on it is in another scope), **When** the user chooses role X, **Then** that record is not listed, and nothing on the page shows that a hidden link exists. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-005 RS-03; F-006 FR-029.
3. **Given** a Retail-facing record with a canary phrase and a role link, **When** a Network user chooses that role on any surface, **Then** the record, its canary and any count that includes it are not shown. **Source**: IT-30 @ Integration Simulation Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5.
4. **Given** a role is chosen, **When** the user opens a record by a direct link that does not have that role, **Then** it opens as normal if they may open it; the lens never blocks a record. **Source**: FS-ROL-04 ("filter, not a wall") @ Functional Specification v1.5.
5. **Given** another user's draft interaction with a link in role X, **When** the user chooses role X, **Then** the draft is not listed; **and given** the user's own draft with that role, **Then** it is listed wherever that list already shows their drafts. **Source**: FS-INT-06, BRU-03 @ Functional Specification v1.5.
6. **Given** any role choice, **When** totals, counts or the empty state are shown, **Then** they are worked out only over records and links the user may open. **Source**: FS-ACC-03 @ Functional Specification v1.5; F-006 FR-029.

---

### User Story 3 - See a person's or organisation's activity through one role (Priority: P1)

On a person's page, the user sees "All contexts" and the two groups of role pills, and chooses a role to see only the linked activity where the person, or anyone else on it, held that role.

**Source**: FS-ROL-01 @ Functional Specification v1.5; owner concept screens, 7 Dec 2026 (design system §12.1 "Role lens pills").

**Why this priority**: The product owner judges the feature by this screen, and the record page is where users meet the lens first. **Source**: owner concept screens, 7 Dec 2026.

**Independent Test**: **Proposal**: open the answer key's multi-role people as each seeded user. Choose each pill and compare each section with the answer key. Then review screenshots at 1440×900 and 390×844 against the owner's concept.

**Acceptance Scenarios**:

1. **Given** a person page, **When** it opens, **Then** the lens shows "All contexts" and the groups "Internal role" and "External role", each with "Any" and one pill per role, and "All contexts" is chosen unless a role is already chosen (Story 1 scenario 7). **Source**: owner concept screens (design system §12.1); FS 9.3 @ Functional Specification v1.5; Q4 (decided, spec gate review 1).
2. **Given** a person page, **When** the user chooses a role, **Then** each linked-activity section on the page (the F-016 timeline, the linked commitments, issues, risks and documents lists, and any other section of the six record types that is on the base branch when the plan is approved) shows only records that have that role. **Source**: FS-ROL-01 @ Functional Specification v1.5; F-014 FR-003; F-016 FR-012; Q1 (decided, spec gate review 1).
3. **Given** an organisation page, **When** the user chooses a role, **Then** its linked-activity sections, worked out over its people and its units' people that the user may open, are filtered the same way; **and given** more than 300 such people, **Then** the page says the list is incomplete. **Source**: FS-ROL-01 @ Functional Specification v1.5; F-014 FR-004, A-06; F-016 FR-008.
4. **Given** a person page, **When** a role is chosen, **Then** the header, details, owners and "Roles seen" are not filtered: Roles seen still shows what F-014 FR-016 sets ("MUST count only links on artefacts that are not drafts and that the viewing user may open"). **Source**: FS-REG-04 @ Functional Specification v1.5; F-014 FR-016; **Proposal** (no source says whether Roles seen follows the lens).
5. **Given** a person page where another person held role X on a record on which this person held a different role, **When** the user chooses X, **Then** the record is listed, and the page says in one sentence "These are records where anyone held the chosen role, not only this person." The number listed may differ from the count Roles seen gives this person for X. **Source**: FS-DM-05 @ Functional Specification v1.5; spec gate review 1; **Proposal** for the wording.
6. **Given** a phone-width screen, **When** the pills do not fit on one line, **Then** every pill is still reachable and each chosen one is visible. **Source**: FS 9.7 @ Functional Specification v1.5; NFR-UX-06 @ Non-Functional Specification v1.5.
7. **Given** a list screen or list section of the six record types that has no role lens, **When** the hub's automated checks run, **Then** the check fails and names that list; **and given** every such list shows the lens, with or without its own role filter, **Then** the check passes. **Source**: FS-ROL-01 ("Every view"), FS 9.3 @ Functional Specification v1.5; Q1 (decided, spec gate review 1).
8. **Given** more than 100 records of one type match the chosen role in a linked section, **When** it is shown, **Then** the lens has been applied before the cut: the 100 shown all match, and the page says only the first 100 are shown. **Source**: F-014 FR-003; spec gate review 1; **Observed** limit in the F-014 code (A-01).

---

### User Story 4 - A role for every person before a record is confirmed (Priority: P1)

When people are linked to an interaction, each needs a role. A draft may be saved while roles are still being worked out, but it cannot be confirmed until every person has one. F-016 builds that rule and the form. This feature closes the one gap: a person on a draft whom its owner can no longer open.

**Source**: FS-ROL-02, FS-DM-02 @ Functional Specification v1.5; F-016 FR-015, FR-021.

**Why this priority**: Without a role on every link, the lens and Roles seen would silently miss records. **Source**: D2, FS-DM-01, FS-DM-05 @ Functional Specification v1.5.

**Independent Test**: **Proposal**: as the owner of each of the pack's draft interactions, try to confirm it through F-016's confirm route, and compare the outcome with the answer key.

**Acceptance Scenarios**:

1. **Given** a draft interaction with one person whose role is not chosen, **When** its owner tries to confirm it, **Then** it stays Draft, and the message says which rule is not met. **Source**: FS-ROL-02 acceptance @ Functional Specification v1.5; F-016 FR-021.
2. **Given** a draft where every link has a role, with at least one internal person link, and at least one external person link or a type set as "internal only", **When** its owner confirms it, **Then** it becomes Confirmed; **and given** every link has a role but either person condition is not met, **Then** it is refused and stays Draft. **Source**: FS-ROL-02, FS-DM-02 @ Functional Specification v1.5; F-016 FR-021.
3. **Given** a draft with a link that has no role, to a person its owner can no longer open, **When** the owner tries to confirm it, **Then** it stays Draft and the message neither names nor counts anyone hidden (for example "One or more people on this draft need a role or are no longer available to you"). **Source**: FS-ROL-02, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; spec gate review 1 (B7).
4. **Given** a draft, **When** it is saved with a link that has no role, **Then** it is saved; **and given** a confirmed interaction, **When** a change would leave a link with no role, **Then** it is refused and nothing changes. **Source**: FS-ROL-02, FS 9.8 @ Functional Specification v1.5; F-016 FR-019, FR-021; F-016 CR-F016-07 (`peopleWithoutRole`).
5. **Given** a confirmed interaction, **When** a user who may update it changes a person's role in F-016's form, **Then** the lens and Roles seen reflect the new role the next time they are shown. **Source**: FS-DM-04, FS-REG-04 @ Functional Specification v1.5; F-016 FR-019; F-014 FR-016.

---

### User Story 5 - A suggested role is marked until a person confirms it (Priority: P2)

When an interaction is captured, each person may arrive with a suggested role. The user sees the suggestion pre-filled and marked "AI suggested", and confirms it or picks another. The person's link has no role until they do.

**Source**: FS-ROL-03, FS-AIC-02, BRU-02 @ Functional Specification v1.5; baseline manifest decision 1.

**Why this priority**: Capture is faster with a suggestion, but the hub's rule is that a person approves every AI output. The suggestions themselves come from AI capture (F-020). **Source**: BRU-02, FS-AIC-01 @ Functional Specification v1.5; baseline manifest decision 1; Q3 (decided, spec gate review 1).

**Independent Test**: **Proposal**: open the pack's drafts that hold seeded pending suggestions in F-016's form; accept some, change others, remove others, and compare what is saved, its role source and each log outcome with the answer key. Then switch the role field's AI mode to Off and repeat.

**Acceptance Scenarios**:

1. **Given** a draft's person with a pending suggestion, **When** the role choice is shown in F-016's form, **Then** the role is pre-filled and marked "AI suggested", with an icon and words beside it, not by colour alone. **Source**: FS-ROL-03 acceptance, FS 9.5 ("AI label"), FS-AIC-02 @ Functional Specification v1.5; NFR-UX-04, NFR-AI-06 @ Non-Functional Specification v1.5.
2. **Given** a suggested role, **When** the user confirms it unchanged, **Then** the link is saved with the role and the role source "AI confirmed", and the "AI suggested" mark is gone. **Source**: FS 5.2 (`srih_link` role source: User, AI confirmed), FS-AIC-02 @ Functional Specification v1.5.
3. **Given** a suggested role, **When** the user picks another role, **Then** the link is saved with the user's role and the role source "User". **Source**: FS-ROL-03 ("the user confirms or changes it"), FS 5.2 @ Functional Specification v1.5; **Assumption** for the role source of a changed suggestion (A-03).
4. **Given** a pending suggestion, **When** the owner saves the draft without acting on it, **Then** the link still has no role and the suggestion stays pending; **and when** they try to confirm the interaction, **Then** it is refused as for a missing role (Story 4 scenario 1). **Source**: FS-ROL-02, BRU-02 @ Functional Specification v1.5; F-016 FR-021; **Proposal** that saving the draft is not confirming a suggestion.
5. **Given** each pending suggestion, **When** the user accepts it, picks another role or removes the person, **Then** its log entry records the outcome (accepted, edited or rejected), who acted and when. **Source**: FS-AIC-03, FS-AIG-04 @ Functional Specification v1.5.
6. **Given** the role field's AI mode is Off, or all AI is switched off, **When** a draft with a pending suggestion is shown, or a person is linked, **Then** no suggested role is shown and the user picks the role by hand as normal. **Source**: FS-AIG-01, FS-AIG-06 @ Functional Specification v1.5.

---

### User Story 6 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data the pack generator produces, with a known right answer, and the same data seeds the records mock.

**Source**: F-015 brief; SYN-PRN-04, SYN-KEY-01, SYN-SEED-01 @ Synthetic Data Specification v1.3; SIM-DAT-10 @ Integration Simulation Specification v1.5.

**Why this priority**: No test data is written by hand. Today every link in the records seed has role source "User" and there are too few links for the lens (A-01). Without the new pack cases, no other story can be tested. **Source**: F-015 brief; NFR-SEC-D07 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal**: build the pack twice from the same configuration, compare, run the pack checks, and confirm that every case in FR-018 has an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-018, each with an answer-key entry written before the item. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** two builds from the same configuration, **When** compared, **Then** they are identical, and the records seed matches the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3.
3. **Given** the extended pack, **When** the automated checks run, **Then** every person is invented and already in the cast, every item is marked as simulated data, and the Local pack counts still reconcile within 5%. **Source**: SYN-SAF-01, SYN-SAF-10, SYN-CHK-08 @ Synthetic Data Specification v1.3.
4. **Given** each record-store operation this feature adds, **When** its contract tests its five fault tests (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), its data class filter test and its request identifier test run against the records mock in simulated mode, **Then** they pass, and each screen and route this feature adds is reached by a test through the one start command. **Source**: SIM-MCK-05, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.4.0 P10.

---

### Edge Cases

- A record whose only link in the chosen role is a link the user may not open: the record is not listed for that role (FR-009). It still appears under "All contexts" if the user may open the record.
- A role is retired while a user has it chosen: the lens keeps it chosen and marks it "Retired" until the user clears it (**Proposal**).
- A role is renamed by the administrator: the lens shows the new name; the choice still holds, because it follows the role, not its name (**Proposal**).
- A record linked to no one (for example a document with no person link yet): it never matches a role, and it shows under "All contexts" (FS-DM-05).
- The client roles list is still open with the client (FS open item O2). The pack holds placeholder client roles, labelled as placeholders, so the client-role lens can be tested (A-04).
- A person is linked in two roles on one record and the user chooses one of them: the record is listed once, not twice (**Proposal**).
- The records mock is down, slow, throttled, returns bad data or a duplicate: the user is told plainly that the hub is busy or the save did not complete, and no change is lost (FR-016; IT-121).
- A draft has a pending suggestion and the AI mode is switched to Off before the user acts: the suggestion is not shown, and the user picks the role by hand (FR-015). The log entry keeps no outcome, because the user never saw or judged it; if the mode returns to Suggest while the link still has no role, it shows again (**Proposal**).
- A suggested role is on the wrong side or has since been retired: it is not shown or pre-filled, because F-016 FR-015 would not allow it; the user picks by hand and the entry keeps no outcome (**Proposal**).
- A draft person with no role, or with only a pending suggestion, never makes the draft match a role: there is no role on the link (FR-001).

## Requirements

### Functional Requirements

**The role lens rule**

- **FR-001**: A record of one of the six record types MUST match role X when at least one of its links that the viewing user may open holds role X. The match MUST be worked out from the links when the list is shown, and MUST NOT be stored on the person or on the record. A link the user may not open MUST NOT make a record match, even when the user may open the record. A link with no role, a pending suggestion included, MUST NOT make a record match. (src: FS-DM-05, FS-ROL-01, D2, BRU-01, FS 5.1 @ Functional Specification v1.5; F-005 RS-03; F-006 FR-029)
- **FR-002**: The lens MUST show two labelled groups, "Internal role" (client roles) and "External role" (stakeholder roles). Each group MUST offer "Any" and one pill per role, with one choice in each group. When a role is chosen in both, a record MUST match both. "All contexts" MUST set both groups to "Any" in one action. (src: FS-ROL-01 ("by stakeholder role and by client role"), FS-DM-01 @ Functional Specification v1.5; owner concept screens ("All contexts"); Q4, decided at spec gate review 1)
- **FR-003**: The roles offered MUST be the active roles of each side, in their configured order, so that a role the hub administrator adds can be chosen at once with no code release. A retired role that a link the user may open still holds MUST be offered after the active roles of its side, marked "Retired" (**Proposal**). The stakeholder roles in the default settings are Owner, Policy setter, Regulator and Customer / developer. The client roles list is open item O2 and is a setting. (src: FS 5.4, FS-REG-08 and its acceptance, FS-DM-06, BRU-09, FS 13 (O2) @ Functional Specification v1.5; F-014 FR-026)

**Where the lens appears**

- **FR-004**: The lens MUST show at the top of each of these (Q1, decided at spec gate review 1):
  - (a) the person record page, filtering every linked-activity section on the page that shows records of the six types: the F-016 timeline, the linked commitments, issues, risks and documents lists (F-014 FR-003), and any other such section on the base branch when the plan is approved;
  - (b) the organisation record page, as in (a), over the linked activity that F-014 FR-004 and F-016 FR-008 work out over its people and its units' people;
  - (c) every list screen and list section of the six record types on the base branch when the plan is approved. This includes F-016's list of removed interactions (F-016 FR-035) and the F-013 proving lists at `/framework/records/{table}` for the six types (today issue and commitment), which exist in simulated mode only.

  Home gets no lens pills in this feature (OI-F015-02). The header, details, owners and Roles seen of a record page MUST NOT be filtered by the lens (**Proposal**). While a role is chosen, a person's page MUST say "These are records where anyone held the chosen role, not only this person." (**Proposal** for the wording). The lens MUST be applied before any cut of a list: before the 100 records per type of a linked section, and before a list is split into pages. When an organisation page covers only the first 300 people, it MUST say that the list is incomplete, with or without a role chosen. The plan MUST list every surface in (a) to (c) by name. (src: FS-ROL-01, FS-DM-05, FS 9.3 ("A persistent role filter sits at the top of every list page"), FS 9.4 S4, S5 @ Functional Specification v1.5; owner concept screens, 7 Dec 2026, design system §12.1; F-010 FR-003; F-013 FR-011; F-014 FR-003, FR-004; F-016 FR-008, FR-035; spec gate review 1)
- **FR-005**: The lens MUST be one shared part that any list of the six record types can show without changing it. The hub MUST have an automated check that fails when a list screen or list section of the six record types has no role lens, the F-013 proving lists included. A list that shows the lens together with its own role filter MUST pass. So the lists added later carry the lens: commitments (F-021), issues and the positions library (F-022, FS-POS-08), risks (F-023), documents (F-024) and the accountability view (F-026) (Q1, decided at spec gate review 1). (src: FS-ROL-01 ("Every view"), FS-POS-08 ("Role filter works on the library"), FS 9.3 @ Functional Specification v1.5; `features.yml` F-021 to F-026 entries)
- **FR-006**: While a role is chosen, the page MUST state it in words above the results, together with the other active filters ("Showing records where someone was Regulator"). The chosen pill MUST be marked by more than colour. Totals and counts on a filtered list MUST be those of the filtered results. (src: FS 9.3, FS 9.5 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; F-013 FR-011)
- **FR-007**: A chosen role MUST stay chosen while the user moves between pages that show the lens, until they clear it on the lens or sign out. It MUST NOT be stored on any record and MUST NOT be seen by another user (Q4, decided at spec gate review 1). (src: FS 9.3 ("persistent") @ Functional Specification v1.5)
- **FR-008**: When a role is chosen and no record the user may open matches, the list MUST say so in one sentence and offer one action, "Show all contexts". (src: FS 9.5 ("Empty state") @ Functional Specification v1.5)
- **FR-022**: Where a list also has its own role filter (the timeline, F-016 FR-012; the risk register, F-023 FR-017), the lens and that filter MUST both apply: a record is shown only if it passes both. The list's own "clear all" MUST clear that list's filters and leave the lens set. The lens MUST be cleared only on the lens ("All contexts", or "Any" in a group), and by signing out. The "Show all contexts" action of FR-008 is the lens's own "All contexts", offered where the list is empty. (src: FS-ROL-01, FS-ROL-04 @ Functional Specification v1.5; F-016 FR-012; F-023 FR-017; spec gate review 1 (B3))

  **Reviewer note**: the feedback says the lens is cleared only from the lens pills. FR-008's empty-state action is kept, as the same "All contexts" action, because FS 9.5 asks an empty state to offer one action. Say if it should be removed.

**A filter, not a wall**

- **FR-009**: The lens MUST only narrow what the user may already see. "All contexts" MUST give exactly the list the user sees without the lens. The lens MUST NOT add a record, MUST NOT block opening a record by a direct link, and MUST NOT change any access right. Ring-fencing and sensitivity alone decide what a user may open. Another user's drafts MUST NOT appear under any role. The user's own drafts MUST appear only where that list already shows them. (src: FS-ROL-04 and its acceptance, FS-ACC-03, FS-ACC-04, FS-INT-06, BRU-03 @ Functional Specification v1.5)
- **FR-010**: Every result, total, role offered and empty state of the lens MUST be worked out only over records and links the user may open. Nothing MUST show, name or count a record or link the user may not open, including through the difference between a filtered and an unfiltered list. Every surface that shows the lens MUST be added to the ring-fencing test pack and to the app canary sweep. (src: FS section 4, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-027, FR-029)

**A role on every link before a record is confirmed**

F-016 owns the confirm rule (F-016 FR-021), the side and retired-role rule (F-016 FR-015) and the role-per-person form. This feature does not repeat those rules. FR-011 to FR-013 say how it relies on them and what it adds (Q2, decided at spec gate review 1).

- **FR-011**: A draft's link MAY have no role (F-016's `peopleWithoutRole`, CR-F016-07). A confirmed record's link MUST NOT. Which role a link may hold is decided by F-016 FR-015; this feature adds no second side or retired-role rule. (src: FS-ROL-02, FS-DM-01 @ Functional Specification v1.5; F-016 FR-015, FR-019, FR-021)
- **FR-012**: A confirm MUST succeed only when every link on the draft has a role and F-016 FR-021's conditions on internal and external persons hold (FS-DM-02). This feature adds one case to F-016's rule: when a link with no role is to a person the owner can no longer open, the confirm MUST be refused and MUST change nothing, with a message that names and counts nobody hidden (for example "One or more people on this draft need a role or are no longer available to you"). This closes the open item in F-016's implementation notes ("A draft link with no role that the owner can no longer read would not stop a confirm"). How the hub learns of such a link without showing it is OI-F015-04. (src: FS-ROL-02 and its acceptance, FS-DM-02, FS-INT-06, FS-ACC-03, FS-ACC-04, FS 9.8 @ Functional Specification v1.5; NFR-UX-10 @ Non-Functional Specification v1.5; F-016 FR-021; spec gate review 1 (B2, B7))
- **FR-013**: The user chooses a role for each person, and changes it, in the form of the feature that owns the record: for interactions, F-016's form (F-016 FR-013, FR-015, FR-019). Capture review (F-018) and the other record types' forms (F-021 to F-024) belong to their own features. This feature builds no second role form and no new route that creates a link. It adds to F-016's form only the suggested role of FR-014. (src: FS-DM-04, FS 9.4 S2, S6 @ Functional Specification v1.5; F-016 FR-013, FR-015, FR-019; spec gate review 1)

**Suggested roles**

- **FR-014**: A suggested role MUST be held as a pending AI Suggestion log entry. The person's link MUST have no role until a person confirms the suggestion or picks another role. While the entry is pending, the role choice MUST show the suggestion pre-filled and marked "AI suggested", with the AI tag and icon beside the value. Confirming it MUST be an action on that person's role; saving the draft for any other reason MUST leave it pending (**Proposal**). A suggestion MUST be shown only to a user who may open both the draft and that link. A role confirmed unchanged MUST be saved with role source "AI confirmed". A role the user changed MUST be saved with role source "User" (A-03). When the user acts, the entry MUST record the outcome (accepted, edited, or rejected when the person is removed), who acted and when. F-020 creates the entries. No AI runs in this feature: in its tests the entries are in the records seed, holding the role the answer key records for that person (the answer key itself is not loaded). Auto mode is not built (decision 1). (src: FS-ROL-03 and its acceptance, FS-AIC-02, FS-AIC-03, FS-AIG-03, FS-AIG-04, BRU-02, FS 5.2 (`srih_link` role source; `srih_aisuggestion`), FS 9.5 ("AI label") @ Functional Specification v1.5; NFR-AI-06 @ Non-Functional Specification v1.5; SYN-KEY-02 @ Synthetic Data Specification v1.3; baseline manifest decision 1; spec gate review 1 (B5))
- **FR-015**: When the role field's AI mode is Off, or all AI is switched off, no suggested role MUST be shown, an entry already pending included, and the user MUST pick the role by hand as normal. The mode and the switch are those F-019 holds for the captured field "roles". (src: FS-AIG-01, FS-AIG-06 @ Functional Specification v1.5; F-019 AI field modes; spec gate review 1 (B6))

**Messages, mocks and tests**

- **FR-016**: Every message this feature shows MUST say what happened and what to do next, in plain English. When the record store is busy or unavailable, the user MUST be told so and no change MUST be lost. Dates MUST be shown as "27 Nov 2026" in Canberra time. The word "scope" MUST NOT be shown to users, and "role" is used, not "persona". (src: NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5; FS 9.5, FS 9.6 @ Functional Specification v1.5)
- **FR-017**: Every record-store operation this feature adds MUST be offered by the records mock with its copy of the access rules. Each MUST have contract tests, a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), a data class filter test (the test fails if the mock receives a field whose data class it is not approved to receive) and a request identifier test (one identifier from the web app through to the mock's request log). Each MUST give the same contract-test result in simulated and sandbox mode. Every screen and route this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it. Every route that returns records MUST also be run by the access probe. (src: SIM-MCK-05, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.4.0 P10)

**Synthetic data pack and answer key**

- **FR-018**: The pack generator MUST be extended so the Local pack holds at least one of each case below, generated by script, never by hand:
  1. links in every stakeholder role on each of the six record types. Over the stakeholder-role links on records created by this feature's seed step, and no others, the roles MUST follow the SYN 9.3 split (Policy setter 35%, Customer / developer 30%, Owner 15%, Regulator 20%) "within 5%" (SYN-CHK-08), read as relative: 33.25% to 36.75%, 28.5% to 31.5%, 14.25% to 15.75% and 19% to 21%;
  2. at least 6 meetings in which one person holds two roles (SYN 5.2, SYN 12.2), and one meeting covering three roles (SYN 6.2 B6). People with two or more roles across their history: SYN 5.2 sets at least 30 in the Pilot pack. The Local pack holds at least 4, the same share of its 40 people (**Proposal**);
  3. links in client roles on internal people, in at least two client roles. These are placeholder roles, labelled as placeholders until O2 is decided (A-04);
  4. a link holding a retired role, on a record the test user may open;
  5. for one role, records in both scopes (Network, Retail-facing) and at each sensitivity level, including a Retail-facing record with a canary phrase and a role link, and a record the test user may open whose only link in that role is one they may not open;
  6. draft interactions owned by a seeded user: one with a person whose role is not chosen; one with every role set and F-016 FR-021's person conditions met; one with every role set and no external person, of a type that is not "internal only"; one with a pending suggestion; one with a link with no role to a person the owner may not open (seed only), all its other conditions met; and another seeded user's draft holding a role;
  7. drafts standing for captured interactions, with a pending AI Suggestion log entry for each person, holding the answer key's role per person. They MUST include "two roles in one email" (SYN 9.6 hard cases; SYN 10.2), and cases the test confirms unchanged, changes and removes;
  8. a person who held one role on a record on which another person held the chosen role, so that the number the lens lists differs from the count Roles seen gives that person;
  9. a record linked to no person;
  10. for one role, a person whose linked records of one type include some with the role and some without.

  A case that the pack already holds (for example from F-016's seed step) MUST be reused, with a new answer-key entry, instead of adding an item. The 100-record and 300-people limits are larger than the Local pack; tests of them make their rows by the generator at test time, outside the pack. Items that earlier features' tests rely on MUST NOT be changed or removed. (src: F-015 brief; SYN 4.2, SYN 5.2 ("At least 30 people play two or more roles ... At least 6 play two roles in the same meeting"), SYN 6.2 (B6 "One meeting, three roles"), SYN 9.3, SYN 9.6 ("Hard cases for AI capture ... two roles"; canaries), SYN 10.2, SYN 12.1 steps 3 and 5, SYN 12.2 (FS-ROL row) @ Synthetic Data Specification v1.3; SIM 6.3, SIM 8 steps 3 and 5, SIM-DAT-06, SIM-DAT-08 @ Integration Simulation Specification v1.5)
- **FR-019**: For each case of FR-018 and each seeded user who tests it, the answer key MUST record the following before the item is generated:
  - the expected results of each surface in FR-004 for each stakeholder role, each client role, one pair, and "All contexts";
  - the roles offered;
  - the outcome of each confirm attempt and the rule or message each refusal gives, with, for the hidden-person draft, the names and counts that MUST NOT appear;
  - the saved role, role source and log outcome after each suggestion is confirmed, changed or removed, and what is shown with the AI mode Off;
  - for FR-018 item 8, both numbers: the records the lens lists and the count Roles seen gives;
  - the backends each item is seeded into (SYS-006), with the expected result of each connector test that uses it.

  The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-020**: The seeds built from the extended pack MUST carry each item's scope, sensitivity, responsible person and who may see it. They MUST record the pack version, keep dates as offsets from T, and match the pack's items and counts. Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%, so the pack holds at most 157 interactions after this feature's seed step. If the cases do not fit, the plan stops and raises it. (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1 @ Synthetic Data Specification v1.3)
- **FR-021**: Every person in the extended pack MUST be invented and already in the cast. No government, financial or health identifier MUST appear. Every item MUST be marked as simulated data. Any invented value the coding agent writes into the generator's configuration (for example a placeholder client role name) MUST be written under WVR-002 and recorded in the writing audit. A record that fails a check MUST be fixed by changing the generator or its configuration and regenerating. Each generation MUST be logged. (src: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decisions 4 and 5; WVR-002 @ governance/decisions)

### Non-Functional Requirements

- **NFR-001**: A list or record page with a role chosen or cleared MUST load within 3 seconds for 95% of requests. Measurement is deferred under **WVR-PERF-01** (owner decision 7 Dec 2026; the record is pending, and the owner places it before G5): long speed runs are not done in this feature but in the single end-to-end performance pass before F-036. The load test at 200 concurrent users and year-3 volumes is F-036's. (src: NFR-PERF-02, NFR-PERF-01, NFR-PERF-09 @ Non-Functional Specification v1.5; WVR-PERF-01, record pending)
- **NFR-002**: The lens and the role choice MUST meet WCAG 2.1 level AA. Every pill and choice MUST work by keyboard with a visible focus indicator. The chosen pill and the "AI suggested" mark MUST be announced to screen readers, and colour MUST never be the only signal. The responsive rules of FS 9.7 MUST be followed, and text MUST be plain English at about a Year 8 reading level. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real record store enforces the rules. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5)

### Key Entities

- **Link**: joins one person to one record of the six types: person, record, link type, role, role source (User, AI confirmed), link date, scope and sensitivity (the stricter of its record and its person). Existing (F-005); no new field. **Source**: FS 5.2 @ Functional Specification v1.5; F-005 RS-03.
- **Role**: a configurable role: name, side (Stakeholder, Client), description, active, order. Existing (F-005; F-014 FR-026). **Source**: FS 5.2 @ Functional Specification v1.5.
- **Role lens choice**: one choice per group ("Any" or one role) made by one user. Kept for the signed-in session only and never stored on a record (FR-007). New, not a record.
- **Suggested role**: a role proposed for one person on one captured record, held as a pending AI Suggestion log entry (FS 5.2 `srih_aisuggestion`, existing from F-005) and marked "AI suggested" until confirmed or changed. The entry then records the outcome. **Source**: FS-ROL-03, FS-AIC-02, FS-AIC-03 @ Functional Specification v1.5.
- **Role lens answer-key entry**: the expected results of FR-019 for one case and one seeded user. Test-only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of the answer key's role choices, for every seeded user and every surface in FR-004, the results equal the answer key: 0 records listed that have no link in the chosen role that the user may open, and, within the limits of FR-004 (100 records per type in a linked section; the first 300 people of an organisation), 0 such records missing. 100% of cut lists say so. (src: FR-001 to FR-004, FR-022)
- **SC-002**: In 100% of cases, "All contexts" gives exactly the list without the lens. 0 records or links the user may not open appear in any lens result, total, role offered or empty state. The canary sweep finds 0 canaries outside their scope with any role chosen. 100% of direct links open whatever role is chosen. (src: FR-009, FR-010; IT-30)
- **SC-003**: On F-016's confirm route (`confirmInteraction`): 0 drafts move to Confirmed while a link has no role (a link with a pending suggestion, or to a person the owner may not open, included) or while F-016 FR-021's internal and external person conditions do not hold; 100% of the pack's drafts that have a role on every link and meet those conditions confirm; 0 refusals name or count a hidden person; 0 confirmed records hold a link with no role. (src: FR-011, FR-012)
- **SC-004**: 100% of pending suggestions show pre-filled and marked "AI suggested" while the AI mode allows. 0 links get a role from a suggestion the user did not act on. The role source after each confirm or change equals the answer key in 100% of cases. 100% of the suggestions a user acts on have their outcome recorded. With the role field's AI mode Off, 0 suggestions are shown. (src: FR-014, FR-015)
- **SC-005**: 100% of the list screens and list sections of the six record types on the base branch, the F-013 proving lists included, show the lens. A test proves that the automated check fails for a list of those types with no lens, and passes a list that has the lens and its own role filter. (src: FR-004, FR-005, FR-022)
- **SC-006**: A role the hub administrator adds can be chosen in the lens with 0 releases. Records whose links hold a retired role are still found by choosing it. (src: FR-003)
- **SC-007**: The product owner reviews screenshots of the person page at 1440×900 and 390×844, with the lens and with one role chosen, against the concept screen (design system §12.1), and records acceptance before G5. (src: FR-004; owner concept screens, 7 Dec 2026)
- **SC-008**: 100% of the cases in FR-018 are in the pack, each with an answer-key entry. The stakeholder role split of FR-018 item 1 is within 5% (relative) of SYN 9.3. Two builds are identical. The Local pack counts reconcile within 5%. All pack safety checks pass. (src: FR-018 to FR-021)
- **SC-009**: 100% of the record-store operations this feature adds pass their contract, five fault, data class filter and request identifier tests in simulated mode. Every route it adds is reached through the one start command. (src: FR-017)

## Assumptions

- **A-01 — Existing parts reused (Observed)**: read in this session.
  - The link already requires a person, a record, a role and a role source on create, and its role source is "user" or "ai-confirmed" (`packages/canonical-model/schemas/link.schema.json`). A link takes the stricter scope and sensitivity of its record and its person (`packages/canonical-model/table-rules.ts`, RS-03).
  - The role table holds side, active and order. The records seed (`data/synthetic/seeds/sys-006.json`, pack 2.10.0) holds 4 active stakeholder roles, 1 placeholder client role ("Distributor") and 1 retired stakeholder role. All its links have role source "user", and it holds 150 interactions, some of them drafts. F-016 adds links, so the number of links is read at build time.
  - The person page already shows linked commitments, issues, risks and documents (`apps/web/src/features/register/LinkedRecordsSection.tsx`). Each list is cut at 100 records per type, and an organisation page covers at most 300 people and says so (`services/bff/src/register/linked-records.ts`).
  - Roles seen today counts only links on confirmed interactions (`services/bff/src/register/roles-seen.ts`; OI-F015-03).
  - The page area (F-010 FR-003) and the list filter bar (F-013 FR-011) keep a place for the role filter.
  - The only list screens of the six types on this branch are the F-013 proving lists for issues and commitments, in simulated mode.
  - F-019 holds an AI mode for the captured field "roles" and the switch for all AI (`services/bff/src/assistant/ai-enabled-fields.ts`). The AI Suggestion table has a target record, a field, a suggested value and an outcome (`ai-suggestion.schema.json`).

  (src: files read in this session)
- **A-02 — Owner screen patterns**: the role lens pills on the record page follow the product owner's concept screens of 7 Dec 2026 ("All contexts", then one pill per role), laid out in the two groups of FR-002. They are recorded in the F-051 design system (§12.1), which is on branch `sdd/F-051` and not yet merged. The plan builds on F-051's finished work for these screens. Its §10 says "role filter pills arrive with F-015" on Home; spec gate review 1 moved them (OI-F015-02). (src: owner concept screens, 7 Dec 2026; `design/design-system.md` @ `sdd/F-051`)
- **A-03 — Role source of a changed suggestion**: FS 5.2 lists two role sources, User and AI confirmed. A suggestion the user confirms unchanged is "AI confirmed". A suggestion the user replaces with another role is "User", because the person chose it. (src: FS 5.2, FS-ROL-03 @ Functional Specification v1.5)
- **A-04 — Client roles are placeholders**: the client roles list is open item O2 ("Client roles [Confirm with Evoenergy]"). The pack's client roles are placeholders, labelled as such, and the real list is a setting. (src: FS 5.4, FS 13 (O2) @ Functional Specification v1.5)
- **A-05 — Local pack**: this feature extends the Local pack (SYN 9.1), the only pack built so far. Pilot pack volumes (5,000 links with roles, SYN 9.2) are not part of this feature. (src: SYN 9.1, SYN 9.2 @ Synthetic Data Specification v1.3)

## Dependencies

**F-016 is a hard dependency. F-015's plan starts only after F-016 is merged into the base branch. The coordinator holds this feature at the spec gate until then.** The F-016 text cited here was read from branch `sdd/F-016` at `b028927` and may still change before it merges.

| Feature | What F-015 needs from it | State |
|---|---|---|
| F-005 Record store connector and data model | Link with role and role source; role table; RS-03 link scope; AI Suggestion table; CON-08; records mock and seed | Merged |
| F-006 Access model | Scope and sensitivity rules; totals over visible records; ring-fencing test pack | Merged |
| F-010 Web app shell | Place for the role filter chip in the page area | Merged |
| F-013 Record screens framework | List, filter bar (place for the role filter), record page building blocks; the one start command | Merged |
| F-014 Stakeholder register | Person and organisation pages and their linked-activity lists; Roles seen; role administration behaviour (FR-026) | Merged |
| F-048 Local data pack | The generator, cast and reconciliation this feature extends | Merged |
| F-016 Interaction history | The confirm route and rule (FR-021), the side and retired-role rule (FR-015), the interaction form (FR-013, FR-019), draft links with no role (CR-F016-07), the timeline and its role filter (FR-012) | In progress. **Must merge before F-015 is planned** |
| F-019 Assistant connector and AI controls | The AI mode for the captured field "roles" and the switch for all AI | Merged |
| F-023 Risk and escalation register | Its register's own role filter (FR-017), which the lens combines with (FR-022) | In progress; not required first |
| F-051 Design system families | Role lens pill pattern (§12.1) | Not merged; the plan builds on its finished branch (A-02) |

Features that build on this one: F-018 (role choice in capture review), F-020 (creates the pending suggestions of FR-014), F-021 to F-024 and F-026 (their lists show the lens, FR-005), F-027 (role-based reporting), F-030 (briefing role filter).

### Open items

| ID | Item | Owner | When |
|---|---|---|---|
| OI-F015-01 | `features.yml` makes F-015 depend on F-014 only. Add F-016. This spec does not edit that file | Product owner | Before the plan starts |
| OI-F015-02 | The first feature that fills a six-type Home card adds the lens pills to Home and makes its cards obey them (owner, after F-051 merges). See the Reviewer note on Q5 | Product owner | After F-051 merges |
| OI-F015-03 | F-014 FR-016 counts links on artefacts that are not drafts; the code counts only links on confirmed interactions. Links on commitments, issues, risks and documents do not show in Roles seen. Not widened here | Product owner | Not decided; not needed for this feature |
| OI-F015-04 | FR-012 needs the hub to know of a role-less link its owner cannot open. F-016's notes say this needs a service identity or a record-store rule, and neither is approved. The plan chooses one, with an ADR and a G3 change request; if neither is approved, the plan stops | Architect and security lead | G3 |

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | FR-014: a suggested role is never saved without a person confirming it |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-017 (simulated in this build; sandbox run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-021 |
| 5 — Names screened against a test list only | FR-021: people come only from the cast; no new person names |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting; client roles are settings (A-04) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-ROL-01 | Functional Specification v1.5 | Covered in part | FR-001 to FR-008, FR-022; Story 1 sc. 1 to 10; Story 3 sc. 1 to 5, 7, 8; SC-001, SC-005 | Lists not yet on the base branch carry the lens with their features (FR-005): F-021, F-022, F-023, F-024, F-026 (Q1) |
| FS-ROL-02 | Functional Specification v1.5 | Covered in part | FR-011, FR-012; Story 4 sc. 1 to 4; Story 5 sc. 4; SC-003 | The confirm rule itself, its button and form: F-016 FR-021 (Q2) |
| FS-ROL-03 | Functional Specification v1.5 | Covered in part | FR-014, FR-015; Story 5 sc. 1 to 6; SC-004 | Making the suggestion and its log entry: F-020 (FS-AIC-01) (Q3) |
| FS-ROL-04 | Functional Specification v1.5 | Covered | FR-009, FR-010, FR-022; Story 2 sc. 1 to 6; Story 1 sc. 10; SC-002 | - |
| FS-DM-01 | Functional Specification v1.5 | Out of scope | FR-002 and FR-011 rely on it | The side rule: F-016 FR-015 |
| FS-DM-02 | Functional Specification v1.5 | Covered in part | FR-012; Story 4 sc. 2; SC-003 | The rule itself: F-016 FR-021 |
| FS-DM-03 | Functional Specification v1.5 | Covered in part | FR-001; Story 1 sc. 4 (the lens finds a record by either role) | Saving two roles: F-016 FR-015 |
| FS-DM-04 | Functional Specification v1.5 | Covered in part | FR-001, FR-013; Story 4 sc. 5 | Creating and changing links: F-016 FR-015, FR-019 |
| FS-DM-05 | Functional Specification v1.5 | Covered | FR-001; Story 1 sc. 1 | Role-seen filter on the stakeholder list: F-014 FR-017 (merged) |
| FS-DM-06 | Functional Specification v1.5 | Covered | FR-003; Story 1 sc. 8; SC-006 | - |
| FS-POS-08 | Functional Specification v1.5 | Out of scope | FR-005 makes the library carry the lens | Positions library and its links: F-022 |
| FS 9.3 (role filter) | Functional Specification v1.5 | Covered | FR-004, FR-006, FR-007; Story 1 sc. 5, 7 | - |
| FS 9.4 S1 | Functional Specification v1.5 | Out of scope | - | Lens pills on Home: the first feature that fills a six-type Home card (OI-F015-02) |
| FS 9.4 S4, S5 | Functional Specification v1.5 | Covered in part | FR-004; Story 3 sc. 1 to 4 | Other parts of these screens: F-014, F-016, F-051, F-025, F-030 |
| FS 9.4 S2, S6 | Functional Specification v1.5 | Covered in part | FR-014 (the suggested role in S6's form); Story 5 sc. 1 | The forms: F-018 (S2), F-016 (S6) |
| FS 9.5, 9.6, 9.7, 9.8 | Functional Specification v1.5 | Covered | FR-006, FR-008, FR-012, FR-014, FR-016; NFR-002; Story 4 sc. 4 | - |
| FS 5.1, FS 5.2 | Functional Specification v1.5 | Covered | Key Entities; FR-001, FR-014 | Tables themselves: F-005 |
| FS 5.4, FS 13 (O2) | Functional Specification v1.5 | Covered | FR-003; A-04 | The real client roles list: the client (O2) |
| FS-REG-04 | Functional Specification v1.5 | Out of scope | Story 3 sc. 4 (Roles seen is not filtered) | Roles seen itself: F-014 (merged) |
| FS-REG-08, BRU-09 | Functional Specification v1.5 | Covered in part | FR-003; Story 1 sc. 8; SC-006 | Admin screens: F-034. Not offering a retired role for a new link: F-016 FR-015 |
| FS-INT-06, BRU-03 | Functional Specification v1.5 | Covered in part | FR-009, FR-012; Story 2 sc. 5; Story 4 sc. 1 to 3 | Drafts themselves: F-016 |
| FS-AIC-02, FS-AIC-03 | Functional Specification v1.5 | Covered in part | FR-014 (role field only); Story 5 sc. 1, 2, 5 | Other proposed fields and the log itself: F-020 |
| FS-AIC-01 | Functional Specification v1.5 | Out of scope | Cited for Q3 only | AI capture: F-020 |
| FS-AIG-01, FS-AIG-06 | Functional Specification v1.5 | Covered in part | FR-015; Story 5 sc. 6 | The settings screens: F-034 |
| FS-AIG-03, FS-AIG-04 | Functional Specification v1.5 | Covered in part | FR-014 (role suggestions labelled; outcome recorded) | Other AI outputs: F-020, F-028, F-030 |
| BRU-01, BRU-02, D2 | Functional Specification v1.5 | Covered | FR-001, FR-014 | - |
| FS section 4, FS-ACC-03, FS-ACC-04 | Functional Specification v1.5 | Covered in part | FR-009, FR-010; Story 2; SC-002 | The access model itself: F-006 |
| FS 12 (BR-32 row; FR-55 note) | Functional Specification v1.5 | Covered | Story 1 (cited for priority; met through FS-ROL-01 to 03, FS-DM-01) | - |
| NFR-PERF-02 | Non-Functional Specification v1.5 | Covered in part | NFR-001 (the target) | Measurement: the end-to-end pass before F-036 (WVR-PERF-01, record pending) |
| NFR-PERF-01, NFR-PERF-09 | Non-Functional Specification v1.5 | Out of scope | - | Load at 200 users and year-3 volumes: F-036 |
| NFR-UX-01, 04, 05, 06, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-006, FR-012, FR-016 | Independent audit: F-036 |
| NFR-AI-06 | Non-Functional Specification v1.5 | Covered in part | FR-014 (role suggestions labelled) | Sources of the suggestion: F-020 |
| NFR-AI-11, NFR-AI-12 | Non-Functional Specification v1.5 | Out of scope | Governance flags (AI row) | Approval of the AI service that suggests roles: F-020 and its approvals |
| NFR-DAT-01 | Non-Functional Specification v1.5 | Covered in part | FR-014 (who acted on a suggestion and when); Story 5 sc. 5 | Change history of a role change: F-016 FR-019. Audit retention: F-006, F-008 |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-010; SC-002 | Re-run at every release: F-036 |
| NFR-SEC-D07, NFR-INT-09, 10, 11 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-017 | - |
| SIM 6.3, SIM 8 steps 3 and 5 | Integration Simulation Specification v1.5 | Covered in part | FR-018 items 2, 7 | Showcase step 3 end to end: F-018, F-020 |
| SIM-MCK-05, 10, 12, 15, 16; SIM-CON-08 | Integration Simulation Specification v1.5 | Covered | FR-017; Story 6 sc. 4; SC-009 | - |
| SIM 3.2 | Integration Simulation Specification v1.5 | Covered | Integration touchpoints (CON-08 acts as the signed-in user) | - |
| FS 2.2 | Functional Specification v1.5 | Covered in part | Actors and access; FR-009; Story 2 sc. 1 | The rights themselves: F-006; update rights on interactions: F-016 FR-014 |
| Constitution P10 | Constitution 1.4.0 | Covered | FR-017; Story 6 sc. 4 | - |
| SIM-DAT-01 to 03, 06, 08, 10 | Integration Simulation Specification v1.5 | Covered | FR-018, FR-021; Story 6 | - |
| IT-30, IT-109, IT-115, IT-121 | Integration Simulation Specification v1.5 | Covered | FR-010, FR-016, FR-017; Story 1 sc. 9; Story 2 sc. 3; Story 6 sc. 4; SC-002, SC-009 | Sandbox runs: a person |
| SYN 4.2, SYN 5.2, SYN 6.2 (B6), SYN 9.3, SYN 9.6, SYN 10.2 | Synthetic Data Specification v1.3 | Covered in part | FR-018 items 1, 2, 5, 7 | The Pilot pack figure of 30 multi-role people: not in this feature (A-05) |
| SYN 12.1 steps 3, 5; SYN 12.2 (FS-ROL row) | Synthetic Data Specification v1.3 | Covered | FR-018, FR-019 | - |
| SYN 9.1, SYN 9.2 | Synthetic Data Specification v1.3 | Covered in part | FR-020 (Local counts) | Pilot pack volumes: not in this feature (A-05) |
| SYN-KEY-01, 02, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-019; FR-014 (role per person as the test suggestion) | - |
| SYN 10.3 (role suggestion ≥ 80%) | Synthetic Data Specification v1.3 | Out of scope | - | Scoring AI suggestions: F-020 |
| SYN-PRN-04, SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-019, FR-020 | - |
| SYN-SEED-01 to 04; SYN-CHK-08, 15, 16; SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-020 | - |
| SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-021 | Client clearance of names: F-036 (decision 5) |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager, Relationship owner, S&E lead, Approver, Data steward, Executive | Use the lens on every surface they can already open. **Source**: FS 2.2; FS-ROL-04 | Their scopes and clearance; the lens adds none |
| Owner of a draft interaction | Acts on suggested roles (FR-014) and confirms the draft once every person has a role (FR-012). **Source**: FS-INT-06 | Their scopes and clearance |
| A user who may update a record | Chooses and changes a person's role on it in that record's own form (FR-013). **Source**: FS 2.2, FS-DM-04; F-016 FR-014 | Their scopes and clearance |
| Hub administrator | Adds and retires roles, which the lens and the role choice follow (FR-003); sets the role field's AI mode (FR-015); no business records by default. **Source**: FS 2.2, FS-REG-08, FS-AIG-01 | Configuration only |
| Compliance reviewer, UST support administrator | No business records in this feature. **Source**: FS 2.2 | None |
| Synthetic-data maintainer and tests | Rebuild the pack, seeds and answer key; play the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Link: person, record, role, role source, link date | general (F-005 schema) | Existing | Yes: the role a named person played |
| Role: name, side, active, order | general, hub-wide reference (F-005) | Existing | No |
| Role lens choice (session only, never stored on a record) | general | New, not a record | No |
| Suggested role in a pending AI Suggestion log entry (not on the link) | general-personal: an inference about a named person | Existing table, new use | Yes |
| Suggested-role outcome, who acted and when | As F-005 sets for `srih_aisuggestion` | Existing table, new use | Yes |
| Role lens answer-key entries | general; test-only | New | References invented people |

No opinion field is shown or added. The lens shows only records the user may already open (DC-05). (src: Data Classification and Privacy Standard v2.4.0; F-005)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user | Records of the six types and their links, filtered by role; roles; pending suggestions and their outcomes; the role set on a link when a suggestion is confirmed or changed (through F-016's update); F-016's confirm with the added case of FR-012 | general, general-personal, opinion (interaction fields already read by F-014 and F-016; no new opinion field) | Catalogue release F; simulated only in this build |

No AI service is called by this feature. AI capture (F-020) calls the assistant (CON-11) to make role suggestions. **Source**: integration-catalogue.yaml v2.7.0 (SYS-006, acts as the signed-in user); SIM 3.2 @ Integration Simulation Specification v1.5.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02 | A filtered page loads within 3 s for 95% (NFR-001) |
| NFR-PERF-01, NFR-PERF-09 | Load at 200 users and year-3 volumes: F-036 |
| NFR-UX-01, 04, 05, 06, 09, 10 | Accessible pills, role choice and messages |
| NFR-AI-06 | A suggested role is labelled |
| NFR-AI-11, NFR-AI-12 | Approval of the AI service that makes suggestions (F-020) |
| NFR-DAT-01 | Who acted on a suggestion, and when, is recorded |
| NFR-RF-01 | The ring fence holds on every surface with the lens |
| NFR-SEC-D07, NFR-INT-09, 10, 11 | Synthetic data; mocks with no tenant; evidence from real services |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The lens on record pages and every list of the six record types, the suggested role in the interaction form, and the refusal messages. Ring-fencing and residency assessment (D14) before G3; each surface added to the ring-fencing test pack and canary sweep (FR-010) |
| Scores, ranks, profiles or records opinion about a person | Yes | No score, rank or opinion is added. The lens groups records by the role a named person played, and a suggested role is an inference about a named person. The privacy and automated-decision assessment (D12) confirms or rules out that this is profiling (REG-004 is To confirm) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08. The CON-08 connector specification and the records mock specification (D11) are updated for any operation this feature adds |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-006 is `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Nothing is sent |
| Adds an AI behaviour, source or agent | Yes | The feature shows AI-suggested roles and records their outcome (FR-014). No AI runs in this feature: the suggestions come from F-020, and in tests from the answer key. Triggers: review E09 before G3; the AI approvals NFR-AI-11 and NFR-AI-12 for the AI service that makes the suggestions (F-020). The coding agent also writes generator configuration under WVR-002 (FR-021) |
| Adds a licence, service or usage charge | No | No new licence or service. Links and roles are already in the record store (F-005). The cost model (D13) states this as zero, with the reason |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (ring fence on new surfaces), REG-003 (data about people: role history), REG-004 (AI suggestion about a person; To confirm), REG-008 (accessibility). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts from F-005, F-006, F-010, F-013, F-014 and F-048 are reused; the records seed lacks the role lens cases | Tech lead | G3 |
| A-02 | Assumption, accepted at spec gate review 1 | Record page pills follow the owner's concept screens, recorded in the F-051 design system | Product owner | Done |
| A-03 | Assumption, accepted at spec gate review 1 | A suggestion the user changes is saved with role source "User" | Product owner | Done |
| A-04 | Assumption, accepted at spec gate review 1 | Client roles in the pack are labelled placeholders until O2 is decided | Product owner | Done |
| A-05 | Assumption, accepted at spec gate review 1 | The Local pack is extended; Pilot pack volumes are not part of this feature | Product owner | Done |
| P-01 | Proposal, accepted at spec gate review 1 | Retired roles held by links are offered in the lens, after the active roles, marked "Retired" (FR-003) | Product owner | Done |
| P-02 | Proposal, accepted at spec gate review 1 | The record page header, details, owners and Roles seen are not filtered by the lens (FR-004) | Product owner | Done |
| P-03 | Proposal | At least 4 multi-role people in the Local pack (FR-018 item 2). The role split is no longer a proposal: it is SYN-CHK-08 as written | Product owner | G2 |
| P-04 | Decided: WVR-PERF-01 (record pending) | NFR-001 is measured in the end-to-end performance pass before F-036 | Product owner | Record before G5 |
| P-05 | Proposal | Saving a draft does not confirm a suggestion; the user acts on that person's role (FR-014) | Product owner | G2 |
| P-06 | Proposal | A suggestion that is never shown (AI mode Off; a role no longer allowed) keeps no outcome in the log (Edge Cases) | Product owner | G2 |
| P-07 | Proposal | A pick list inside a form is not a "list section", so it needs no lens (Terms) | Product owner | G2 |
| P-08 | Proposal | The sentence on a person's page: "These are records where anyone held the chosen role, not only this person." (FR-004) | Product owner | G2 |
| Q1 to Q5 | Decided at spec gate review 1 (coordinator under DLG-001) | See Clarifications and `clarifications-pending.md` | - | Done |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Role lens, record types, link, stakeholder role, client role, has role X, "All contexts", "Internal role", "External role", list section, suggested role, pending suggestion | **Proposed for the glossary**; owner: glossary owner. Not in the approved glossary (it holds placeholders only); defined in this spec's Terms paragraph from FS 5.1, 5.2, FS-DM-01, FS-DM-05 and the owner's concept screens |
| Seeded user | Defined in the F-004 spec |
| Scope, sensitivity, role source, AI suggested | Defined in FS 5.2, FS-ACC-03, FS-ACC-04, FS-AIC-02 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-015 brief, 2026-12-07 | Not a file |
| `AGENTS.md` | Repository instructions | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0, 30 Nov 2026 | `4062d4989d2c` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `features.yml` | Backlog draft | `11669a7267aa` |
| `design/design-system.md` on branch `sdd/F-051` | F-051, §10 and §12 (owner concept screens, 7 Dec 2026); not merged | `36081df7bf72` |
| `specs/016-interaction-history/spec.md` on branch `sdd/F-016` | At `b028927`; not merged, and its text may still change before it merges | `5e899892bce6` |
| `specs/016-interaction-history/implementation-notes.md` on branch `sdd/F-016` | At `b028927`; not merged, may still change | `8203934d79b9` |
| `specs/016-interaction-history/architecture/CR-F016-07-additive-reads-for-the-interaction-form.md` on branch `sdd/F-016` | At `b028927`; not merged, may still change | Not computed |
| `specs/023-risk-and-escalation-register/spec.md` on branch `sdd/F-023` | At `ec1956a`; not merged, may still change | `48f3da5ac64c` |
| `specs/015-role-lens/review/spec-feedback-1.md` | Spec gate review 1 | `4dfeb6b40346` |
| `services/bff/src/register/linked-records.ts` | F-014 (read in this session) | `a95408f0f867` |
| `services/bff/src/register/roles-seen.ts` | F-014 (read in this session) | `dc8466233810` |
| `apps/web/src/features/framework-proving/proving-routes.ts` | F-013 (read in this session) | `c042734044f6` |
| `services/bff/src/assistant/ai-enabled-fields.ts` | F-019 (read in this session) | AIFIELDS_HASH |
| `packages/canonical-model/schemas/ai-suggestion.schema.json` | F-005 (read in this session) | AISUGG_HASH |
| `prompts/apply-feedback.md` | Feedback protocol | `47bed2215f50` |
| `packages/canonical-model/schemas/link.schema.json` | F-005 (read in this session) | `dba4ef3861ef` |
| `packages/canonical-model/table-rules.ts` | F-005 RS-03 (read in this session) | `687b687344ae` |
| `data/synthetic/seeds/sys-006.json` | Pack 2.10.0 (read in this session) | `e2915cf1ab93` |
| `apps/web/src/features/register/LinkedRecordsSection.tsx` | F-014 (read in this session) | `d163a834a591` |
| `specs/005-record-store-connector-and/spec.md` | F-005 spec (merged) | `92a4e3930a25` |
| `specs/006-access-model/spec.md` | F-006 spec (merged) | `96fd3dc3aafd` |
| `specs/010-web-app-shell/spec.md` | F-010 spec (merged) | `f8d8e959c8ae` |
| `specs/013-record-screens-framework/spec.md` | F-013 spec (merged) | `46d06b2158a4` |
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (merged) | `80f19385b670` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
