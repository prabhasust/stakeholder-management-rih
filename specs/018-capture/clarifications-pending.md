# Clarifications pending — F-018 Capture

Raised at specify, 2026-12-08. **All five were decided at spec gate feedback 1** (`review/spec-feedback-1.md`), each marked "(decided - coordinator under DLG-001, 8 Dec 2026)". These are the coordinator agent's decisions as product owner delegate, not the product owner's own; the product owner reviews them before any push and before G7. No question is pending and no `[NEEDS CLARIFICATION]` marker remains. The options below are kept as the record.

| Question | Decision (decided - coordinator under DLG-001, 8 Dec 2026) | Still open for a person |
|---|---|---|
| Q1 | A: one chosen email or meeting, saved through the Outlook add-in; the mailbox is never watched | - |
| Q2 | A, for this build: reads only on a request from the user's signed-in app; the 30 minutes holds only for signed-in users | Option B, a stored grant (OI-05) |
| Q3 | C, for this build: attachments take the user's chosen sensitivity; IT-06 with a seeded restricted letter is not met | Option B, baseline change request (OI-06) |
| Q4 | A: no AI in F-018 | - |
| Q5 | A: references only; the attachment is lost if the email is deleted first | - |

## Q1 — Which Outlook capture option does FS-CAP-01 use? (FS open item O1; F-017 OI-04)

**Why it matters**: FS-CAP-01 leaves open whether the one-click save is (a) an Outlook add-in or (b) a "Save to Hub" category picked up by the mail connector. Option (b) means the hub watches each user's mailbox for the category. That needs a list read of the mailbox and mail change notifications, which F-017's connector does not offer (F-017 Decision Q1). It also widens what the hub sees. F-017 OI-04 asks for this to be settled before F-018's plan.

| Option | Answer | Implications |
|---|---|---|
| A | The user's own "Save to Hub" action on one chosen email in Outlook (option (a)). The hub learns only that message's reference | Matches F-017's connector as built. The hub never watches the mailbox. Needs an Outlook surface, which the plan designs; the Outlook button itself is checked by a person in the sandbox |
| B | A "Save to Hub" category, picked up by the mail connector (option (b)) | A change request to CON-02 adds a category read and mail change notifications (F-017 Q1, IT-114 for CON-02). The privacy assessment widens (a standing mailbox watch) |
| C | Both | The cost of A and B together |

**Decision: A** (decided - coordinator under DLG-001, 8 Dec 2026). Least access and no standing mailbox read. Meetings are saved the same way (FR-038).
**If you pick B or C**: a change request to F-017 (CON-02 operations and mock), FR-001 rewritten, a new D12 privacy review, and more pack cases for category pick-up.

## Q2 — May calendar matching read a user's calendar while that user is not signed in? (F-017 OI-08)

**Why it matters**: FS-CAP-03 and NFR-PERF-07 want a matched meeting in the inbox within 30 minutes of its end, and D18 puts matching in the background service. When the user is not signed in, there is no user token to read with. The approved sources conflict:

- **Allow a service identity for work with no user present**: D12 and D19 @ FS v1.5 ("Work with no user present … uses a service identity with the least permission, listed with its reason in the connector inventory"); NFR-SEC-A11 @ NFR v1.5.
- **Forbid it for calendar**: NFR-SEC-A07 @ NFR v1.5 ("Microsoft Graph permissions shall be delegated (acting as the user) for mailbox and calendar"); `graph-permission-register.yaml` v2.7.0 (`Calendars.Read` in `banned_application_scopes`: "allowed only as delegated (own account); never application-wide"); SIM v1.5 §3.2 (CON-03 is not in the service-identity table); FS-CAP-03 "[Confirm: runs on each user's own connection, with no tenant-wide mailbox permission]".

| Option | Answer | Implications |
|---|---|---|
| A | Signed-in session only: matching reads only with the user's own token while they are signed in. Meetings that end while they are signed out are matched at their next sign-in | No new identity or grant. The 30-minute measure holds only for users signed in at the meeting's end. IT-07 passes with the engager signed in |
| B | A standing delegated grant per opted-in user (a stored refresh token), used by the background service | Meets 30 minutes for everyone. Needs MS-06 consent records, secure token storage, a threat-model update and the security lead's approval. Revocation must be proved at opt-out |
| C | A service identity with application `Calendars.Read`, filtered to opted-in users | Contradicts NFR-SEC-A07 and the register (banned). Not acceptable without a baseline change |

**Decision: A, for this build** (decided - coordinator under DLG-001, 8 Dec 2026), applied in FR-009. The stricter source applies. Change notifications are not used.
**Open item OI-05** (does not block G2): the security lead owns the source conflict and option B.
**If B is chosen later**: FR-009 changes, an ADR and a G3 change request for token storage, the permission register gains consent records (human-owned), and new threat and privacy rows are added.

## Q3 — How is IT-06 met while every mail item stays at or below `sensitive`? (F-017 OI-09)

**Why it matters**: IT-06 @ SIM v1.5 expects "Email save with restricted letter … Document lands in the restricted folder with label". SIM v1.5 §5.5 "Correspondence" seeds "PDF letters attached to emails from Gov-Sim, with a restricted marking on some". F-017 Decision Q3 (confirmed by its feedback 3) keeps SYS-002 / `Mail.Read` at or below `sensitive`, so the pack cannot seed a restricted letter in the mail. F-017 OI-09 is due before this spec gate.

| Option | Answer | Implications |
|---|---|---|
| A | Catalogue change: SYS-002 `data_classes` and `Mail.Read` in the permission register gain `restricted`, and the pack seeds restricted letters | Human-owned files change (catalogue and register). F-017's class checks and pack caps change. IT-06 is met as written |
| B | Baseline change request: retire or reword IT-06 and the restricted part of the Correspondence row (for example, "the user marks the interaction restricted; the letter lands in the restricted folder") | Baseline change request (human-owned). FR-023's interim becomes the requirement |
| C | Leave as is: IT-06 is recorded as not met for this build | A known gap in the end-to-end suite (F-036) |

**Decision: C, for this build** (decided - coordinator under DLG-001, 8 Dec 2026), applied in FR-023 and User Story 5 scenario 2: attachments take the sensitivity the user gives the interaction. The restricted folder and label are proved with a user-chosen restricted level. IT-06 with a seeded restricted letter is not met. This settles F-017 OI-09 at this gate.
**Open item OI-06**: option B, a baseline change request, is drafted later for the owners.

## Q4 — Does F-018 itself propose AI values, or structure pasted notes with AI? (FS-CAP-06, FS-CAP-07)

**Why it matters**: FS-CAP-06 lists proposed summary, sentiment, topics, roles and deadlines, and FS-CAP-07 says AI proposes a structured interaction from pasted notes. FS-AIC-01 to 05 (AI capture, F-020) cover the same AI proposals for "email, meeting and pasted note sources", with the AI Suggestion log and the sentiment privacy gate. F-020 depends on F-018 and on F-019. Design-system §12.3 shows AI chips on the capture screen.

| Option | Answer | Implications |
|---|---|---|
| A | No AI in F-018. Pre-fill only what the source states and the people matched by work email. The other fields start empty. F-020 adds AI suggestions to the same screen | Clean split with F-020. No AI governance work here beyond the pack text. FS-CAP-06 and FS-CAP-07 are Partial until F-020 |
| B | F-018 calls the assistant (F-019) for summary and topics; F-020 adds the rest | Duplicates F-020's scope. Needs the AI Suggestion log (FS-AIC-03) here, and NFR-AI approvals |
| C | F-018 builds all of FS-AIC | F-020 becomes empty, and its high-risk review moves here |

**Decision: A** (decided - coordinator under DLG-001, 8 Dec 2026). Closest to the roadmap's dependency order, and the cheapest to reverse.
**If you pick B or C**: FR-004, FR-011, FR-014 and FR-025 gain AI behaviour, the AI flag triggers NFR-AI-11 and NFR-AI-12, and F-020's brief shrinks (a roadmap change).

## Q5 — What happens to an attachment when the document store cannot take it at confirm? (IT-122)

**Why it matters**: IT-122 expects "The record is saved; the document is queued and stored after recovery". CON-05 keeps no queue (F-007 Q3). The roadmap's proposed hold-aside condition says no business job may hold content aside until DEC-F012-02 (durable stores) closes, because P20 forbids open-ended copies.

| Option | Answer | Implications |
|---|---|---|
| A | Save the interaction. Mark each attachment "Not stored yet" and keep only the message and attachment references. Store it after recovery by reading it again from the user's mailbox, as the user. Alert support when retries run out | No content held by the hub. Needs the user's session to re-read (under Q2's interim). If the email is deleted first, the attachment is lost and the user is told |
| B | Hold the attachment content in the background service's hold-aside store until it is stored | Meets IT-122 even if the email is deleted. Needs DEC-F012-02 closed and a retention limit first |
| C | Refuse the confirm until the document store is back | Nothing is half-saved, but it contradicts IT-122 ("The record is saved") |

**Decision: A** (decided - coordinator under DLG-001, 8 Dec 2026). It meets IT-122's outcome without holding content, and keeps P20. Exception to "none lost": a deleted email loses the attachment. Time signed out uses up no retry, and storing uses the interaction's scope and sensitivity at that time.
**If you pick B**: FR-024 changes, it depends on DEC-F012-02, and a retention limit is needed. **If you pick C**: FR-024 changes and IT-122 is recorded as not met.

## Spec gate feedback 2 (pass 2 findings)

Decided in `review/spec-feedback-2.md`, each the most restrictive option, each (decided - coordinator under DLG-001, 8 Dec 2026). None is a pending question.

| Point | Options | Decision | Still open for a person |
|---|---|---|---|
| N1: F-016 refuses a calendar event as a source | (a) approve CR-F016-06; (b) keep the reference from the user's own capture item, "View source" unavailable | (b). FS-INT-05 is Partial | DEC-F016-09, CR-F016-06 (OI-11) |
| N2: pasted notes of a user without the column profile | Refuse "Add notes"; or let them confirm text they cannot see | Refuse. A waiting note item of a user who loses the profile is dismiss only | - |
| N3: access to the four new per-user records | Scope and sensitivity alone; or also owner-only | Owner-only read and write | Access-rule change (OI-10) |
| Duplicates after a scope or clearance is lost | Read old items to detect them; or never read them and allow a new item | Never read them (known limit) | - |

What follows from N3 and is not named in the feedback is a proposal (P-19 in `spec.md`), not a decision.

assumed=0 open=0
