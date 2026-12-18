# Clarifications pending — F-045 Policy and consultation watch

Written at specify on 2026-12-18 with no person available (`prompts/clarify-headless.md`). For each question the recommended default is applied in `spec.md`, marked `(assumed - pending review)`. Each default is the most restrictive option, the cheapest to reverse and the closest to the approved baseline. None changes a human-owned file, needs a waiver or weakens a control. The person confirms or changes each one at G2.

`assumed=5 open=0`

**Spec feedback 1 (coordinator under DLG-001, ruling 5): the recorded defaults for Q1 to Q5 stand.** They are restrictive and weaken no control. Q1 receipt and status only, no tracker; Q2 a fixed rule, no AI; Q3 scope and sensitivity per source (Network, General); Q4 the S&E Lead and the Data Steward act; Q5 once a day, as a setting. Q2 now reads: the rule is worked out for the viewing user, with that user's own access, when they open an item (ruling 1); no identity with no user present reads people or issues. OI-02 stays open with its owners and is not settled in this feature.

New open items from the same feedback (in `spec.md`, Assumptions and proposals): **OI-F045-SVC** (list the watch read as a third no-user service use of SYS-006; Catalogue owner and security lead; before the plan gate, which will not pass while it is open) and **OI-F045-SRC** (approval of real sources; the client, SIM Q7). The privacy-impact run (P-03) is a named item for the plan gate.

**Spec feedback 2 (coordinator under DLG-001, most restrictive option): no new question; `assumed=5 open=0` is unchanged.** Q1 now reads: the receipt's status is read through CON-16 on behalf of the user who opens the watched consultation (or its watch list row), with that user's own access, never by the no-user watch read; it is shown with the time last checked, and a failed read keeps the last known status and says so in words. The no-user watch read has one exact set: it reads CON-15, its own stored watch items and its own read position; it writes only watch items and its read position; it touches no receipt, person, issue, link or other hub record and does not call CON-16. OI-F045-SVC carries that exact set (Catalogue owner and security lead; before the plan gate). Added to the **Proposal** list for the approver (P-01): the effect of a rejection across both items of a pair, and two users deciding one suggestion at once (US2-11).

Related open item, not a question here: **OI-02** (carried from F-037). Catalogue v2.7.0 SYS-023 `purpose`, SIM v1.5 §3.2 row CON-16 and this feature's roadmap brief say CON-16 reads consultations. F-037 Decision Q1 (spec feedback 1, 2026-12-04) says CON-15 reads them, and F-037 built it that way. The spec applies the recorded decision. Its owners are due to update the texts by change request **before this feature's plan**.

---

## Q1 — What this feature uses CON-16 for

**Question**: The brief says this feature "uses the consultation portal connector (CON-16) and its mock". By F-037 Decision Q1, CON-16 can only read a submission's receipt, status and the consultation it answers, by receipt identifier. It cannot list consultations. What should this feature do with CON-16?

**Why it matters**: It sets whether the feature meets the brief, and how far it reaches into FS-R2-05 (submissions tracker), which is not in the pilot build.

| Option | Answer | Implications |
|---|---|---|
| A (default) | A person who lodged a submission by hand records its receipt identifier on the watched consultation; the hub reads and shows the receipt's lodgement time and status through CON-16, on behalf of the user who opens the consultation, with the time last checked; never with no user present | Meets the brief and SIM 5.5 ("the hub's connector reads" the receipt) and gives showcase step 14 "a submission is tracked" in part. Adds one person-entered field. No due date, owner or tracker |
| B | CON-16 is not used; the brief is changed by change request | Smallest feature; contradicts the brief as written; step 14's submission part has no carrier |
| C | Reverse F-037 Q1 so CON-16 lists consultations | Needs a portal consultations interface SIM 5.5 does not have, plus F-037 rework |
| D | Build the FS-R2-05 tracker (due date, owner, status) | Adds scope that the brief and BASELINE-MANIFEST decision 2 do not bring forward |

**Recommended default**: A. It meets the brief with read only use, and adds nothing beyond what SIM 5.5 says the connector reads.

## Q2 — What raises a link suggestion

**Question**: SIM 5.4 and IT-52 say items are "linked to issues and people by suggestion". Nothing says what makes the suggestion.

**Why it matters**: It sets whether AI is in the feature (AI flag, NFR-AI-11, NFR-AI-12, E09, REG-004), and whether the expected suggestions can be fixed in the answer key.

| Option | Answer | Implications |
|---|---|---|
| A (default) | A fixed rule: external people whose organisation is the publishing organisation or one of its units, and Open issues linked to those people | No AI; deterministic and testable; may miss issues tied only by topic |
| B | The assistant (AI) reads the item and suggests issues and people | Better recall; AI flag Yes; E09, AI approvals and a D12 assessment before G3; the answer key needs tolerances |
| C | No suggestion; people link by hand only | Simplest; fails IT-52 ("linked by suggestion") |

**Recommended default**: A. It is the closest to the baseline, involves no AI and can be reversed to B later by change request.

## Q3 — Scope and sensitivity of a watch item, and what it may link to

**Question**: F-037 Decision Q2 puts every public item in the Network scope, General, in the mock. It leaves "whether a seed item's scope carries over to a hub record" to this feature. Each hub record must have one scope (FS-ACC-03).

**Why it matters**: It decides who sees the watch list, and whether a link can bridge two ring-fenced scopes.

| Option | Answer | Implications |
|---|---|---|
| A (default) | The scope and sensitivity are set per approved source; in the simulation every source is Network and General; links and suggestions only within the item's scope | Retail-facing users see no watch items; no cross-scope link; a source can be moved to another scope by setting |
| B | Watch items have no scope and every hub user sees them; each link follows the linked record's access | Public data visible to all; breaks "each record belongs to one ring-fence scope" (FS-ACC-03) |
| C | One copy of each item per scope | Both scopes can use the watch; duplicate items and suggestions to keep in step |

**Recommended default**: A. It is the most restrictive, follows FS-ACC-03 and keeps the F-037 seed values.

## Q4 — Who may accept or reject, link and unlink, and record a receipt

**Question**: The baseline names no role for policy watch actions.

**Why it matters**: It sets the access rules the ring-fencing pack and the answer key test.

| Option | Answer | Implications |
|---|---|---|
| A (default) | Roles that may update across the scope: SRIH S&E Lead and SRIH Data Steward (FS 2.2). An issue link also needs the right to update that issue (F-022 FR-002). Others read only | Narrowest group; Engagers ask a lead or steward |
| B | Also SRIH Engager and Relationship Owner, for issues they may update | Wider use; more access cases to test |
| C | Data Steward only, as for directory suggestions (SIM 5.4) | Narrowest; S&E Leads, the main users, cannot act |

**Recommended default**: A. It is restrictive while still letting the main user (the S&E Lead) act.

## Q5 — How often the sources are read

**Question**: No source gives a read interval for public feeds (SIM 3.2: "Public data is read on a schedule").

**Why it matters**: It decides how soon a new consultation shows up, and the load on the source.

| Option | Answer | Implications |
|---|---|---|
| A (default) | A setting; **Proposal** once a day; a scenario `tick` runs it at once | Consultations run for weeks, so a day's delay is small; tests do not wait |
| B | A setting; hourly | Faster; more calls on a real source |
| C | Only when a person asks | No schedule; easy to miss an item |

**Recommended default**: A. It is a setting, so it is cheap to change.
