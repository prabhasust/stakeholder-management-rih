# Clarifications — F-017 Outlook mail and calendar connectors

**Ready for review.** All eight questions are decided. Spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04) is the written decision for Q1 to Q8, given by the coordinator agent acting for the product owner under the overnight delegation of 4 December 2026. Each decision is the most restrictive option. It adds no credential, scope, service identity or data class. The product owner and the security lead may widen any of them later by change request. Spec feedback 2 (`review/spec-feedback-2.md`, 2026-12-05) restates feedback 1 word for word; nothing in it changes a decision below. Spec feedback 3 (`review/spec-feedback-3.md`, 2026-12-05) confirms that every feedback 1 decision stands, and keeps Q3 for this build. The delegation is not recorded in `governance/approvals/` or `governance/decisions/`, so approving G2 is what confirms these as a person's decisions.

No clarification marker is left in `spec.md`, and no "assumed - pending review" line is left either. Two open items are for people, and neither blocks F-017:

- OI-08 is the source conflict found while answering Q2. It is for the security lead, and F-017 takes neither side.
- OI-09 is the baseline effect of Q3 on IT-06 and on SIM §5.5 "Correspondence". It is for the catalogue owner and the product owner, and F-017 builds to Q3 as decided.

The options below are kept as the record of what was weighed.

## Q1: Which Outlook capture option does the mail connector serve?

**Why it matters**: FS-CAP-01 leaves open item O1 open: (a) an Outlook add-in, or (b) a "Save to Hub" category picked up by the mail connector. Option (b) needs a standing read of the mailbox (list by category, mail change notifications under IT-114). That is a wider mailbox read than option (a) needs. NFR-PRV-03 and MS-07 say mailbox access is the user's own, opt-in and revocable.

| Option | Answer | Implications |
|---|---|---|
| A | Read one chosen message by reference, with its attachments. No list, search, category pick-up or mail notifications | Serves both O1 options' core read; the least mailbox access. If O1 picks (b), a change request adds the category read and mail notifications |
| B | Build A plus the category pick-up and mail change notifications now | Covers option (b) in advance, but builds a standing mailbox read before O1 is decided |
| C | Wait for O1 before specifying CON-02 | Blocks F-018 and F-020, which both start from a saved email |

**Decision (2026-12-04, feedback 1 item 9)**: A.
**Applied in**: Clarifications; Story 1 scenarios 1 and 3; Story 4 scenario 5; FR-002, FR-025; coverage rows CON-02, FS-CAP-01, SIM §5.16 Mail row, IT-114; OI-04.

## Q2: Whose access does a calendar read use when no user is signed in?

**Why it matters**: calendar matching runs after a meeting in the background service (D18), often with no user present. Approved sources disagree on work with no user present:

- **Allow it with a service identity**:
  - D19 @ FS v1.5: "Work with no user present … uses a service identity with the least permission, listed with its reason in the connector inventory".
  - D12 @ FS v1.5: "work with no user present uses a listed service identity (D19)".
  - NFR-SEC-A11 @ NFR v1.5: "Work with no user present shall use a service identity with the least permission, listed with its reason in the connector inventory (D19)".
- **Do not allow it for calendars**:
  - NFR-SEC-A07 @ NFR v1.5: "Microsoft Graph permissions shall be delegated (acting as the user) for mailbox and calendar. No application-wide mailbox read permission."
  - graph-permission-register.yaml v2.7.0: `Calendars.Read` is in `banned_application_scopes` ("allowed only as delegated (own account); never application-wide").
  - SIM v1.5 §3.2: CON-03 is not in the service-identity table.
  - FS-CAP-03 @ FS v1.5: "[Confirm: runs on each user's own connection, with no tenant-wide mailbox permission]".

Reading "as the user" while the user is absent would also need a standing delegated grant (an offline token) for each opted-in user. The register has no such entry, and MS-06 requires one before use.

| Option | Answer | Implications |
|---|---|---|
| A | The opted-in user's own delegated permission, held as a standing grant between sign-ins | Needs an offline token per user that no register entry approves (MS-06); settles the source conflict without raising it |
| B | A service identity with an application permission, filtered to opted-in users | Banned by the register and by NFR-SEC-A07; would need a human-owned file change |
| C | Read only while the user is signed in, in their own session, with their delegated token | Takes neither side of the conflict; FS-CAP-03's "within 30 minutes of the meeting ending" for users who are not online becomes F-018's question, after OI-08 |

**Decision (2026-12-04, feedback 1 item 1)**: C. F-017 makes no calendar read while the user is not signed in. It uses no service identity, holds no standing delegated grant and holds no offline token for any user. A calendar read happens only in a signed-in user's own session, with their delegated token, for that user's own calendar. The conflict is recorded as **OI-08**, owned by the security lead and due before any feature adds matching with no user present (F-018 / FS-CAP-03). D19 and D12 are no longer cited as sources for "never a service identity". The D19 coverage row is Partial, with OI-08 as its reason.

**Where the state lives (feedback 1 items 2 and 7)**: the connector stays stateless (CF-04). The calling service (F-018, through F-012's background service where it runs scheduled work) holds:

- the subscription records and their client state values;
- the change points;
- the opt-in record;
- the stopped-user list.

The calling service passes the expected client state and the user's opt-in state to the connector on each call or notification. The connector checks only against what its caller supplies.

**Applied in**: Clarifications; Story 2 scenario 5; Story 3 (intro, scenarios 1 to 3 and 6); FR-001, FR-005, FR-009, FR-010, FR-012; SC-004; Key entities; Actors and access; edge cases; coverage rows D12, D18, D19, NFR-SEC-A11, FS-CAP-02, FS-CAP-03, SIM §13; A-03, A-06; OI-06 (closed), OI-08.

## Q3: May the mail and calendar targets carry classes above those the catalogue lists?

**Why it matters**: SYS-002 lists `general`, `general-personal` and `sensitive`. SYS-021 lists `general` and `general-personal`. The permission register lists `sensitive` and `general-personal` for `Mail.Read`, and only `general-personal` for `Calendars.Read`. IT-06 (SIM v1.5) expects a restricted letter attached to government mail. **Observed**: pack 2.5.0 seeds 1 restricted item in `sys-002.json`, and 12 sensitive and 5 restricted items in `sys-021.json`. This is F-043's open item S1, which belongs to the catalogue owner.

Option B also removes two things the baseline asks for:

- SIM v1.5 §5.5, row "Correspondence": "PDF letters attached to emails from Gov-Sim, with a restricted marking on some".
- IT-06 (SIM v1.5): "Email save with restricted letter … Document lands in the restricted folder with label".

In simulated mode those emails exist only in this feature's mail mock. Under option B, therefore, no feature can meet IT-06 or the restricted part of the Correspondence row through mail. F-043 Story 3 scenario 3 (a restricted letter played as an attachment to a government email) also loses its input. S1's owner, the catalogue owner, must accept that loss. All of this is one open item, **OI-09**, for the catalogue owner and the product owner, due before F-018's spec gate. Its choices are (a) reverse Q3 for SYS-002 by catalogue change, or (b) retire or reword IT-06 by baseline change request.

| Option | Answer | Implications |
|---|---|---|
| A | The catalogue owner adds `restricted` to SYS-002, and `sensitive` and `restricted` to SYS-021 | Catalogue change (human-owned); the seeds stay as they are |
| B | The catalogue stays as it is; the pack is changed so that mail and calendar items carry only the listed classes | Pack generator change in F-017; IT-06 and the restricted part of the Correspondence row cannot be met through mail (OI-09) |
| C | Add only `restricted` to SYS-002 (letters); calendar bodies stay at the listed classes | A mixed answer; catalogue change for SYS-002 only |

**Decision (2026-12-04, feedback 1 item 3)**: B. The mail and calendar targets carry only the classes that the catalogue and the permission register list. Mail carries nothing above `sensitive`. Calendar carries nothing above `general-personal` (`Calendars.Read`). The pack generates nothing above those classes, and every seed item is checked against them. The "not checked" wording is removed. The effect on IT-06, on the Correspondence row and on F-043 scenario 3 is recorded as **OI-09**, for the catalogue owner and the product owner, due before F-018's spec gate. The choices are to reverse Q3 for SYS-002 by catalogue change, or to retire or reword IT-06 by baseline change request. F-043's item S1 is not closed by Q3. A-05, which left IT-06 to F-018, is withdrawn (independent spec review, pass 2).
**Confirmed (2026-12-05, feedback 3 item 1)**: Q3 stands for this build, with no catalogue change. The Correspondence coverage row is split: the letters are Covered, and the restricted part is Out of scope with Decision Q3 as the reason.
**Applied in**: Clarifications; FR-020, FR-039; Story 4 scenarios 14 and 25; Story 7 scenario 6; SC-008; Data and classification (calendar event row basis "permission register (`Calendars.Read`: general-personal)", feedback 1 item 8); Integration touchpoints; edge cases; coverage rows SYS-002, SYS-021, IT-05, IT-06, SIM §5.5 "Correspondence", NFR-INT group; A-05 (withdrawn), A-08; OI-02 (closed), OI-09.

## Q4: Does F-017 build the mail connector's "send notification mail to hub users" operation?

**Why it matters**: SIM §3.2 gives CON-02 a second purpose, "sends notification mail to hub users", acting as the service. The SYS-002 catalogue entry says `acts_as: signed-in user (delegated, own mailbox only)`. **Observed**: the permission register has no `Mail.Send` entry.

| Option | Answer | Implications |
|---|---|---|
| A | No. F-017 only reads and sends nothing. Notification mail is built with F-032 | No send permission needed now; the SIM-versus-catalogue difference on identity is left for a person to settle before F-032 (OI-05) |
| B | Yes, F-017 builds send-to-hub-users as the service | Needs a `Mail.Send` register entry and an ADR for a service identity |
| C | Yes, as the signed-in user (delegated) | Needs a `Mail.Send` delegated entry; scheduled sends have no user present |

**Decision (2026-12-04, feedback 1 item 9)**: A. F-017 has no notification-send operation.
**Applied in**: Clarifications; Story 1 scenario 3; Story 4 scenario 5; Story 7 scenario 12; FR-002, FR-022, FR-025; coverage rows CON-02 (send), IT-12, IT-14, IT-20; OI-05.

## Q5: Which calendar events are never returned?

| Option | Answer | Implications |
|---|---|---|
| A | Skip private, confidential and personal events on every route. Return nothing of them; the caller learns only a count | The most restrictive |
| B | Skip only private and confidential, as FS-CAP-05 names them | Personal events could reach capture |
| C | As A but with no count | Harder to test that skipping happened |

**Decision (2026-12-04, feedback 1 item 9)**: A.
**Applied in**: Clarifications; Story 2 scenario 2; Story 3 scenario 5; Story 5 scenario 3; FR-008; SC-002; Story 4 scenario 13.

## Q6: Which kinds of attachment does the mail connector read?

| Option | Answer | Implications |
|---|---|---|
| A | Return file attachments (inline images marked inline) with their content. List attached items and links by name and kind only, marked "not read" | No extra permission |
| B | Also read attached messages and events | More content; same permission |
| C | Also fetch linked files | Needs a files permission not in the register |

**Decision (2026-12-04, feedback 1 item 9)**: A.
**Applied in**: Clarifications; Story 1 scenarios 1 and 5; Story 5 scenario 5; FR-004; Key entities; Story 4 scenario 12.

## Q7: How many items, and of which kinds, must the mail and calendar seeds hold?

| Option | Answer | Implications |
|---|---|---|
| A | At least one item of each kind the tests need (Story 4 scenarios 12 and 13), the pack's access plants, 2 fault fixtures per mock, the email injection traps and at least one canary per mock. A test compares the counts | Follows F-005 Q1 and F-007 Q6 |
| B | Pilot volumes now | Overlaps F-048 |
| C | Local-pack volumes now | Duplicates F-048's scope |

**Decision (2026-12-04, feedback 1 item 9)**: A. Feedback 1 item 4 adds a count: exactly half of the pack's engagers are opted in to calendar matching and half are not (SIM §6.2). Story 4 scenario 13 asserts that count from the answer key. With an odd number of engagers, the one left over is not opted in (A-07, the most restrictive choice).
**Applied in**: Clarifications; Story 4 scenarios 12 and 13; FR-034, FR-035; SC-008; coverage rows SIM §6.2, SIM §6.4, SYN §9.1 and §9.2.

## Q8: What request limit must the connectors keep 50% headroom under (NFR-PERF-10)?

**Observed**: the SYS-002 and SYS-021 catalogue entries hold no request limit, and SIM v1.5 gives no numeric request limit for mail or calendar.

| Option | Answer | Implications |
|---|---|---|
| A | Each connector gets its own limiter, tested with a test-only limit. Headroom is measured at F-036 | Consistent with F-005 and F-007 |
| B | Use Microsoft's published limit as the target now | Not an approved source |
| C | The catalogue owner records a limit before G3 | A human-owned file change |

**Decision (2026-12-04, feedback 1 items 6 and 9)**: A. The mocks use limits from the approved SIM spec: the throttled fault mode answers HTTP 429 with a retry time (SIM-MCK-05, SIM-M365-02). SIM gives no numeric limit at which a mock throttles on its own. That limit is therefore a setting, and its value is labelled **Proposal** with its reason (P-05). Microsoft's documentation is not cited as a source.
**Applied in**: Clarifications; Story 4 scenario 3; Story 7 scenario 10; NFR-002; FR-027; P-05; OI-07.

## Other review findings, decided

| Finding | Decision | Applied in |
|---|---|---|
| IT-109 coverage row (feedback 1 item 5) | IT-109 is the model for the access-plant tests only (SYN §9.6). It is not a mail or calendar test. The mail and calendar IT ids are IT-103, IT-104 and IT-08 | Coverage row IT-109; FR-033; SC-001; Story 4 scenario 11 |
| Calendar event row basis (feedback 1 item 8) | Permission register (`Calendars.Read`: general-personal) | Data and classification |
| Review pass 2, blocking: Q3 drops IT-06 and the Correspondence row without saying so | Shown to the approver; open item OI-09 replaces A-05. Q3 itself is unchanged | Clarifications Q3; FR-020, FR-039; edge cases; coverage rows IT-06, SIM §5.5 "Correspondence", SYS-002; OI-02, OI-09; `review/impact.md` |
| Review pass 2: Story 4 scenario 5 said "defaults" | Now "Decisions Q1, Q4" | Story 4 scenario 5 |
| Review pass 2: the delegation is not recorded | Approving G2 confirms the decisions; noted in the spec's labels line and above | Labels line |
| Review pass 2: subscription removal at opt-out may fail | The caller gets the shared error, and later notifications passed with "opted out" are refused until the subscription expires (Proposal P-06) | FR-010; Story 3 scenario 6; edge cases |
| Self-check after feedback 2 | CF-02 and CF-05 are given requirements, and the CF row is split by id. MS-30 maps to NFR-003. Manifest decision 5 and SYN-SAF-01, 02, 06 and 09 are applied (A-09, the most restrictive). The remaining "default" wording is removed | FR-015, FR-017, FR-038; Story 7 scenarios 1, 8; Story 4 scenario 24; coverage table |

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
| `specs/017-outlook-mail-and-calendar/review/spec-feedback-1.md` | Feedback 1, 2026-12-04 | `019092bb3c24` |
| `specs/017-outlook-mail-and-calendar/review/spec-feedback-2.md` | Feedback 2 (restates feedback 1) | `d74e8cd9d815` |
| `specs/017-outlook-mail-and-calendar/review/spec-feedback-3.md` | Feedback 3, 2026-12-05 | `958050ad0644` |
| `specs/017-outlook-mail-and-calendar/reviews/spec-review.md` | Pass 2 | `e0c6024682af` |
| `governance/baseline/BASELINE-MANIFEST.md` (decision 5) | Unversioned | `11ac1faacfb9` |
