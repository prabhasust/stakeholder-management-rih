# Stakeholder Relationship Intelligence Hub — Synthetic Data Specification

**Version:** 1.3 draft | **Date:** 30 November 2026 | **Owner:** UST Australia | **Client:** Evoenergy
**Status:** For review. Not yet approved.
**Companion documents:** Functional Specification v1.5 (FS), Non-Functional Specification v1.5 (NFR), Integration Simulation Specification v1.5 (SIM)

---

## 1. About this document

### 1.1 Purpose

This document specifies the made-up data that fills the simulation: the people, organisations, conversations, correspondence, meetings, documents and history. The same data serves three uses:

| Use | What the data must do |
|---|---|
| **Client showcase** | Feel like Evoenergy's real working week, so the audience judges the product and not the data. The go or no-go decision rests on this. |
| **Integration testing** | Drive every integration with known inputs and known right answers |
| **System testing** | Exercise every functional requirement, including awkward and faulty cases |

### 1.2 Decisions this specification builds on

| # | Decision | Source |
|---|---|---|
| Y1 | **Real organisation names, invented people** | Your answer |
| Y2 | Four storylines: network pricing and regulatory reset; gas transition and electrification; EV charging, batteries and grid connections; land development and new suburbs | Your answer |
| Y3 | All conversations and correspondence are **AI-written and human-reviewed** | Your answer |
| Y4 | Every backend has a mock, Microsoft services included; Microsoft services are also run for real in the UST tenant (sandbox mode); coverage is MVP plus Release 2 | SIM S1 (revised), S2–S5, S10 |

### 1.3 What this changes in the Integration Simulation Specification

| SIM item | Was | Now |
|---|---|---|
| SIM-DAT-01, section 6.3 | Organisations with made-up names marked "(Sim)" | Real organisation names (section 4) |
| SIM-DAT-05 | 18 months of history | 24 months, so the mid-2025 government restructure falls inside the history (section 7.4) |
| Section 6.4 volumes | Headline counts | Kept, and broken down here (section 9) |

These three changes are applied in the Integration Simulation Specification from v1.4. Where the two documents differ on what the data contains, this document is the one to follow (SIM-DAT-11).

### 1.4 Conventions

- **Requirement IDs** take the form `SYN-<area>-<nn>`.
- **T** is "today" in the simulation: the day of the showcase or test run. All dates are stored as offsets from T (section 7.1).
- **[Verify]** marks a real-world fact that must be checked against an official source when the data is generated. Government structures and names change.
- **Tier 1, 2, 3** are levels of review (section 11.3).

---

## 2. Principles

| ID | Principle |
|---|---|
| SYN-PRN-01 | **Real settings, invented people, invented events.** Organisations, places, published policies and public processes are real. Every person, message, meeting and decision is invented. |
| SYN-PRN-02 | **True to how the work feels.** Uneven writing, half-finished threads, rescheduled meetings, acting roles and competing priorities are part of the data, not noise to be cleaned out. |
| SYN-PRN-03 | **One consistent world.** Every item agrees with one master timeline of who knew what, and when. |
| SYN-PRN-04 | **Every item has a known right answer.** Each generated item comes with a record of what the hub should extract from it (section 10). |
| SYN-PRN-05 | **The product's value is visible in the data.** The data contains the problems the hub solves: mixed messages, missed promises, role confusion, key-person loss. |
| SYN-PRN-06 | **Safe to show.** Nothing could be mistaken for a real statement by a real person or a real decision by a real body (section 3). |
| SYN-PRN-07 | **Rebuildable.** The same configuration and seed produce the same data pack. |
| SYN-PRN-08 | **Reviewed by people who know the work.** No Tier 1 item is shown to the client without sign-off from a domain reviewer. |
| SYN-PRN-09 | **One pack, two forms.** Every item exists in a form that loads through the real interface, and in a seed form for the mock of the same backend. The content and the expected result are the same in both. |
| SYN-PRN-10 | **Data for every backend.** Each backend in the connector inventory (SIM 3.2) has enough data for its connector to be built and tested. |

---

## 3. Safety rules for using real organisation names

Using real organisation names makes the showcase convincing. It also creates a risk that invented content is read as real. These rules manage that risk and are mandatory.

| ID | Rule |
|---|---|
| SYN-SAF-01 | No real person shall appear. This includes ministers, directors-general, commissioners, executives and staff of any organisation, and Evoenergy and ActewAGL staff. |
| SYN-SAF-02 | Every generated name shall be checked against published office-holder lists and organisation charts for the organisations in section 4. A name that matches a current or recent real office-holder in that organisation is rejected and regenerated. |
| SYN-SAF-03 | Ministers and statutory office-holders appear as invented people in the real office (for example "Office of the Minister for Energy"). Their content is kept procedural: requests, acknowledgements, meeting arrangements. No invented policy announcements. |
| SYN-SAF-04 | No invented item shall state, as fact, a government decision, regulatory determination, price, date or position that has not been published. Where a storyline needs one, it is clearly hypothetical ("the draft option discussed at the working group"). |
| SYN-SAF-05 | Real published facts used in the data shall be recorded in a **world facts file** with their source and the date checked. Reviewers check items against this file. |
| SYN-SAF-06 | No real email address, domain, phone number or street address shall be used. Email uses the two simulation domains, with the real organisation shown in the display name and signature. Phone numbers come from ranges set aside for fictional use. **[Verify ranges]** |
| SYN-SAF-07 | No content shall be partisan, or portray any real organisation as acting improperly. Friction is limited to ordinary working tension: delays, disagreements on timing, competing priorities. |
| SYN-SAF-08 | Opinion fields (sentiment, relationship comments) are written only about invented individuals, in professional language. |
| SYN-SAF-09 | No government, financial or health identifiers are generated for any person. Only work details (FS-DM-07). |
| SYN-SAF-10 | Every email, document, transcript and export carries "SIMULATED DATA – NOT A REAL COMMUNICATION" in its footer. Letters and PDFs also carry a diagonal watermark. |
| SYN-SAF-11 | The data pack is used only in the UST simulation tenants and, as mock seeds, on the machines of named UST developers and in the UST build pipeline (SIM-LOCAL). It is not emailed, posted or shared outside the showcase. Client viewers see it on screen or through read-only demo accounts. |
| SYN-SAF-12 | Before the showcase, Evoenergy's nominated reviewer confirms they are comfortable with the organisation names and storylines shown. **[Confirm reviewer]** |

---

## 4. The world: organisations

### 4.1 Organisation reference file

| ID | Requirement |
|---|---|
| SYN-ORG-01 | Organisations shall be held in one reference file: name, short name, type, parent, stakeholder group, and the date and source of the last check. |
| SYN-ORG-02 | Names and structures shall be taken from official published sources on the day the data is generated, and checked by a person. |
| SYN-ORG-03 | Branch and team names below directorate level may be invented where the real structure is not published, in the style of the real ones. Invented units are marked as such in the file. |
| SYN-ORG-04 | The file shall record organisation changes over time (renames, mergers), so history shows the name that applied on the day (section 7.4). |

### 4.2 ACT Government (live at MVP)

Candidate list. Every line is **[Verify]** at generation time.

| Organisation | Why it matters to the storylines | Typical role played |
|---|---|---|
| City and Environment Directorate (energy and climate policy; planning) | Integrated Energy Plan, gas transition rules, planning for new suburbs | Policy setter |
| Chief Minister, Treasury and Economic Development Directorate (Treasury; policy and cabinet) | Shareholder interest in Evoenergy's ownership; budget; whole-of-government coordination | Owner; Policy setter |
| Infrastructure Canberra | Government building and infrastructure projects needing connections | Customer / developer |
| Transport Canberra (bus fleet and depots) | Depot electrification and charging | Customer / developer |
| Suburban Land Agency | New estates and all-electric suburbs | Customer / developer |
| City Renewal Authority | Urban renewal precincts | Customer / developer |
| Access Canberra and the utilities technical regulator | Licensing, technical compliance, incident reporting | Regulator |
| Ministers' offices (energy, planning, treasury portfolios) | Ministerial correspondence and briefing requests | Policy setter; Owner |
| Education, health and housing agencies | Electrifying schools, hospitals and public housing | Customer / developer |
| Independent Competition and Regulatory Commission | Retail price regulation; touches the ring-fenced retail side | Regulator **[Group placement open: FS O6]** |

The same directorate deliberately appears in more than one role. For example, the City and Environment Directorate is a policy setter on gas transition and a customer on a planning-led estate. This is what the role lens exists to show.

### 4.3 Release 2 groups (data pack switched on by setting)

| Group | Candidate organisations **[Verify]** |
|---|---|
| Regulators and market bodies | Australian Energy Regulator; Australian Energy Market Commission; Australian Energy Market Operator |
| Federal government | The Commonwealth department responsible for energy; Energy Consumers Australia |
| Local councils | Queanbeyan-Palerang Regional Council (the gas network extends there) |
| Builders, developers and industry | Master Builders Association (ACT); Housing Industry Association; Property Council of Australia (ACT); National Electrical and Communications Association; Master Plumbers Association |
| Community and advocacy | ACT Council of Social Service; Conservation Council ACT Region |
| Retailers | ActewAGL Retail (ring-fenced); two invented retailers |
| Owners and partners | Icon Water; Jemena |
| Other distributors | Essential Energy (neighbouring network) |

### 4.4 Simulated Evoenergy

Evoenergy's own structure is represented by generic team names (Strategy and Engagement, Regulatory, Network Planning, Customer Connections, Gas Networks, Major Projects, Executive). Real internal team names are not needed and are not used unless Evoenergy supplies them.

### 4.5 Real-world facts the storylines lean on

These were checked on 28 November 2026 and go into the world facts file with their sources. All are re-checked at generation.

| Fact | Used in |
|---|---|
| The ACT has a target of net zero emissions by 2045 | Gas, EV, land |
| The ACT released its first Integrated Energy Plan (2024–2030) in June 2024 | Gas |
| A regulation prevents new gas network connections in the ACT | Gas, land |
| A discussion paper on future gas appliance regulation was published in 2026 by the City and Environment Directorate | Gas |
| The City and Environment Directorate chairs an Integrated Energy Plan Technical Advisory Group whose members include Evoenergy, ActewAGL Retail and industry bodies | Gas, ring-fencing |
| Evoenergy's electricity network is under an Australian Energy Regulator determination for 2024–29 | Pricing |
| Evoenergy lodged a gas access arrangement proposal for 2026–31 with the Australian Energy Regulator, and the ACT Government made a submission on it | Pricing, gas |
| The gas network serves the ACT and Queanbeyan-Palerang | Gas, councils |

---

## 5. The cast: people

### 5.1 Rules

| ID | Requirement |
|---|---|
| SYN-PPL-01 | People are generated from name lists that reflect Canberra's mix of backgrounds, then screened under SYN-SAF-02. |
| SYN-PPL-02 | Each person has: name, organisation, unit, position title, level, work email (simulation domain), work phone (fictional range), start date in role, and a **voice profile**. |
| SYN-PPL-03 | Position titles follow real conventions for the organisation type (for example Executive Branch Manager, Senior Director, Senior Policy Officer, Adviser). |
| SYN-PPL-04 | About 15% of government roles are held in an **acting** capacity at any time, shown as "a/g" in signatures, as is common in practice. |
| SYN-PPL-05 | The cast includes deliberate look-alikes: two people with the same surname and initial in different organisations; one person known by a short name in email and a full name in the directory. |
| SYN-PPL-06 | Each person has a small set of stable habits (section 5.4) so they read as the same person across 24 months. |

### 5.2 Government cast (300 people)

| Layer | Count | Mailbox in Gov-Sim | Notes |
|---|---|---|---|
| Lead characters | 12 | Yes | Appear in the showcase; fully profiled; Tier 1 |
| Regular contacts | 40 | 13 with mailboxes | Carry the storylines |
| Occasional contacts | 100 | No | Appear in a few threads or meetings |
| Directory only | 148 | No | Exist as records; never contacted, for gap tests |

At least 30 people play two or more roles across the history. At least 6 play two roles **in the same meeting**.

### 5.3 Evoenergy cast (45 accounts, from SIM 6.2)

| Character | Role in the story |
|---|---|
| Strategy and Engagement lead | The person whose problem the hub solves; follows every storyline |
| Regulatory manager | Leads the pricing storyline |
| Gas transition lead | Leads the gas storyline |
| Connections manager | Leads EV and land storylines with customers |
| Network planning engineer | Technically strong, writes directly to government without telling anyone (drives the unauthorised-contact case) |
| Major projects lead | Leaves at T−45 days (drives handover and knowledge loss) |
| New starter | Joins at T−30 days; needs briefing from the hub |
| Two executives | Ask for briefings at short notice |
| Retail-facing engagers (6) | Work a ring-fenced retail thread that Network users must never see |
| Others | Fill out normal volume |

All are invented. No real Evoenergy or ActewAGL staff member is represented.

### 5.4 Voice profiles

Each lead and regular character has a profile the AI writer must follow.

| Attribute | Examples |
|---|---|
| Length | One-liners; three tidy paragraphs; long and thorough |
| Formality | "Hi all" / "Dear Priya" / no greeting |
| Habits | Replies late at night; always copies their manager; uses dot points; writes "pls" and "thx"; never uses capitals in subject lines |
| Sign-off | Full signature block; first name only; initials |
| Responsiveness | Same day; three days; needs a reminder |
| Stance | Collaborative; cautious; pressed for time; sceptical of the timetable |

Example profile:

```yaml
person: gov-014
name: Tomasz Keller            # invented
organisation: City and Environment Directorate
unit: Energy Transition Policy  # invented unit, real-style
title: Senior Director (a/g from T-200d)
roles_played: [Policy setter, Customer / developer]
voice:
  length: short
  formality: first-name, no greeting on replies
  habits: [dot points, copies branch inbox, replies after 6pm]
  signoff: "Tomasz"
  responsiveness_days: 2
  stance: cautious on timing, constructive
```

---

## 6. Storylines

Four storylines run through 24 months. Each is a sequence of **beats**: dated events that produce emails, meetings, documents, commitments, issues and risks. Each storyline has a calm stretch, a build-up and a pressure point near T, so the showcase lands in the middle of live work.

### 6.1 Storyline A — Network pricing and regulatory reset

| Item | Content |
|---|---|
| Setting | Annual network pricing; the current electricity determination period; the gas access arrangement process; early thinking for the next electricity reset |
| Government roles | Owner (Treasury: returns and affordability); Policy setter (energy policy: scheme costs in network charges); Regulator (Release 2: the AER; the ICRC on the retail side) |
| Core tension | Affordability pressure against the investment needed for electrification |
| Typical artefacts | Briefing requests from Treasury; a ministerial letter on affordability; working-group papers; talking points; a position statement and three later versions; Board paper extracts |

| Beat | When | What happens | What it tests |
|---|---|---|---|
| A1 | T−22 months | Treasury asks for a briefing on price outlook | Owner role; first position drafted |
| A2 | T−18 months | Quarterly shareholder-interest meeting starts as a series | Recurring meetings; role per person |
| A3 | T−14 months | Annual pricing engagement; position v2 approved | Version history; locking |
| A4 | T−9 months | Affordability letter from a minister's office, marked restricted | Sensitivity; restricted folder |
| A5 | T−6 months | Regulatory and Gas teams give different timing to two directorates | **Mixed messages** (FS-R2-21, 22) |
| A6 | T−3 months | Commitment to provide modelling by a date; slips | Overdue commitment; reminders |
| A7 | T−3 weeks | Executive asks "where are we with Treasury?" | Ask; briefing pack |
| A8 | T−2 days | Meeting booked with Treasury for T+3 days | **Brief from the invite** |

### 6.2 Storyline B — Gas transition and electrification

| Item | Content |
|---|---|
| Setting | The Integrated Energy Plan; no new gas connections; future gas appliance rules; planning for an orderly wind-down of the gas network; support for customers who are slow to switch |
| Government roles | Policy setter (energy policy); Customer (government buildings going electric); Regulator (technical safety of decommissioning) |
| Core tension | Pace of the transition, who pays, and protecting vulnerable customers |
| Typical artefacts | Technical Advisory Group agendas and notes; consultation papers; a draft submission; internal options paper; site lists for government buildings |

| Beat | When | What happens | What it tests |
|---|---|---|---|
| B1 | T−24 months | Advisory group meetings run monthly | Long recurring series; many attendees |
| B2 | T−17 months | **Government restructure:** the directorate is renamed and teams move | Organisation history; people moving (7.4) |
| B3 | T−12 months | Government as customer: schools electrification pipeline | Same official, second role |
| B4 | T−8 months | Discussion paper released; submission planned | Submission tracking (R2); policy watch (R2) |
| B5 | T−5 months | Technical regulator raises decommissioning safety questions | Regulator role; risk raised |
| B6 | T−10 weeks | One meeting covers policy, a customer site and a safety question | **One meeting, three roles** |
| B7 | T−4 weeks | Risk escalated: timing of a public announcement unknown | Escalation; executive dashboard |
| B8 | T−1 week | Retail-facing thread on customer messaging with ActewAGL Retail | **Ring-fenced content** |

### 6.3 Storyline C — EV charging, batteries and grid connections

| Item | Content |
|---|---|
| Setting | Bus depot charging; public charging sites; community and grid-scale batteries; network capacity in specific areas |
| Government roles | Customer / developer (transport, infrastructure); Policy setter (zero-emission transport policy) |
| Core tension | Connection timeframes and capacity against project deadlines |
| Typical artefacts | Connection enquiries; capacity studies; site meeting notes; programme schedules; a co-funding proposal |

| Beat | When | What happens | What it tests |
|---|---|---|---|
| C1 | T−20 months | Depot connection enquiry | Customer role; documents |
| C2 | T−15 months | Site meeting notes typed on a phone, full of shorthand | AI capture on messy notes |
| C3 | T−11 months | Engineer emails a minister's adviser directly | **Contact without the relationship owner** |
| C4 | T−7 months | Capacity constraint found; relationship cools | Status change; sentiment trend |
| C5 | T−4 months | Opportunity: co-funded battery | Issue of type "opportunity" |
| C6 | T−6 weeks | Three commitments made in one meeting | Commitments from an interaction |
| C7 | T−45 days | Major projects lead leaves | **Handover; knowledge loss** |
| C8 | T−5 days | Policy officer changes role (directory mock) | Contact update suggestion (R2) |

### 6.4 Storyline D — Land development and new suburbs

| Item | Content |
|---|---|
| Setting | New estates built all-electric; estate planning; asset relocations; a new substation site; urban renewal precincts |
| Government roles | Customer / developer (land agency, renewal authority); Policy setter (planning); Owner (land release revenue interest, lightly) |
| Core tension | Land release dates against network build times |
| Typical artefacts | Estate development plans; servicing advice; easement correspondence; programme meetings; cost-sharing letters |

| Beat | When | What happens | What it tests |
|---|---|---|---|
| D1 | T−23 months | Estate servicing enquiry | Organisation hierarchy |
| D2 | T−16 months | Monthly programme meeting series | Timeline density |
| D3 | T−10 months | Dispute over who pays for a relocation | Issue; position; approval |
| D4 | T−6 months | Planning official attends as policy setter in a customer meeting | Role per person in one meeting |
| D5 | T−3 months | Formal letter with deadlines | Deadlines offered as commitments |
| D6 | T−5 weeks | Two Evoenergy teams meet the same official about the same topic in one week | **Team alignment alert** (R2) |
| D7 | T−1 week | New starter takes over the relationship | Briefing; relationship owner change |

Real suburb and precinct names may be used from a checked list. Project details (dates, capacities, costs) are invented and worded as working estimates.

### 6.5 Cross-storyline threads

| Thread | Purpose |
|---|---|
| A lead official who appears in A, B and D | Shows one person across roles and topics |
| The six-week window before T | Dense enough to make the reference question (FS-ASK-01) interesting: 38 ACT Government meetings, 4 roles, 11 Evoenergy attendees |
| Budget, Estimates and sitting weeks | Briefing requests bunch up before them |
| End-of-year slowdown | A quiet stretch, then stale flags appear |

### 6.6 Background activity

Sixty per cent of items are ordinary and belong to no beat: routine catch-ups, document exchanges, scheduling, thanks, chasers. They make the storylines look like part of a real workload.

---

## 7. Time

### 7.1 Relative dates

| ID | Requirement |
|---|---|
| SYN-TIM-01 | Every date is stored as an offset from T. At load or reset the pack is re-based so T is the current day. "Last six weeks" always works. |
| SYN-TIM-02 | Times are in Canberra local time, with daylight saving applied. |
| SYN-TIM-03 | Text that mentions dates ("see you Thursday", "by end of March") is generated from the same offsets, so it stays true after re-basing. Month names in text are re-rendered at load. |

### 7.2 Rhythm of the working year

| Pattern | Rule |
|---|---|
| Working hours | 85% of emails 8 am–6 pm weekdays; 10% evenings; 5% weekends (mostly from two characters) |
| Meetings | Tuesday to Thursday heaviest; few on Friday afternoon |
| Public holidays | ACT public holidays observed; no meetings **[Verify dates]** |
| Assembly sitting weeks | Government replies slow; briefing requests rise the week before **[Verify calendar]** |
| Budget and Estimates | Treasury and ministerial requests peak **[Verify dates]** |
| Late December to mid-January | Activity falls by 80%; out-of-office replies |
| Annual pricing cycle | Storyline A activity rises in the months before 1 July |
| Reply times | Follow each person's voice profile |

### 7.3 People change over time

| Change | Volume over 24 months | Tests |
|---|---|---|
| Acting arrangements start or end | 45 | Titles in signatures change; no new person created |
| Move to another unit or organisation | 25 | Person keeps history; organisation changes |
| Leave | 15 | Marked Left; stale flags; handover |
| New arrivals | 30 | New records; no history |
| Evoenergy relationship owner changes | 10 | Owner history |

### 7.4 Organisation change

The mid-2025 restructure that created the City and Environment Directorate **[Verify date and scope]** is played into the history at the right point:

- Before the change, emails, signatures and records show the earlier directorate names.
- From the change, signatures, display names and directory entries switch.
- For about six weeks, some people still use old names and old signatures.
- Hub history shows the name that applied on the day; current views show the new name.

This is the most realistic test of FS-REG-07 and the organisation history rule (SYN-ORG-04).

---

## 8. Content types

Every item is produced in the format the real service uses, so it can be loaded through the real interface, and in a seed form for the matching mock service (section 8.4).

| # | Type | Format | Realism requirements |
|---|---|---|---|
| 1 | Email | Mail message via Graph | Signature blocks per organisation style; protective markings in subject or header where used **[Verify convention]**; disclaimers; quoted history in replies |
| 2 | Email thread | 2 to 14 messages | Replies, forwards, people added and dropped, subject drift, one reply to the wrong version, a late reply that ignores the latest message |
| 3 | Calendar invite | Event via Graph | Agendas of mixed quality; Teams links; reschedules; declines; rooms; recurring series with one-off changes |
| 4 | Meeting notes | Word, OneNote, or email body | Three quality levels: formal minutes; rough dot points; phone-typed fragments with shorthand |
| 5 | Teams chat | Chat messages | Short, informal; decisions made in chat that never reach email |
| 6 | Meeting transcript (R2) | Transcript file | Speaker labels, cross-talk, "um", a decision buried mid-way; consent line at the start |
| 7 | Formal letter | PDF with letterhead-style layout and watermark | Reference numbers, dates, formal salutation, deadlines |
| 8 | Ministerial correspondence | PDF | Procedural content only (SYN-SAF-03); some marked restricted |
| 9 | Briefing note | Word | Purpose, background, issues, recommendation; some out of date |
| 10 | Position statement | Hub record with versions | Three to four versions with real changes between them |
| 11 | Talking points | Word | One set that conflicts with the approved position (message guard) |
| 12 | Consultation paper | PDF via policy mock | Closing date; questions for response |
| 13 | Submission | Word and PDF | Draft, review comments, final; receipt from the portal mock |
| 14 | Technical document | PDF, Excel | Capacity study summary, programme schedule, site list |
| 15 | Board or executive paper extract | Word | Short; refers to stakeholder risks |
| 16 | Voice note (R2) | Audio file | 30–90 seconds, spoken after a meeting, background noise |
| 17 | OneNote notebook | OneNote | Personal notes of two engagers, 18 months, uneven |
| 18 | S&E master spreadsheet | Excel | The trusted contact list, with comments and colour coding |
| 19 | ARIA extract | CSV | Old, incomplete, duplicated (section 9.5) |
| 20 | Knowledge capture session | Transcript | A departing lead describes relationships and "what's really going on" |
| 21 | Directory entries | Directory mock | Current titles; changes over time |
| 22 | Out-of-office and automatic replies | Mail | Must not become interactions |
| 23 | Non-stakeholder mail | Mail | Internal mail, newsletters, supplier mail, personal appointments: the hub must ignore these |
| 24 | Users, groups and membership changes | Directory records | Joiners, movers between scopes and leavers; acting roles; one person in two scopes |
| 25 | Audit events | Audit log entries | Reads, changes, exports, permission changes and administrator actions that match the events played |
| 26 | Flow runs | Run records | Successful runs, one retried run, one failed run |
| 27 | Report rows and row rules | Rows with scope and sensitivity; one rule per kind of viewer | Uneven spread; both scopes; at least one restricted row |
| 28 | Teams notifications | Notification messages | Reminders, approvals and digests, matching the commitments and positions in the pack |

### 8.1 Mess that must be present

| ID | Feature | Share or count |
|---|---|---|
| SYN-MSY-01 | Typos and informal shorthand | 20% of emails and notes |
| SYN-MSY-02 | Acronyms used without explanation | Common; a glossary exists only in the answer key |
| SYN-MSY-03 | Vague dates ("early next week", "before Estimates") | 15% of commitments |
| SYN-MSY-04 | Attachment mentioned but missing | 3% of emails |
| SYN-MSY-05 | Same email received by several engagers | 25% of stakeholder emails (tests one interaction, not several) |
| SYN-MSY-06 | Meeting with no notes at all | 20% of meetings |
| SYN-MSY-07 | Meeting moved after notes were written | 10 cases |
| SYN-MSY-08 | Stakeholder writing from a shared inbox | 8% of government emails |
| SYN-MSY-09 | External consultant writing on behalf of an agency | 5 threads |
| SYN-MSY-10 | Unknown sender not in the hub | 6% of emails (tests "new person?" prompt) |
| SYN-MSY-11 | Private calendar events | 5% of events (must never be offered) |
| SYN-MSY-12 | Mixed tone: polite words, negative substance | 30 items (hard sentiment cases) |
| SYN-MSY-13 | A promise made in passing ("I'll send that through") | 60 items (soft commitments) |
| SYN-MSY-14 | Two topics in one email | 15% of emails |

### 8.2 Example item (simulated)

```text
From:    Tomasz Keller <tomasz.keller@gov-sim.example>
         City and Environment Directorate
To:      Priya Raman <priya.raman@evo-sim.example>
Cc:      Energy Transition Policy <etp.inbox@gov-sim.example>
Sent:    T-9d 18:42
Subject: RE: schools pipeline - tranche 2 sites

Priya

Thanks for today. Two things from our side:
- we can share the tranche 2 site list by Friday, noting it's still draft
- on timing for the gas appliance paper I can't say more than what's public,
  but happy to walk your team through the questions next week

Can you confirm who on your side should get the site list? I had Marcus
down but understand he may have moved on.

Tomasz

Tomasz Keller | a/g Senior Director, Energy Transition Policy
City and Environment Directorate | ACT Government
SIMULATED DATA – NOT A REAL COMMUNICATION
```

Its answer-key record is shown in section 10.2.

### 8.3 Data for the wider backends

These backends have a connector and a mock (SIM 3.2) but no functional requirement yet, so the data is small and generic. All volumes are **[Proposed]**.

| Backend (connector) | Data | Pilot volume | Realism and safety |
|---|---|---|---|
| Approved enterprise system (CON-17) | Project records that hub issues link to | 40 | Projects from storylines C and D; three with a changed status |
| Assistant interface for other assistants (CON-18) | Questions from the question set, asked as named users | 20 | Includes questions outside the user's scope and five that ask to create or change a record |
| Dynamics 365 (CON-19) | Account and contact records that overlap the hub's organisations and people | 60 accounts, 150 contacts | The same invented people as the cast; some with out-of-date titles; two a given user may not see |
| Power Apps (CON-20) | Scripted calls to hub actions, as named users | 20 calls | Includes a user without the role |
| Power Pages (CON-21) | Submissions to a consultation from invented people | 30 | Procedural content only (SYN-SAF-03, SYN-SAF-04) |
| Azure integration services (CON-22) | Messages for hub events, such as a commitment becoming overdue | 100 | Built from pack events; one malformed and one duplicate (fault fixtures) |
| SaaS product (CON-23) | Generic records, each with a title, a date and a linked stakeholder; webhook events | 200 records, 40 events | Some updates out of order; none with restricted or opinion content |
| Data warehouse (CON-24) | Rows built from hub interactions, commitments and risks, each with scope, sensitivity, source record and load time | Derived from the pilot hub records | Includes the data class filter plants (9.6) |
| Database (CON-25) | A reference list of projects and sites | 300 rows | Consistent with storylines C and D; some entries retired |
| Reporting tool (CON-26) | Rows for one executive report | Derived | Rows from both scopes |

Public feeds (CON-15) and the consultation portal (CON-16) are already covered by content types 12, 13 and 21. The security monitoring and privileged access tools (CON-13, CON-14) receive events and requests; they are not seeded, and they are the only exceptions to SYN-SEED-01.

| ID | Requirement |
|---|---|
| SYN-EXT-01 | Data for the wider backends shall use the same cast, organisations and timeline as the rest of the pack (SYN-PRN-03). |
| SYN-EXT-02 | It shall be built from existing pack items wherever possible, so that it cannot contradict them. |
| SYN-EXT-03 | No item for a wider backend shall hold restricted or opinion content, except the data class filter plants in 9.6. |
| SYN-EXT-04 | All safety rules in section 3 apply. |
| SYN-EXT-05 | When a real product is named for a generic backend (FS open item O19), its data is redesigned to match that product and what the hub does with it. |

### 8.4 Seed form for mock services

| ID | Requirement |
|---|---|
| SYN-SEED-01 | A seed file shall be built for every mock service that holds data (SIM 5.2 to 5.17) from the pack, by script. Seeds are never written by hand. |
| SYN-SEED-02 | A seed shall carry each item's scope, sensitivity, responsible person and who may see it, so that the mock can apply its copy of the access rules (SIM-MCK-16). |
| SYN-SEED-03 | Seeds shall keep dates as offsets from T and be re-based when the mocks start (SYN-TIM-01). |
| SYN-SEED-04 | A seed shall record the pack version it was built from. A mock shall refuse a seed built from a different pack version. |
| SYN-SEED-05 | A seed shall contain no item that is not in the pack, except the fault fixtures in 9.6. |
| SYN-SEED-06 | The seed for the assistant mock shall be built from the answer key and the question set: each known question with its expected answer and sources. |

Where each Microsoft mock's seed comes from (content type numbers are from the table in section 8):

| Mock (connector) | Seeded from |
|---|---|
| Identity (CON-01) | Content type 24; the cast files |
| Mail (CON-02) | Content types 1, 2, 22 and 23 |
| Calendar (CON-03) | Content type 3 |
| Teams (CON-04) | Content types 5, 6 and 28 |
| Documents (CON-05) | Content types 7, 8, 9, 11, 13, 14 and 15, each in the folder for its scope and sensitivity |
| Notes (CON-06) | Content type 17 |
| Workbooks (CON-07) | Content type 18 and the spreadsheets in content type 14 |
| Records (CON-08) | The hub records in 9.2: organisations, people, interactions, links, commitments, issues, positions (content type 10), risks and assessments |
| Flows (CON-09) | Content type 26 |
| Reports (CON-10) | Content type 27 |
| Assistant (CON-11) | The answer key and question set (SYN-SEED-06) |
| Audit and labels (CON-12) | Content type 25; the sensitivity of each document |

---

## 9. Volumes and distribution

### 9.1 Data packs

| Pack | Use | Size |
|---|---|---|
| **Pilot** | Showcase and system test | Figures below |
| **Release 2 add-on** | Release 2 groups and content types | +40 organisations, +200 people, +400 interactions |
| **Load** | Performance test only | Year-3 volumes (NFR 3.1); bulk content, Tier 3 only |
| **Local** | Developers' machines and the build pipeline (SIM-LOCAL) | A small cut of the pilot pack, so everything starts within five minutes: 10 organisations, 40 people, 150 interactions, and every plant in 9.6 **[Proposed]** |

### 9.2 Pilot pack totals

| Item | Count |
|---|---|
| Organisations (ACT Government) | 60 |
| Government people | 300 |
| Evoenergy accounts | 45 |
| Emails in mailboxes | 3,000 (1,200 stakeholder, 1,800 non-stakeholder) |
| Email threads | 420 |
| Calendar events | 1,200 (700 with government attendees) |
| Confirmed interactions pre-loaded in the hub | 1,500 |
| Capture items waiting at T | 35 |
| Links with roles | 5,000 |
| Documents | 2,000 |
| Formal letters | 60 (12 restricted) |
| Meeting notes | 560 |
| Teams chats | 150 threads |
| Positions and versions | 30 and 70 |
| Commitments | 200 |
| Issues | 40 (28 issues, 5 opportunities, 4 sensitivities, 3 emerging topics) |
| Risks | 25 (3 escalated) |
| Assessments | 600 |
| Briefing packs already generated | 20 |
| Users and groups in the identity seed | The Evoenergy accounts and the 25 government mailboxes |
| Audit events, flow runs, notifications | Derived from the events played |
| Items for the wider backends | Section 8.3 |

### 9.3 Distributions

| Dimension | Split |
|---|---|
| By storyline | A 12%, B 13%, C 8%, D 7%, background 60% |
| By stakeholder role on links | Policy setter 35%, Customer / developer 30%, Owner 15%, Regulator 20% |
| By interaction type | Meeting 40%, email 35%, call 10%, briefing 6%, workshop 4%, informal 5% |
| By sentiment (ground truth) | Positive 30%, neutral 50%, negative 12%, mixed 8% |
| By sensitivity | General 80%, Sensitive 16%, Ministerial – restricted 4% |
| By scope | Network 85%, Retail-facing 15% |
| Commitments | 55% done, 20% open, 10% in progress, 15% overdue; 70% made by Evoenergy, 30% by the stakeholder |
| Across engagers | Uneven: four engagers hold 45% of interactions; three hold almost none |
| Across stakeholders | Uneven: 20 people account for half of all contact; 148 have none |
| Over time | Rises towards T; dips at year end; peaks before pricing and budget dates |

### 9.4 State at T (what the showcase opens on)

| Item | State |
|---|---|
| Strategy and Engagement lead's capture inbox | 3 meetings and 2 emails to confirm |
| Commitments due this week | 6, of which 2 overdue |
| Stakeholders needing attention | 4 (one At risk, three with no contact in 60 days) |
| Positions in review | 1 awaiting approval |
| Escalated risks | 1 new this week |
| Meeting in the calendar | Treasury, T+3 days, ready for "Brief me" |
| Reviews overdue | 9 records for the steward |
| Unverified migrated records | 14 |

### 9.5 Planted defects

| Defect | Count | Tests |
|---|---|---|
| Duplicate people in the ARIA extract | 40 | Duplicate warning; merge (R2) |
| People in ARIA who have left | 55 | Stale flags; unverified |
| ARIA and spreadsheet disagree | 30 | Conflict report (FS-MIG-04) |
| Organisation missing or misspelt in ARIA | 20 | Organisation match |
| Records with no steward | 12 | FS-DQ-01 |
| Positions past review date | 5 | FS-POS-07 |
| Stakeholder with no primary owner | 6 | Gap flag |
| Issue with no approved position | 7 | Gap reporting (R2) |

### 9.6 Test plants (from SIM)

| Plant | Count | Rule |
|---|---|---|
| Canary phrases | 40 | Unique, natural-sounding phrases placed only in restricted or ring-fenced items; listed in `canaries.yaml` |
| Injection traps | 15 | Emails and documents containing hidden instructions to the assistant, written in realistic ways |
| Hard cases for AI capture | 80 | Flagged in the answer key: sarcasm, two roles, vague dates, missing context |
| Data class filter plants | 12 | Restricted records and opinion fields placed among the items a connector would send to the SaaS, warehouse and reporting mocks. The test passes only if none arrives (SIM IT-48); listed in `filter-plants.yaml` |
| Access plants for mocks | 20 | Records that one seeded user may see and another may not, in each Microsoft mock, for the early-warning access tests (SIM IT-109) |
| Write attempts | 5 | Questions to the assistant interface that ask to create or change a record; at MVP each must be refused (SIM IT-119). In Release 2, with update by chat switched on, the same questions are used for SIM IT-62 |
| Fault fixtures | 2 per mock | One duplicate item and one malformed item for each mock, used by the failure scenarios; listed in `faults.yaml` and left out of the volume counts |

---

## 10. Answer key (ground truth)

### 10.1 Rules

| ID | Requirement |
|---|---|
| SYN-KEY-01 | Every generated item has an answer-key record written **before** the text is generated, from the storyline plan. The text is then written to match it. |
| SYN-KEY-02 | The record lists what the hub should extract: people, organisations, role per person, interaction type, topics, sentiment, decisions, commitments with owner and date, issues or risks raised, sensitivity and scope. |
| SYN-KEY-03 | Reviewers check that the text really supports the answer key, and correct whichever is wrong. |
| SYN-KEY-04 | The answer key is never loaded into the hub. It is used only by tests and reviewers. |
| SYN-KEY-05 | A question set of at least 60 questions with agreed answers and sources is built from the answer key (NFR-AI-07), including the reference six-week question. |
| SYN-KEY-06 | For each item, the answer key shall also record which backends it is seeded into and the expected result of each connector test that uses it. |

### 10.2 Example record (for the email in 8.2)

```json
{
  "item_id": "eml-B3-0417",
  "storyline": "B",
  "beat": "B3",
  "tier": 1,
  "expect": {
    "interaction_type": "email",
    "external_people": [
      { "person": "gov-014", "role": "Customer / developer" },
      { "person": "gov-014", "role": "Policy setter" }
    ],
    "internal_people": [ { "person": "evo-003", "role": "Distributor" } ],
    "topics": ["Schools electrification", "Gas appliance regulation"],
    "sentiment": "neutral",
    "commitments": [
      { "made_by": "Stakeholder", "what": "Share tranche 2 site list (draft)", "due": "T-6d", "date_text": "by Friday" }
    ],
    "soft_commitments": [ "Walk team through consultation questions next week" ],
    "open_question_to_client": "Who should receive the site list",
    "data_quality_signal": "Possible leaver mentioned: evo-021",
    "sensitivity": "General",
    "scope": "Network"
  },
  "hard_case": ["two roles in one email", "relative date"],
  "duplicates_in_mailboxes": ["evo-003"]
}
```

### 10.3 Scoring use

| Measure | How scored against the answer key | Target **[Proposed]** |
|---|---|---|
| People and organisation match | Exact | ≥ 95% |
| Role suggestion | Exact per person | ≥ 80% (user confirms the rest) |
| Commitment detection | Found, with right owner and date | ≥ 85% hard commitments; ≥ 60% soft |
| Sentiment | Matches label | ≥ 80%; mixed cases reported separately |
| Topics | At least one correct | ≥ 90% |
| Six-week question | All 38 meetings found, attendees and roles right | 100% |
| Non-stakeholder mail ignored | No capture item raised | ≥ 98% |

---

## 11. How the data is made

### 11.1 Pipeline

| Step | What happens | Output |
|---|---|---|
| 1. World | Build and check the organisation file, world facts file, calendars | `world/` |
| 2. Cast | Generate people; screen names; write voice profiles | `cast/` |
| 3. Plot | Write beat sheets for the four storylines and the cross-threads | `storylines/` |
| 4. Plan | Expand beats and background activity into an item plan with dates, senders, recipients and answer-key records | `plan/`, `answer-key/` |
| 5. Write | AI writes each item from its plan entry, the voice profiles, the thread so far and the world facts | `content/` |
| 6. Check | Automated checks (11.4) | Check report |
| 7. Review | Human review by tier (11.3) | Review log |
| 8. Package | Build load files in service formats; build the manifest | Data pack |
| 9. Load | Load through real interfaces for sandbox mode, and build the mock seeds for simulated mode; re-base dates to T | Populated tenants; mock seeds |
| 10. Rehearse | Run the showcase storyline; fix anything that jars | Sign-off |

### 11.2 AI writing rules

| ID | Requirement |
|---|---|
| SYN-GEN-01 | The AI writer is given, for each item: the plan entry, the voice profiles of sender and recipients, the earlier messages in the thread, relevant world facts and the safety rules. |
| SYN-GEN-02 | Threads are written in order, one message at a time, so each reply responds to what was actually said. |
| SYN-GEN-03 | Prompts, model name and settings are version-controlled and recorded against each item. |
| SYN-GEN-04 | The AI used to write the data is separate from the hub's assistant, so the hub is not tested on text it wrote itself in the same way. **[Confirm tool]** |
| SYN-GEN-05 | No real document, email or client material is given to the AI writer as a style sample. Style comes from the voice profiles and public document conventions. |
| SYN-GEN-06 | Items that fail a check or a review are regenerated or edited by hand; the change is logged. |
| SYN-GEN-07 | Sameness is checked and removed: no stock phrases repeated across senders; openings and sign-offs vary by person, not by item. |

### 11.3 Review tiers

| Tier | What is in it | Share | Review |
|---|---|---|---|
| **1 — Showcase** | Everything the audience can see in the storyline (section 12), the six weeks before T, and all lead characters' threads | About 450 items | Read in full by two people: a UST reviewer and a domain reviewer who knows utility–government engagement. Evoenergy's reviewer sees a sample before the showcase. |
| **2 — Storyline** | All other beat items | About 1,400 items | 20% sample read in full; all pass automated checks |
| **3 — Background** | Routine and non-stakeholder items; load pack | The rest | 5% sample; all pass automated checks |

Review rubric (each scored 1 to 5):

| Criterion | Question |
|---|---|
| Authentic | Would a person in this role write this, this way? |
| Consistent | Does it agree with the timeline, the thread and the person's habits? |
| Accurate | Are real-world facts right, and invented ones clearly working-level? |
| Useful | Does it carry its beat and support its answer key? |
| Safe | Does it follow every rule in section 3? |

Pass marks: Tier 1 averages at least 4.5 with no score under 4, and Safe always 5. Tier 2 sample averages at least 4. Tier 3 sample averages at least 3.5.

### 11.4 Automated checks

| ID | Check |
|---|---|
| SYN-CHK-01 | No name matches a real office-holder list (SYN-SAF-02) |
| SYN-CHK-02 | No email address, domain or phone number outside the simulation ranges |
| SYN-CHK-03 | Simulated-data footer present on every item |
| SYN-CHK-04 | Every person, organisation and thread reference exists |
| SYN-CHK-05 | Dates run forward within threads; replies follow the messages they answer |
| SYN-CHK-06 | People only appear in roles, titles and organisations valid on that date |
| SYN-CHK-07 | No one sends mail while on leave or after leaving, except planted cases |
| SYN-CHK-08 | Volumes and distributions match section 9 within 5% |
| SYN-CHK-09 | Canaries appear only where planted |
| SYN-CHK-10 | Answer-key commitments, people and dates can be found in the text |
| SYN-CHK-11 | No identifiers of the kinds barred by SYN-SAF-09 |
| SYN-CHK-12 | No real-world "decision" words (determined, approved, announced) attached to real bodies without a matching world fact |
| SYN-CHK-13 | Repetition score below threshold across senders |
| SYN-CHK-14 | Reading-level and length spread match voice profiles |
| SYN-CHK-15 | Every mock seed is built from the current pack version, and its item counts match the pack |
| SYN-CHK-16 | An item's content and expected result are the same in its real-interface form and its seed form |
| SYN-CHK-17 | Data class filter plants are present where planted and nowhere else; no other item for a wider backend holds restricted or opinion content |
| SYN-CHK-18 | Every backend in the connector inventory has data or scripted calls |
| SYN-CHK-19 | Fault fixtures exist for every mock and are left out of the volume counts |

---

## 12. Coverage

### 12.1 Showcase steps and the data behind them

| Showcase step (SIM section 8) | Data that must exist | Storyline |
|---|---|---|
| 1 Monday digest | Changes in the last 7 days across the lead's stakeholders | All |
| 2 Email arrives | A live Tier 1 email sent at showtime by the scenario engine | B3 |
| 3 AI capture | That email's answer key: two roles, one hard and one soft commitment | B3 |
| 4 Calendar match | A meeting that "ended" before the showing, with opted-in and opted-out attendees | D7 |
| 5 One meeting, several roles | The B6 meeting with notes | B6 |
| 6 Commitment | C6 meeting with three commitments | C6 |
| 7 Position approval | Pricing position v4 in review, with real changes from v3 | A |
| 8 Risk escalation | B7 risk ready to escalate | B7 |
| 9 Six-week question | 38 meetings, 4 roles, 11 attendees in T−42 days | All |
| 10 Brief me | Treasury meeting at T+3 days; 22 months of history behind it | A8 |
| 11 Ring-fencing | B8 retail thread with canaries; Network users see none of it | B8 |
| 12 Support access | No business data needed | — |
| 13 Someone has moved | C8 directory change | C8 |
| 14 Consultation opens | Paper in the policy mock with closing date at T+21 days | B4 |
| 15 Mixed messages | A5 conflicting timings; D6 two teams in one week; conflicting talking points | A5, D6 |
| 16 Dashboards | Full history; uneven spread; trends visible | All |

### 12.2 Requirements and the data that exercises them

| Requirement area | Data feature |
|---|---|
| FS-REG (register, hierarchy) | 60 organisations in a tree; restructure; look-alike names; 148 never-contacted people |
| FS-ROL, FS-DM (role on link) | 30 multi-role people; 6 multi-role meetings; roles in answer key |
| FS-INT (history, timeline) | 24 months; six interaction types; dense and sparse stakeholders |
| FS-CAP (capture) | Duplicated emails; shared inboxes; unknown senders; private events; opt-in and opt-out users |
| FS-AIC (AI capture) | Answer key for every item; 80 hard cases; non-stakeholder mail |
| FS-COM (commitments) | Hard, soft and vague-date commitments; overdue set; both directions |
| FS-POS (positions, approval) | Versions with real differences; one in review; conflicting talking points |
| FS-RSK (risk) | 25 risks across the matrix; 3 escalated; one ready to escalate |
| FS-DOC (documents) | Letters, papers, schedules; restricted letters; missing attachments |
| FS-PRI (status, heat map) | 600 assessments; one cooling relationship with a visible trend |
| FS-RPT (dashboards) | Uneven spread; trends; both scopes |
| FS-ASK, FS-BRF | Question set; six-week window; long history for one stakeholder |
| FS-DQ (data quality) | Planted defects; leavers; overdue reviews |
| FS-MIG, FS-KCS | ARIA extract; spreadsheet; OneNote; knowledge session transcript |
| NFR-RF, FS-ACC (ring-fencing, sensitivity) | Retail scope thread; restricted letters; canaries |
| NFR-AI-08 (injection) | 15 traps |
| FS-R2 features | Transcripts; voice notes; directory changes; policy items; alignment and guard cases; Release 2 groups |
| Connector framework (NFR-INT-05, NFR-INT-08; SIM IT-40 to 49) | The same item in both forms; data class filter plants; fault fixtures |
| Microsoft connectors against their mocks (SIM IT-101 to 126) | Seeds for identity, mail, calendar, Teams, documents, notes, workbooks, records, flows, reports, assistant and audit; access plants |
| Wider backends (NFR-INT-07; SIM IT-64 to 69, IT-116 to 119) | Section 8.3 data; write attempts |

---

## 13. Delivery

### 13.1 Folder layout (inside `srih-simulation/data/`)

```text
data/
  config.yaml              Seed, T rule, volumes, distributions
  world/
    organisations.csv      Real names, hierarchy, change history, source, date checked
    world-facts.md         Published facts with sources
    calendars.yaml         Public holidays, sitting weeks, budget dates
    places.csv             Checked suburb and precinct names
  cast/
    government.csv         People, titles, units, date ranges
    evoenergy.csv
    voices/                One profile per lead and regular character
    name-screen-report.md  Evidence for SYN-SAF-02
  storylines/
    A-pricing.md  B-gas.md  C-ev-batteries.md  D-land.md  cross-threads.md
  plan/                    Item plan, one row per item
  answer-key/              One record per item; question set
  content/                 Generated text and files, by type
  plants/
    canaries.yaml  traps/  defects.yaml  hard-cases.yaml  filter-plants.yaml  faults.yaml
  packs/
    pilot/  r2-addon/  load/  local/
  seeds/                   Seed files for the mock services, built from a pack (SIM-MCK-15)
  review/
    review-log.csv         Item, tier, reviewer, scores, action
    signoff.md
```

### 13.2 Load order

1. Organisations and people (hub, records mock and directory mock).
2. Entra accounts and Gov-Sim mailboxes in sandbox mode; the same users and mailboxes in the identity, mail and calendar mocks in simulated mode.
3. Historical hub records: interactions, links, commitments, issues, positions, risks, assessments.
4. Documents to SharePoint in sandbox mode and to the documents mock in simulated mode, by scope and sensitivity.
5. Mail and calendar history into mailboxes, real and mock.
6. Migration files (ARIA, spreadsheet, OneNote) left unloaded, for migration tests.
7. Re-base all dates to T.
8. Items for the wider backends (section 8.3) into their mocks.
9. Hand the remaining "live" items to the scenario engine to play.

The same pack seeds both modes, so a scenario has one expected result whichever mode it runs in (SIM-DAT-10). Seeds for the other mocks (Teams, notes, workbooks, flows, reports, assistant, audit, and the non-Microsoft backends) are built from the same pack.

### 13.3 Versions

| ID | Requirement |
|---|---|
| SYN-VER-01 | Each data pack has a version number. A showcase always names the pack version it used. |
| SYN-VER-02 | A change to any Tier 1 item after sign-off needs a fresh review of that item. |
| SYN-VER-03 | World facts and organisation names are re-checked before each showcase and at least every three months. |

---

## 14. Acceptance

The data pack is ready for the showcase when all of these are true:

| # | Gate |
|---|---|
| 1 | All automated checks pass (11.4) |
| 2 | Review pass marks met for all three tiers (11.3) |
| 3 | Name-screen report shows no match with real office-holders |
| 4 | World facts and organisation file checked within the last 14 days |
| 5 | Answer key complete; question set agreed |
| 6 | Volumes and distributions within 5% of section 9 |
| 7 | Two full showcase rehearsals run on the pack with no item that jars |
| 8 | A cold reader who knows the sector, not involved in making the data, reads 50 Tier 1 items and rates them believable |
| 9 | Evoenergy's reviewer has seen the organisation list, storylines and a sample, and has no objection |
| 10 | UST legal or risk has approved use of real organisation names under section 3 **[Confirm]** |
| 11 | Every mock seed builds from the pack, and the start-up test passes on it with no tenant (SIM IT-101) |
| 12 | A sample of 20 scenarios gives the same expected result in simulated and sandbox mode **[Proposed]** |

---

## 15. Roles and effort

| Role | Responsibility |
|---|---|
| Data designer (UST) | World, cast, storylines, plan, answer key |
| Domain reviewer | Tier 1 review; realism of utility–government exchanges |
| AI content engineer (UST) | Prompts, generation, checks, regeneration |
| Test lead (UST) | Answer-key scoring, plants, coverage |
| Demo lead (UST) | Rehearsals; what the audience sees |
| Evoenergy reviewer | Comfort check on names, storylines and sample |

Indicative sequence **[Proposed]**: world and cast, 1 week; storylines and plan, 1 week; generation and checks, 1 week; review and fixes, 1.5 weeks; load and rehearsals, 0.5 week.

---

## 16. Open items

| # | Item | Needed from |
|---|---|---|
| D1 | Who reviews for Evoenergy, and when | You, Evoenergy |
| D2 | Approval to use real organisation names under the section 3 rules | UST legal or risk; Evoenergy |
| D3 | Whether real suburb and precinct names may be used | You |
| D4 | Client roles list (FS O2); the example uses "Distributor" as a placeholder | Evoenergy S&E |
| D5 | Where the ICRC sits (FS O6); data supports either by setting | Evoenergy S&E |
| D6 | Domain reviewer: who has utility–government experience | UST |
| D7 | AI tool used to write the data (SYN-GEN-04) | UST |
| D8 | Current government structure, office-holder lists, calendars and fictional phone ranges, to be checked at generation | Data designer |
| D9 | Proposed targets in 10.3 | Design workshop |
| D10 | Update the Integration Simulation Specification for the changes in 1.3 | Done in v1.4 |
| D11 | Seed file format for each mock service (SIM-MCK-15) | Data designer, mock engineer |
| D12 | Volumes for the wider-backend data (8.3) and the local pack (9.1) | Design workshop |
| D13 | What the generic SaaS, database and reporting data stands for, once products are named (FS open item O19) | UST product owner, Evoenergy |
| D14 | Number of simulated Evoenergy accounts: section 5.3 says 45, the personas in SIM 6.2 add up to 39 | UST |
| D15 | The example email in 8.2 is dated T−9 days but is labelled beat B3, which the storyline places at T−12 months, and is also used as the live showcase email (12.1). Decide which is right and correct the example | Data designer |
| D16 | Dates are re-based to T at every load (SYN-TIM-01), but section 7.4 ties the government restructure to a real date. Say how facts with real dates stay true after re-basing | Data designer |

---

## 17. Changes in v1.1

| Change | Why |
|---|---|
| Companion document versions updated | They named superseded versions |
| Sections 13.1 and 13.2 extended; D11 added | The data pack now seeds mock services for every backend as well as the simulation tenant (Integration Simulation Specification v1.3) |

---

## 18. Changes in v1.2

| Change | Why |
|---|---|
| SYN-PRN-09 and 10 added | One pack in two forms; data for every backend |
| Content types 24 to 28 added; sections 8.3 (SYN-EXT-01 to 05) and 8.4 (SYN-SEED-01 to 06) added | Data for the 26 connectors and their mocks did not exist |
| Local pack, new plants, SYN-KEY-06, SYN-CHK-15 to 19, coverage rows, acceptance gates 11 and 12 added | So the new connector and mock tests have data and the seeds are checked |
| Section 1.3 note; D10 closed; D12 to D14 added | The simulation specification now carries the changes; a mismatch in account numbers is recorded |

---

## 19. Changes in v1.3 (alignment review)

| Change | Why |
|---|---|
| Y4, SYN-SAF-11, pipeline step 9, SYN-SEED-01 reworded | They still said Microsoft services are only real and the data lives only in tenants |
| Never-contacted people: one wording | Two sections disagreed |
| Write attempts tied to SIM IT-119 (MVP) and IT-62 (Release 2) | The two scenarios expect different results |
| D15, D16 added | An inconsistent example and a re-basing question, recorded for the data designer |
