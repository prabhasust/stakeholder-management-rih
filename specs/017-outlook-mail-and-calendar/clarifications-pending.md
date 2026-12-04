# Clarifications pending — F-017 Outlook mail and calendar connectors

**Needs input.** Eight questions that no approved source answers. For seven of them (Q1, Q2, Q4 to Q8), the recommended default is applied in `spec.md`, marked **(assumed - pending review)**, so the spec is complete. None of them is a person's decision. A person confirms or changes each one at the spec gate (G2). Each default is the most restrictive option, the cheapest to reverse and the closest to the approved baseline (`prompts/clarify-headless.md`, step 3).

One question (Q3) is left open as a `[NEEDS CLARIFICATION]` marker in FR-020. Two approved sources disagree: IT-06 (SIM v1.5) expects a restricted letter to arrive attached to government mail, but the SYS-002 catalogue entry does not list `restricted`. Settling it would also mean changing the catalogue, which is human-owned. Step 3 lists both as reasons to leave a question open.

## Q1: Which Outlook capture option does the mail connector serve?

**Why it matters**: FS-CAP-01 leaves open item O1 open: (a) an Outlook add-in, or (b) a "Save to Hub" category picked up by the mail connector. Option (b) needs a standing read of the mailbox (list by category, mail change notifications under IT-114). That is a wider mailbox read than option (a) needs. NFR-PRV-03 and MS-07 say mailbox access is the user's own, opt-in and revocable.

| Option | Answer | Implications |
|---|---|---|
| A | Read one chosen message by reference, with its attachments. No list, search, category pick-up or mail notifications | Serves both O1 options' core read; the least mailbox access. If O1 picks (b), a change request adds the category read and mail notifications |
| B | Build A plus the category pick-up and mail change notifications now | Covers option (b) in advance, but builds a standing mailbox read before O1 is decided |
| C | Wait for O1 before specifying CON-02 | Blocks F-018 and F-020, which both start from a saved email |

**Recommended default**: A. It is the least access, it serves either option, and it can be extended by a change request.
**Applied in**: Clarifications; Story 1 scenarios 1 and 3; Story 4 scenario 5; FR-002, FR-025; coverage rows CON-02, FS-CAP-01, SIM §5.16 Mail row, IT-114; OI-04.
**If another option is chosen**: B adds list-by-category and mail subscription operations to FR-002, the mail mock's notification lifecycle to FR-025, and IT-114 for CON-02 to Story 3. C stops this spec until O1 is decided.

## Q2: Whose access does a calendar read use when no user is signed in?

**Why it matters**: calendar matching runs after a meeting in the background service (D18), often with no user present. The register bans `Calendars.Read` as an application permission, and NFR-SEC-A07 and MS-07 forbid application-wide calendar reads. FS-CAP-03 asks the team to "[Confirm: runs on each user's own connection, with no tenant-wide mailbox permission]". It is also not yet decided where the opt-in check sits.

| Option | Answer | Implications |
|---|---|---|
| A | The opted-in user's own delegated permission, given at opt-in and ended at opt-out. If it has lapsed, the read is refused as "not signed in", with no fallback. The opt-in check and its log sit with the calling service (F-018). The connector offers "stop for a user" | Matches NFR-SEC-A07, MS-07, CF-04. The own-connection platform check is proved in the sandbox by a person (OI-06) |
| B | A service identity with an application permission, filtered to opted-in users | Banned by the register and by NFR-SEC-A07; would need a human-owned file change |
| C | Read only while the user is signed in | Cannot meet FS-CAP-03's "within 30 minutes of the meeting ending" for users who are not online |

**Recommended default**: A. It is the only option inside the register and the guardrails.
**Applied in**: Clarifications; Story 2 scenario 5; Story 3 scenario 6; FR-005, FR-010; Actors and access; edge cases.
**If another option is chosen**: B cannot be applied without the security lead changing the register and an ADR. C narrows FR-005 and moves the 30-minute measure risk to F-018.

## Q3: May the mail and calendar targets carry classes above those the catalogue lists? (OPEN)

**Why it matters**: SYS-002 lists `general`, `general-personal` and `sensitive`. SYS-021 lists `general` and `general-personal`. IT-06 (SIM v1.5) expects a restricted letter attached to government mail. **Observed**: pack 2.5.0 seeds 1 restricted item in `sys-002.json`, and 12 sensitive and 5 restricted items in `sys-021.json`. Under SIM-MCK-10 and NFR-INT-08, the connector would have to drop those fields, so the IT-48 data-class test cannot pass on them. This is F-043's open item S1, and the roadmap says it must be settled before F-017 reaches G3.

| Option | Answer | Implications |
|---|---|---|
| A | The catalogue owner adds `restricted` to SYS-002, and `sensitive` and `restricted` to SYS-021 | Catalogue change (human-owned); the seeds stay as they are |
| B | The catalogue stays as it is; the pack is changed so that mail and calendar items carry only the listed classes, and restricted letters reach the hub only through the document store | Pack generator change in F-017; IT-06 must then be re-read by its owner |
| C | Add only `restricted` to SYS-002 (letters); calendar bodies stay at the listed classes and the pack is changed for SYS-021 | A mixed answer; catalogue change for SYS-002 only |

**Recommended default**: none applied. Two approved sources conflict (A4 rule 4), and options A and C change a human-owned file. Until it is settled, the data-class check on those seed items is reported "not checked" and the run is not a pass, as in F-043.
**Applied in**: FR-020 (`[NEEDS CLARIFICATION]`); Data and classification; Integration touchpoints; OI-02.
**Owner**: architect (catalogue owner), before G3.

## Q4: Does F-017 build the mail connector's "send notification mail to hub users" operation?

**Why it matters**: SIM §3.2 gives CON-02 a second purpose, "sends notification mail to hub users", acting as the service. The SYS-002 catalogue entry says `acts_as: signed-in user (delegated, own mailbox only)`. **Observed**: the permission register has no `Mail.Send` entry. The brief only rules out sending to people outside the hub's users. `features.yml` lists F-032 (notifications) as depending on F-017.

| Option | Answer | Implications |
|---|---|---|
| A | No. F-017 only reads and sends nothing. Notification mail is built with F-032 | No send permission needed now; the SIM-versus-catalogue difference on identity is left for a person to settle before F-032 (OI-05) |
| B | Yes, F-017 builds send-to-hub-users as the service | Needs a `Mail.Send` register entry and an ADR for a service identity (both human decisions); runs into the catalogue's `acts_as` |
| C | Yes, as the signed-in user (delegated) | Needs a `Mail.Send` delegated entry; reminders and digests are sent on a schedule (SIM §3.2) with no user present, so this does not fit |

**Recommended default**: A. It is the most restrictive. It changes no human-owned file and it avoids choosing between two sources that disagree.
**Applied in**: Clarifications; Story 1 scenario 3; Story 4 scenario 5; Story 7 scenario 12; FR-002, FR-022, FR-025; coverage rows CON-02 (send), IT-12, IT-14, IT-20; OI-05.
**If another option is chosen**: B or C adds a send operation, a send permission, a story with scenarios for "hub users only", and a mock send. It must be settled with the security lead first.

## Q5: Which calendar events are never returned?

**Why it matters**: FS-CAP-05 says "Private and confidential-marked calendar events shall never be offered". Outlook also has a "personal" marking. It is also open whether the caller learns anything about the skipped items.

| Option | Answer | Implications |
|---|---|---|
| A | Skip private, confidential and personal events on every route (list, read, change read, notifications). Return nothing of them; the caller learns only a count | The most restrictive; the count lets F-018 explain gaps without content |
| B | Skip only private and confidential, as FS-CAP-05 names them | Personal events could reach capture |
| C | As A but with no count | Slightly less information; harder to test that skipping happened |

**Recommended default**: A.
**Applied in**: Clarifications; Story 2 scenario 2; Story 3 scenario 5; Story 5 scenario 3; FR-008; SC-002; Story 4 scenario 13.
**If another option is chosen**: B removes "personal" from FR-008, SC-002 and the seed counts. C drops the count from FR-008.

## Q6: Which kinds of attachment does the mail connector read?

**Why it matters**: CON-02 reads email "with attachments". Outlook has file attachments (inline images included), attached messages or events, and links to files kept elsewhere. Reading a linked file would need a second permission.

| Option | Answer | Implications |
|---|---|---|
| A | Return file attachments (inline images marked inline) with their content. List attached items and links by name and kind only, marked "not read" | No extra permission; the user can be told what was not saved |
| B | Also read attached messages and events | More content and more parsing; same permission |
| C | Also fetch linked files | Needs a files permission not in this feature (and a register change) |

**Recommended default**: A.
**Applied in**: Clarifications; Story 1 scenarios 1 and 5; Story 5 scenario 5; FR-004; Key entities; seed counts (Story 4 scenario 12).
**If another option is chosen**: B widens FR-004 and the seed. C needs a register change and a link to F-007.

## Q7: How many items, and of which kinds, must the mail and calendar seeds hold?

**Why it matters**: SIM §6.4 gives pilot volumes (3,000 emails, 1,200 events). F-048 brings the pack to Local size. The product owner chose a "minimum per kind the tests need" pattern for the records seed (F-005 Q1, option B) and confirmed it for the documents seed (F-007 Q6).

| Option | Answer | Implications |
|---|---|---|
| A | At least one item of each kind the tests need (Story 4 scenarios 12 and 13), the pack's CON-02 and CON-03 access plants, 2 fault fixtures per mock, the email injection traps and at least one canary per mock. A test compares the counts | Follows the earlier decisions; small, fast seeds |
| B | Pilot volumes now | Larger generator work in F-017; overlaps F-048 |
| C | Local-pack volumes now | Duplicates F-048's scope |

**Recommended default**: A.
**Applied in**: Clarifications; Story 4 scenarios 12 and 13; FR-034; SC-008; coverage rows SIM §6.4, SYN §9.1 and §9.2.
**If another option is chosen**: B or C adds volume counts to FR-034 and SC-008.

## Q8: What request limit must the connectors keep 50% headroom under (NFR-PERF-10)?

**Why it matters**: CF-07 and NFR-PERF-10 ask for 50% headroom under the target's request limit. **Observed**: the SYS-002 and SYS-021 catalogue entries hold no request limit. F-005 (DEC-F005-05) and F-007 moved the headroom measure to F-036 in the same situation.

| Option | Answer | Implications |
|---|---|---|
| A | Each connector gets its own limiter, tested with a test-only limit. The mocks throttle at limits copied from Microsoft's documentation, with its date. The headroom measure moves to F-036 (OI-07) | Consistent with F-005 and F-007; no invented number |
| B | Use Microsoft's published limit as the target now | The agent would be choosing a number that no approved source records |
| C | The catalogue owner records a limit before G3 | A human-owned file change; it could still be combined with A |

**Recommended default**: A.
**Applied in**: Clarifications; Story 4 scenario 3; Story 7 scenario 10; NFR-002; FR-027; coverage rows NFR-PERF-10, CF-01 to CF-22; OI-07.
**If another option is chosen**: B or C puts a number into NFR-002 and a headroom test into this feature.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/standards/graph-permission-register.yaml` | v2.7.0 | `d3ee08d550c9` |
| `governance/standards/m365-power-platform-guardrails.md` | v2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | v2.7.0 | `9ec22835bc2e` |
| `features.yml` | Draft backlog | `1e6a6a679132` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
