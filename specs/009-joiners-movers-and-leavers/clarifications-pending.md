# Clarifications pending — F-009 Joiners, movers and leavers

Raised at specify, 2026-12-03, with no person available. Q1 to Q5 were decided by the product owner
(also security lead and architect under WVR-001) in G2 feedback 1
(`review/spec-feedback-1.md`, 2026-12-03); those decisions are recorded below and in `spec.md`.
Q6 arose while applying that feedback; its default is applied in `spec.md`, marked
`(assumed - pending review)`, and is not a person's decision. G2 feedback 2
(`review/spec-feedback-2.md`, 2026-12-03) decided how the Q2 alert is raised and that F-009 takes
F-008's D-Q1 elevation work; Q7 arose while applying it and is handled the same way as Q6. Defaults are chosen as the most
restrictive, cheapest to reverse and closest to the approved baseline (`prompts/clarify-headless.md`
step 3).

## Q1 — Does the one-hour limit apply to every access change, or only to removal?

**Why it matters**: FS-ACC-09's acceptance gives one hour for removal from the group; IT-02 gives one
hour for a joiner; IT-03 (mover) and the acting-role and clearance changes give no time. The answer
sets what every test measures.

| Option | Answer | Implications |
|---|---|---|
| A | One hour for every access change: joiner, mover, role, acting role, clearance, leaver | One rule and one test pattern; closest to FS-ACC-09 ("Joiners, movers and leavers shall update access automatically") read with its acceptance |
| B | One hour for removals only; gains whenever the platform picks them up | Weaker joiner promise; contradicts IT-02 |
| C | A shorter limit (for example 15 minutes) | No baseline source; may need more frequent directory reads and cost |

**Decided**: A (product owner, G2 feedback 1). Applied in FR-002 to FR-007, Stories 1 to 4, SC-001 to SC-005.

## Q2 — What happens when the hub cannot confirm a user's current membership?

**Why it matters**: If the directory, CON-01 or the hub's own pick-up fails, the hub might keep using the
last membership it read. A leaver could then keep access beyond the hour, which breaks FS-ACC-09.

| Option | Answer | Implications |
|---|---|---|
| A | Never use membership older than one hour: a user whose membership is not confirmed within the last hour is refused until it is | Keeps the one-hour promise. **Corrected consequence**: if the hub's own pick-up fails (a CON-01 fault, the scheduled pick-up stopping, a bad setting), sign-in still works but every user is refused once the hour has passed, so the whole hub is unavailable to them; this is not limited to a directory outage |
| B | Keep the last known membership and raise an alert | Better availability; a leaver may keep access for the length of the outage |
| C | Refuse at once on any failed read | Strongest; one transient fault locks everyone out |

**Decided**: A, fail closed (constitution 1.2.0 P7), by the product owner and security lead (G2
feedback 1). **Added by the decision**: when the hub's own pick-up of directory changes is late or
failing, a security alert is raised well before the hour runs out (NFR-SEC-L03, through F-008), so
operations can act before users are refused. Applied in FR-010, FR-025, Story 4 scenarios 4 and 6,
SC-010, SC-011. The alert's timing is Q6.

**How the alert is raised, decided in G2 feedback 2 (Blocking 1, option (i))**: the hub does not raise
alerts; it sends one `flow.failed` security event per outage through F-008's merged route, with
F-008's fixed detail keys only, and F-008's existing "Flow failure" rule turns it into the alert. No
change to F-008. If the pick-up is an F-012 job, F-012's support alert also fires, once per outage.
Applied in FR-025, Story 4 scenarios 6 and 7, SC-011.

## Q3 — What does this feature do to records when their responsible person leaves or moves?

**Why it matters**: IT-04 says "their records remain"; NFR-DAT-09 (Release MVP) says records "stay and
are reassigned". No backlog entry names reassignment, and the brief names only FS-ACC-09. The FS data
model also has an internal person status (Active, Moved, Left) that FS-DQ-03 uses for stale flags.

| Option | Answer | Implications |
|---|---|---|
| A | Records stay, unchanged and visible to others; reassignment and Moved or Left marking are not in F-009 (proposed for F-031, data quality and stewardship) | Inside the brief; no record screens needed; the product owner adds the item to F-031 |
| B | F-009 also prompts an owner to reassign a leaver's records | Adds scope the brief does not have; needs record screens (F-013) and notifications (F-032) |
| C | F-009 lists a leaver's records for the hub administrator | Adds a new surface and a ring-fencing assessment |

**Decided**: A (product owner, G2 feedback 1). P-01 for F-031 also carries this proposal (Wave 1
review X11): on a leaver or mover event, list the person's open commitments, owned relationships and
drafts for their manager to reassign, with no AI and only what the manager may open. Applied in
FR-009, Story 3 scenario 4, SC-006, P-01.

## Q4 — How many directory changes of each kind does the pack hold?

**Why it matters**: Content type 24 names the kinds (joiners, movers between scopes, leavers, acting
roles, one person in two scopes) but gives no counts. SYN 7.3's volumes describe the government cast,
not hub users.

| Option | Answer | Implications |
|---|---|---|
| A | At least one of each kind in FR-019, plus the two history changes (C7 leave, new starter) | Every requirement has data; small and cheap |
| B | Volumes in proportion to SYN 7.3 | No baseline basis for hub users; more data to review |
| C | One change per persona | Large; mostly repeats the same test |

**Decided**: A (product owner, G2 feedback 1). Applied in FR-019, SC-008, SC-009.

## Q5 — Who runs the documents half of IT-03?

**Why it matters**: IT-03 checks that a mover no longer sees the old scope's records **and documents**
(components: Entra, hub, SharePoint). Documents arrive with F-007.

| Option | Answer | Implications |
|---|---|---|
| A | F-009 proves records and every other existing surface; F-007 carries the documents half | No new dependency; IT-03 is complete once F-007 is built |
| B | F-009 depends on F-007 as well and runs all of IT-03 | F-009 waits for F-007 |
| C | Carry the documents half to pilot readiness (F-036) | Later evidence; risk the gap is found late |

**Decided**: B (product owner, G2 feedback 1). F-007 merges before F-009's plan starts, so F-009 runs
all of IT-03, documents included. F-007 is added to the spec's Dependencies; the coordinator updates
`features.yml`. P-02 is withdrawn. Applied in FR-005, FR-020, FR-021, Story 3 scenario 5, SC-003,
Dependencies, Scope coverage.

## Q6 — How long may the hub's pick-up go without a successful read before the security alert is raised?

**Why it matters**: The Q2 decision asks for an alert "well before the hour runs out" but gives no
number, and the baseline gives none (NFR-SEC-L03 says "near real time" for its listed alerts). The
value sets how much time operations have to act before every user is refused under FR-010, and how
noisy the alert is.

| Option | Answer | Implications |
|---|---|---|
| A | 30 minutes without a successful read; a setting whose value must be less than one hour | Leaves operations 30 minutes to act; few false alerts from one slow or throttled read |
| B | 15 minutes | More time to act; more alerts from short faults (for example a throttled read honouring a long retry time) |
| C | 45 minutes | Fewer alerts; only 15 minutes to act, which may not be "well before" the hour |

**Recommended default**: A (assumed - pending review). Owner: product owner and security lead.
**Applied** in FR-025, Story 4 scenario 6, SC-011. If B or C: the number in FR-025, Story 4 scenario 6
and SC-011 changes; nothing else does, because the value is a setting. Feedback 2 restates 30 minutes
when deciding the mechanism, but does not say it confirms Q6, so the mark stays.

## Q7 — Does CON-01's pick-up read support-group membership from the directory?

**Why it matters**: G2 feedback 2 classes support-group membership as `security`, as F-008's
touchpoint table does. The integration catalogue approves SYS-001 (Entra ID, CON-01) for
`general-personal` only. If CON-01 read the support group, it would carry a class its catalogue entry
does not allow.

| Option | Answer | Implications |
|---|---|---|
| A | No. A support administrator's hub access is decided by F-008's active-elevation check (FR-026), so CON-01 neither needs nor carries support-group membership. In simulated mode the change passes only from the privileged access mock to the identity mock (SIM 5.3 "Real effect") | No catalogue change; IT-24, IT-36 and IT-74 are unaffected because none depends on CON-01 reading the support group. The hub never sees the support group through the directory |
| B | Yes, and the catalogue owner adds `security` to SYS-001's data classes before the plan | The hub could also compare the directory with its elevation record (for example to report a failed removal); needs a catalogue change by a person and a residency check for `security` data in SYS-001 |
| C | Yes, but treat the membership as `general-personal` | Contradicts feedback 2 and F-008's class; not recommended |

**Recommended default**: A (assumed - pending review). Owner: product owner and security lead.
**Applied** in FR-027, Integration touchpoints (SYS-001 row), A-05. If B: FR-012 and FR-027 add the
read, the SYS-001 row gains `security`, and the catalogue owner acts first. Nothing in Story 6 changes.

assumed=2 open=0
