# Clarifications pending — F-039 Dynamics 365, Power Apps and Power Pages connectors

Needs input (one open item, OI-01, and one assumption, A-09, for the product owner to confirm at G2)

Raised at specify, 2026-12-04, with no person available. Decided on 2026-12-04 in `review/spec-feedback-1.md`, written by the coordinator agent acting for the product owner under the overnight delegation of 4 December 2026. Q2 to Q8 are decided and applied in `spec.md`. Q1 and Q1a are parked as one open item, OI-01, because the answer changes `integration-catalogue.yaml`, a human-owned file. There is no `[NEEDS CLARIFICATION]` marker in `spec.md`.

| # | Question | Status | Answer applied | Owner |
|---|---|---|---|---|
| Q1 | Approved data classes for SYS-015, SYS-024, SYS-019 | **Open as OI-01**, due before G3 | Catalogue taken as it stands: none approved, every field held back (FR-013). Recommended option B. P-01 stays a proposal | Architect, compliance owner |
| Q1a | Processing location of SYS-015 and SYS-019 (catalogue placeholder) | **Open as OI-01**, due before G3 | Placeholder never read as Australia; enabling CON-19 and CON-21 refused until a location is recorded (FR-013) | Catalogue owner |
| Q2 | How much CON-19, CON-20 and CON-21 data is built now | Decided (feedback 1, item 11) | Option B | Product owner |
| Q3 | Power App actions and the role for IT-116 | Decided (feedback 1, item 11) | Option A | Product owner, security lead |
| Q4 | What the hub does with data read through CON-19 and CON-21 | Decided (feedback 1, items 8 and 11) | Option A, with "handed on" defined | Product owner |
| Q5 | What starts a CON-21 read, and how often | Decided (feedback 1, item 11) | Option A | Product owner |
| Q6 | Faults for the app client mock (was A-03) | Decided (feedback 1, item 5) | Option A | Product owner |
| Q7 | Meaning of "two a given user may not see" (was A-06) | Decided (feedback 1, item 5) | Option A | Data designer |
| Q8 | `restricted` and `opinion` content in CON-20 replies | Decided (feedback 1, item 3) | Option A, most restrictive | Product owner, compliance owner |
| Q9 | Expected results of the data-flowing scenarios while OI-01 is open (review pass 2) | **Assumed (A-09)** under feedback 2's "anything else, most restrictive" rule. Product owner confirms at G2 | Option A: closing OI-01 is a G3 entry condition | Product owner |

Spec feedback 2 (`review/spec-feedback-2.md`) repeats feedback 1 word for word. Q1 to Q8 stay as above.

---

## OI-01 (Q1 and Q1a). Data classes and processing locations for the three targets

**Question (a)**: Which data classes may SYS-015 (Dynamics 365), SYS-024 (Power Apps) and SYS-019 (Power Pages) send to or return from the hub?

**Question (b)**: Where do SYS-015 and SYS-019 process data? The catalogue holds `residency: "<must be Australia>"`, a placeholder, not a recorded location. SYS-024 records "Australia geography".

**Why it matters**: `integration-catalogue.yaml` v2.7.0 lists `data_classes: []` for all three. Its header says: "An empty list means none has been approved yet." NFR-INT-08 lets a connector pass a field only to a target approved for its class, and refuses a target outside Australia. SIM-MCK-11 needs each target's location recorded. Until (a) is entered, every field is held back. Until (b) is entered, CON-19 and CON-21 cannot be enabled (constitution P7). So IT-69, IT-116 and IT-117 are expected to hold every field back and the feature cannot show data flowing. **Source**: NFR-INT-08, NFR-ARC-02 @ NFR v1.5; SIM-MCK-11 @ SIM v1.5; catalogue v2.7.0 SYS-015, SYS-024, SYS-019; Data Classification and Privacy Standard v2.4.0, handling table.

| Option | Answer | Implications |
|---|---|---|
| A | Approve `public`, `general` and `general-personal` for SYS-015 and SYS-019. For SYS-024, approve the classes of the offered read actions' fields, excluding `restricted` and `opinion` (P-01) | Tests can show data flowing. The catalogue owner edits the file |
| B | Approve the same classes for simulated and sandbox mode only, with a note that live use needs a fresh decision under NFR-INT-02 | As A. Makes clear the approval is not for live |
| C | Approve nothing yet | The connectors are built and hold every field back. The answer key records that result |

**Recommended**: B. It is the least that lets the tests show data on synthetic data, and it keeps the live decision with NFR-INT-02. For (b), the catalogue owner records each target's actual processing location; there is no option to treat the placeholder as Australia.

**Status**: Parked by spec feedback 1, item 1 and item 2, repeated in feedback 2. Owner: architect and compliance owner for (a), catalogue owner for (b). Due before G3 (plan). Closing it is a G3 entry condition (Q9, A-09). Applied in `spec.md` as FR-013, the catalogue as it stands.

## Q2. Volume of the wider-backend data in this feature

**Question**: SDS 8.3 gives pilot volumes of 60 accounts, 150 contacts, 20 calls and 30 submissions. Contacts must be "the same invented people as the cast". The only pack built today is the Local pack: 12 organisation records, 10 of them stakeholder organisations (Evoenergy is not one), and 40 government people (SDS 9.1). What does this feature build?

**Why it matters**: 150 contacts cannot all be cast members of a 40-person Local pack. Building them would add people outside the cast and break SYN-EXT-01. **Source**: SDS 8.3, SDS 9.1, SYN-EXT-01, SYN-EXT-02 @ SDS v1.3.

| Option | Answer | Implications |
|---|---|---|
| A | Build the full pilot volumes now, adding organisations and people | Grows the cast beyond the Local pack. New names need screening (Manifest decision 5). Start-up time is at risk (SIM-MCK-14) |
| B | Local pack: one account per stakeholder organisation (10, not Evoenergy), one contact per Local government person (40), 20 calls, 30 submissions. Pilot volumes are built with the Pilot pack (F-036) | Stays within the cast. Calls and submissions are already at full volume. The Pilot pack must add the rest |
| C | Proportional cut of every volume | Invents numbers no source gives |

**Decided**: B (spec feedback 1, items 4 and 11). Applied in FR-028.

## Q3. What a Power App may call, and which role decides IT-116

**Question**: SIM 3.2 says CON-20 "offers hub actions to a Power App", and IT-116 says "a user with the role succeeds". No source lists the actions or names the role.

**Why it matters**: Each offered action is a new door to hub records. Offering a write would add scope that no functional requirement has (FS O20). **Source**: SIM 3.2, SIM A12, IT-116 @ SIM v1.5; NFR-SEC-A12 @ NFR v1.5; FS O20 @ FS v1.5.

| Option | Answer | Implications |
|---|---|---|
| A | Only read actions the web app already offers. The role is the existing hub role that allows the action in the web app | No new access rule and no new role. Same refusals as the web app |
| B | Read and write actions the web app offers | Adds write scope with no functional requirement. Larger ring-fencing and audit test load |
| C | A new "Power App user" role on top of the hub role | Adds a role and a mapping no source defines (constitution P3) |

**Decided**: A (spec feedback 1, item 11). Applied in FR-004 and FR-005.

## Q4. Where the data read through CON-19 and CON-21 goes

**Question**: Does anything read from Dynamics 365 or Power Pages create or change a hub record?

**Why it matters**: The hub is the system of record for organisations and people. Writing Dynamics 365 data into hub records would make the hub a CRM copy, and FS 1.5 keeps that out of scope. **Source**: FS 1.5 note and O20 @ FS v1.5; system-of-record-matrix.yaml; constitution P20.

| Option | Answer | Implications |
|---|---|---|
| A | Returned to the caller of the read operation only. No hub record is created or changed | Nothing to reconcile. The record of handed-on identifiers is the only thing kept |
| B | Offered as suggestions to a steward | A new behaviour with no functional requirement |
| C | Written into hub records | Conflicts with the system-of-record matrix |

**Decided**: A (spec feedback 1, items 8 and 11). "Handed on" means returned to the caller of the read operation. Applied in FR-008 and FR-018.

## Q5. What starts a CON-21 read

**Question**: SIM 3.2 lists CON-21 among "scheduled reads", but no source gives a schedule.

**Why it matters**: Running a schedule with no approved interval would invent a number. **Source**: SIM 3.2 service-identity table @ SIM v1.5.

| Option | Answer | Implications |
|---|---|---|
| A | The background service or a test starts a read. No schedule is switched on in this feature | Read-once behaviour is fully testable. A schedule is added when a requirement gives an interval |
| B | Switch on a schedule with a proposed interval | Invents a number |

**Decided**: A (spec feedback 1, item 11). Applied in FR-007.

## Q6. Fault modes for the app client mock (was assumption A-03)

**Question**: SIM-MCK-05 gives every mock five fault modes: down, slow, throttled, bad data and duplicate. The app client mock is a caller of the hub, not a service the hub calls. How do the modes apply to it?

**Why it matters**: Down, slow and throttled describe a service that answers. No approved source says how they apply to a calling mock. **Source**: SIM-MCK-05, SIM-M365-02, SIM 5.17 @ SIM v1.5.

| Option | Answer | Implications |
|---|---|---|
| A | Bad data means a malformed call and duplicate means the same call twice. The app client has no down, slow or throttled faults in this feature, and these are listed as left out (FR-024) | Two fault tests for CON-20 (SC-002). Nothing invented |
| B | Reinterpret down, slow and throttled for a caller (for example, the caller stops or floods) | Invents fault behaviour no source defines |

**Decided**: A (spec feedback 1, item 5). Applied in FR-020 and A-03.

## Q7. Meaning of "two a given user may not see" (was assumption A-06)

**Question**: SDS 8.3 asks for CON-19 records including "two a given user may not see". Exactly two, or at least two? Hidden from whom?

**Why it matters**: SC-003 asks for exact counts, and IT-69 needs a user who may see the records as well as one who may not. **Source**: SDS 8.3 row CON-19 @ SDS v1.3; IT-69 @ SIM v1.5.

| Option | Answer | Implications |
|---|---|---|
| A | At least two access-plant records that one named seeded user may not see and another may | IT-69 can show both sides. Story 1 sc. 2 and FR-028 use the same words |
| B | Exactly two records hidden from one user, with no second user named | IT-69 shows only the refusal side |

**Decided**: A (spec feedback 1, items 5 and 10). Applied in FR-028 and Story 1 sc. 2.

## Q8. `restricted` and `opinion` content in CON-20 replies

**Question**: FR-006 says a Power App call gets what the web app would give the same user. FR-013 says `restricted` and `opinion` content never crosses to SYS-024. For a user cleared for `restricted` records, which rule wins?

**Why it matters**: `restricted` means "any record at the top sensitivity level or in a ring-fenced scope" (Data Classification and Privacy Standard v2.4.0). The answer changes the expected IT-116 results and the canary test. **Source**: NFR-INT-08, NFR-RF-01 @ NFR v1.5; Data Classification and Privacy Standard v2.4.0.

| Option | Answer | Implications |
|---|---|---|
| A | CON-20 replies leave out `restricted` and `opinion` content even where the web app would show it to that user | Most restrictive. The answer key and canary test record it |
| B | CON-20 replies match the web app exactly | Sends `restricted` content to a target with no approved class |

**Decided**: A (spec feedback 1, item 3). Applied in FR-006, Story 2 sc. 1 and 4, and FR-032.

## Q9. Expected results while OI-01 is open (review pass 2, blocking)

**Question**: FR-013 holds every field back and refuses enabling CON-19 and CON-21 while OI-01 is open. Stories 1, 2, 3 and 5 contain scenarios in which data flows. Which expected result does the builder test, and does the plan wait for OI-01?

**Why it matters**: Without an answer, IT-69 and IT-117 would "pass" by being refused, the positive scenarios would fail, and NFR-INT-07 ("proven in simulated mode") could not be met. **Source**: `reviews/spec-review.md` pass 2; FR-013; NFR-INT-07, NFR-INT-08 @ NFR v1.5; IT-69, IT-116, IT-117 @ SIM v1.5.

| Option | Answer | Implications |
|---|---|---|
| A | Closing OI-01 is an entry condition for G3. The data-flowing scenarios are the expected results once OI-01 is entered. While it is open, only the fail-closed results apply, tested as a fail-closed check. If OI-01 closes with no class approved (OI-01 option C), the spec returns to G2 | Nothing is built against an undecided data-handling question. The plan waits for the architect, compliance owner and catalogue owner |
| B | OI-01 may stay open through build. Each data-flowing scenario is marked with its expected result while OI-01 is open. IT-69, IT-117 and NFR-INT-07 are recorded as "deferred until OI-01" | The build goes on, but the feature cannot prove its main behaviours. A later round of spec and tests follows |

**Recommended**: A. It is the more restrictive option: no stage after the spec goes ahead on an undecided data-handling question, and no claim is marked "in" without a way to prove it.

**Status**: Assumed (A-09), recorded under spec feedback 2's rule "Anything else: apply the most restrictive option and record it as an assumption". This is not a person's decision. The product owner confirms it or picks B at G2. Applied in FR-013, SC-001, the "Expected results and OI-01" notes in Stories 1, 2, 3 and 5, and the scope coverage rows for IT-69, IT-116, IT-117 and NFR-INT-07.
