# Clarifications pending — F-006 Access model

**Needs input.** Updated 2026-12-03 after spec gate feedback 1 (`review/spec-feedback-1.md`): Q10 is now a person's decision (D2), and D1 to D5 are recorded below. Q1 to Q9 are still assumed defaults. Written at the specify stage on 2026-12-03, following `prompts/clarify-headless.md` step 3. No person was available to answer. Each question below has a recommended default, and the default is applied in `spec.md` under "Clarifications", marked `(assumed - pending review)`. None is a person's decision. The reviewer confirms or changes each at the spec gate (G2).

Labels: **Source** (a baseline rule, with its ID), **Assumption**, **Proposal**.

---

## Q1. Which reads go to the hub's own access log?

**Question**: FS-ACC-08 says every read of a *restricted* record is logged in the hub, and reads of other records are logged through Microsoft 365 audit. Which reads count as restricted?

**Why it matters**: It decides what the "who saw what" answer can show from the hub's own log, how much the log grows, and whether reads of opinion fields are traceable. Too narrow and a ring-fenced read leaves no hub record; too wide and FS-ACC-08's split between the hub log and Microsoft 365 audit is lost.

**What the sources say**:
- **Source** FS-ACC-08 @ FS v1.5: restricted reads in the hub log; other reads through Microsoft 365 audit.
- **Source** data class `restricted` @ Data Classification and Privacy Standard v2.4.0: "Ministerial – restricted, or ring-fenced"; handling: "Access is logged; content never".
- **Source** DC-08 @ Data Classification and Privacy Standard v2.4.0 and NFR-PRV-04 @ NFR v1.5: opinion fields are column-secured and every read is logged / included in access logs.
- **Source** FS-ACC-11 @ FS v1.5: which teams sit in which scope, and which fields are restricted, are settings from client compliance (open item O3).

| Option | Answer | Implications |
|---|---|---|
| A | Only records at the top sensitivity level (Ministerial – restricted) | Smallest log. A read of a ring-fenced record at General leaves no hub entry; opinion-field reads are not logged in the hub, against DC-08 |
| B | Records at the top sensitivity level, records in a scope the ring-fencing settings mark as ring-fenced, and every opinion field returned to a user | Matches the standard's `restricted` class and DC-08. Which scopes are ring-fenced is a setting (placeholder: Retail-facing, see A-02) |
| C | Every read of every record | Most complete hub log, but duplicates Microsoft 365 audit and departs from FS-ACC-08's split |

**Recommended default**: **B**. It is the reading closest to the approved sources (FS-ACC-08 with the standard's definition of `restricted` and DC-08), it is the most restrictive option that keeps FS-ACC-08's split, and it is cheap to change because the set of ring-fenced scopes is a setting.

**Applied in spec**: Clarifications Q1; FR-016; User Story 4 scenarios 1 to 3; SC-006.

---

## Q2. Who may change a record's scope or sensitivity, and what follows for its children and links?

**Question**: F-005 refuses every change to a record's scope or sensitivity after creation and hands the design to F-006 (DEC-F005-06 option B, RS-13). Who may make the change, and what happens to the records that belong to it and to its links?

**Why it matters**: A change of scope or sensitivity is the one write that can make a record visible to people who could not see it before. Without a rule, a parent could be loosened and leave a child or link more visible than intended, or a child could be left stricter than its parent.

**What the sources say**:
- **Source** FS-ACC-03, FS-ACC-04 @ FS v1.5: one scope and one sensitivity per record; the owning team is the team for that scope and level.
- **Source** FS-ACC-07, BRU-11 @ FS v1.5: a record's documents follow its scope and sensitivity (documents are F-007).
- **Source** NFR-SEC-L01 @ NFR v1.5: permission changes are logged.
- **Source** `docs/roadmap.md` (replanning after F-005): "also design who may change a record's scope or sensitivity and the cascade to children and links".
- No approved source names the role that may make the change.

| Option | Answer | Implications |
|---|---|---|
| A | Only an S&E lead, for a record in a scope they belong to, moving it only to a scope they belong to and only between levels they are cleared for. The change applies to the record and every record that belongs to it, and each link is re-set to the stricter of its artefact's and its person's values. The change is logged with the old and new values | One narrow, senior role; children and links never end up more visible than their parent; documents follow in F-007 |
| B | As A, and also a data steward within their own scope | Wider; stewards can fix mis-filed records without asking a lead |
| C | Nobody in F-006: keep F-005's refusal and leave the change to a later feature | Safest now, but the roadmap asks F-006 to design it and mis-filed records cannot be corrected |

**Recommended default**: **A**. It is the most restrictive option that still meets the roadmap's request, keeps the one-rule guarantee of F-005 (a child is never more visible than its parent), and is cheap to widen later by adding a role.

**Applied in spec**: Clarifications Q2; FR-013, FR-014; User Story 3 scenarios 5 to 8; SC-008.

---

## Q3. Which roles hold the column profile for hidden fields?

**Question**: FS-ACC-05 hides notes, sentiment, stakeholder views and relationship comment from a user without the column profile. Which roles hold that profile?

**Why it matters**: It decides who sees opinion about named people. The baseline makes the restricted fields a client setting (FS-ACC-11, open item O3) but gives no default holder, and the test pack needs users on both sides of the rule.

**What the sources say**:
- **Source** FS-ACC-05, FS-ACC-11, O3 @ FS v1.5: the fields are a setting supplied by client compliance.
- **Source** FS §2.1 @ FS v1.5: engagers log interactions (which carry notes, stakeholder views and sentiment); relationship owners keep status current; the S&E lead sees everything in scope.
- **Source** NFR-SEC-A03 @ NFR v1.5: least privilege.

| Option | Answer | Implications |
|---|---|---|
| A | Held through a setting that maps roles to the profile. Placeholder until compliance decides: Engager, Relationship Owner and S&E Lead hold it; Approver, Data Steward, Executive, Hub Administrator, Compliance Reviewer and UST Support Admin do not | The people who write and use the opinion fields see them; every other role is masked, so both sides of the rule are tested |
| B | Held only by the S&E Lead | Most restrictive, but an engager could not read back the notes and sentiment they wrote |
| C | Held by every role that reads business records | Masking would be tested only against administrators and support |

**Recommended default**: **A**. It is least privilege for the roles that do not write or own these fields, it lets the people who capture them read them back, and because the holders are a setting the compliance owner can change them with no release.

**Applied in spec**: Clarifications Q3; FR-010; User Story 2 scenarios 6 to 8; A-03.

---

## Q4. What do "Own", "Own and shared" and "Own views" mean for the Engager role?

**Question**: The role table in FS §2.2 gives the Engager Create "Own", Update "Own and shared" and Export "Own views". FS-DM-08 says rights described as "own" apply to records where the user is the responsible person. "Shared" and "Own views" are not defined anywhere in the baseline.

**Why it matters**: It decides which records the largest user group (20 engagers) may change and export.

| Option | Answer | Implications |
|---|---|---|
| A | "Own" is FS-DM-08: records where the engager is the responsible person. "Shared" is not granted until a later feature defines sharing, so an engager updates only their own records. "Own views" export is limited to records where the engager is the responsible person | Most restrictive; an engager cannot change a record a colleague is responsible for |
| B | As A, and "shared" means any record on which the engager is linked as an internal person | Engagers can update meetings they attended; adds a rule no source states |
| C | "Own views" means any list the engager has saved, with any record in scope | Wider export; risks bulk export of records the engager is not responsible for |

**Recommended default**: **A**. It is the only meaning a baseline source gives (FS-DM-08), it is the most restrictive and cheapest to widen, and it adds no rule the baseline does not state.

**Applied in spec**: Clarifications Q4; FR-004; User Story 1 scenario 6.

---

## Q5. How far does the "who saw what" answer go in F-006?

**Question**: FS-ACC-08's acceptance is that a compliance reviewer can produce a "who saw what" report for any record. Reads of non-restricted records live in Microsoft 365 audit, which the hub reads through CON-12 (F-008). Does F-006 build the full report, or only the hub's part?

**Why it matters**: It decides whether F-006 needs CON-12 and its mock (F-008) to be finished first, and which feature carries IT-39 and NFR-RF-05.

| Option | Answer | Implications |
|---|---|---|
| A | F-006 lets a compliance reviewer get, for any record or period, every entry in the hub's own log (restricted reads, exports, changes, refusals, scope or sensitivity changes). Joining Microsoft 365 audit events through CON-12 is carried by F-008; the full IT-39 check runs at F-036 | F-006 does not wait for F-008; the report is complete only when F-008 lands |
| B | F-006 builds the full report, reading Microsoft 365 audit through CON-12 | F-006 must wait for F-008's connector and mock, or build a stand-in |
| C | No "who saw what" answer in F-006 | FS-ACC-08's acceptance is not met in this feature |

**Recommended default**: **A**. It meets FS-ACC-08 for the hub's own log, needs no other feature first, and leaves CON-12 with the feature that owns it.

**Applied in spec**: Clarifications Q5; FR-018; User Story 4 scenario 6; coverage rows FS-ACC-08, NFR-RF-05 and IT-39.

---

## Added at the clarify stage (2026-12-03, focus: security)

Q6 to Q10 were found by a second scan of `spec.md` with a security focus. Same rule: default applied in `spec.md` under "Clarifications", marked `(assumed - pending review)`; none is a person's decision. For each, the chosen default is the most restrictive, cheapest to reverse, and adds no scope beyond the brief.

## Q6. What happens when the settings that drive access cannot be read, or are incomplete?

**Question**: Role mapping, scope membership, owning teams, the hidden-field list, column-profile holders and the ring-fenced flag are all settings (FR-012). The spec does not say what the service does if one is missing, unreadable or half-entered.

**Why it matters**: A "fail open" reading would show hidden opinion fields or other scopes' records during a settings fault. It decides the failure tests.

| Option | Answer | Implications |
|---|---|---|
| A | Fail closed: refuse every business request; treat every `opinion` field as hidden and no role as holding the column profile; the hub administrator can still read and change settings to repair | Safe; a settings fault stops business use until fixed |
| B | Use the last good settings | Keeps working, but needs a stored copy and a rule for how old it may be |
| C | Use built-in placeholder settings | Hides the fault, and the placeholders (A-02) are not client rules |

**Recommended default**: **A**. Most restrictive, no new stored copy, matches least privilege (NFR-SEC-A03) and P11.

**Applied in spec**: Clarifications Q6; FR-028; User Story 1 scenario 14; edge cases; SC-012.

**Why not left open**: it weakens no control and needs no human-owned file change.

---

## Q7. Do totals, counts and other summaries in a reply reveal records the user may not see?

**Question**: FR-008 says no field of an out-of-scope record reaches the user. It does not say whether a total, page count, facet, cursor, sort or filter may be affected by such a record or by a hidden field.

**Why it matters**: A count or a filter on a hidden field can leak that a record exists, or what an opinion field holds, without returning any field.

| Option | Answer | Implications |
|---|---|---|
| A | All summaries are worked out only over records the user may see; no filter or sort on a hidden field the user may not see | No leak; tests compare totals with the answer key |
| B | Totals may count all records in the user's scopes, whatever the clearance | Cheaper, but leaks the existence of restricted records |
| C | Counts allowed, filtering by hidden fields refused | Half the leak remains |

**Recommended default**: **A**. Closest to FS-ACC-03 and FS-ACC-04 (a refused record is indistinguishable from none).

**Applied in spec**: Clarifications Q7; FR-029; User Story 2 scenario 11; edge cases; SC-013.

---

## Q8. Are reads of the access log themselves logged?

**Question**: Only the compliance reviewer may read the log (FR-017). Is their reading, or a refused attempt by anyone else, recorded?

**Why it matters**: The log holds who read restricted records; reading it is itself sensitive access, and an unlogged reader cannot be held to account.

| Option | Answer | Implications |
|---|---|---|
| A | Every request for the log or a "who saw what" answer, allowed or refused, is logged (user, time, what asked, entries returned, outcome; no content) | Accountable; a little more log |
| B | Only refused requests are logged | Reviewer reads leave no trace |
| C | Not logged | Simplest; weakest |

**Recommended default**: **A**. Most restrictive; FR-015 already logs refusals, this adds the allowed reads.

**Applied in spec**: Clarifications Q8; FR-030; User Story 4 scenario 11; SC-014.

---

## Q9. May the hub administrator change settings that give their own account more access?

**Question**: The administrator changes the group-to-role, group-to-scope and group-to-clearance mappings and the column-profile holders (FR-012) and has no business-record access by default (FR-006). Nothing stops them mapping a group their own token carries into a business role, scope or clearance. (Reworded after Decision D2: membership of groups stays in the directory, so "their own account" means the groups in their own token.)

**Why it matters**: It would defeat "no access to restricted records by default" and the separation of duties of NFR-SEC-A03, with only a log entry afterwards.

| Option | Answer | Implications |
|---|---|---|
| A | Refuse and log a change that would give the acting administrator's own account any role, scope, clearance or column profile it lacks; changes for others are allowed | Closes self-grant; another person must make such a change |
| B | Allow, but log with a flag | Detected after the fact only |
| C | Every settings change needs a second approver | Strongest, but adds an approval flow the brief does not have |

**Recommended default**: **A**. Cheap, restrictive, adds no workflow. C is left for the reviewer to add as scope.

**Applied in spec**: Clarifications Q9; FR-031; User Story 3 scenario 9; edge cases; SC-014.

---

## Q10. Where does the service learn a user's roles, scopes and clearance on each request?

**DECIDED (product owner, spec gate feedback 1, 2026-12-03, decision D2): none of A to C as written.** Entra ID groups are the one source; the hub reads them from the token's groups claim as F-004 does; no per-request directory call and no new Graph permission; a token with no groups claim fails closed; a removed membership takes effect when the token is next issued (leaver timing is F-009). Hub settings hold only the mapping from group to role, scope and clearance and the ring-fencing rules. The text below is kept as history.

**Question**: The spec says a group change applies on the next request, while FS-ACC-09 allows up to one hour for joiners, movers and leavers. Which source and how fresh?

**Why it matters**: A removed user keeps access for as long as the service keeps a copy. It decides the leaver test and the per-request cost.

| Option | Answer | Implications |
|---|---|---|
| A | From the identity service's answer at the time of the request; no copy kept beyond that request. F-009 keeps the directory's own timing | Immediate effect; one lookup per request (plan sets budget) |
| B | From the sign-in token's groups, until the token expires | Cheap; a leaver keeps access until expiry |
| C | From a cache refreshed hourly | Matches FS-ACC-09's hour, leaves a one-hour window |

**Recommended default**: **A**. Most restrictive, nothing to invalidate, and cheapest to relax later.

**Applied in spec**: Clarifications Q10; FR-032; User Story 1 scenario 15; edge cases; SC-012.

---

## Decided at spec gate feedback 1 (product owner, 2026-12-03, under WVR-001)

Not defaults. Each is applied in `spec.md` under "Decisions at spec gate feedback 1". Listed here so the question trail is complete.

| ID | Question | Decision |
|---|---|---|
| D1 | A link or record across `network` and `retail-facing`: "stricter of", or the F-005 rule? | F-005's rule: composite scope `network-and-retail-facing`, visible only to a user holding both scopes. Vocabulary: `network`, `retail-facing`, `hub-wide`, `network-and-retail-facing` |
| D2 | Which source says who holds which role, scope and clearance, and what does the administrator edit? | Entra ID groups, read from the token (this is Q10 settled). The administrator edits only the group-to-role, group-to-scope and group-to-clearance mappings and the ring-fencing rules |
| D3 | What does F-008 expect of F-006? | Fixed role identifiers; events `record.read`, `record.export`, `access.denied`, `permission.change` through `SecurityEventSender`; `adminRole=`; `door=...;requestId=...`; elevation, access-report and end-early surfaces in the ring-fencing pack |
| D4 | SIM §6.2 says 39 accounts, SYN §5.3 says 45; the identity seed holds 43 hub accounts. Which set? | One user set from the identity seed; keep the larger set; mark the difference. `seeded-users.ts`, `simulation-cast.ts` and `staff-accounts.ts` are derived or reconciled by the generator |
| D5 | Export limits, unit of a logged read, and the log-write rule for administrator repair | Reviewer exports audit and access reports only; administrator exports configuration only; one entry per request with the record count; FR-017's rule does not apply to the FR-028 repair |

## Still open, with a default (new at feedback 1)

| ID | Question | Options | Recommended default |
|---|---|---|---|
| P-06a | How far do access receipts go? | A: every entry the log already holds (applied). B: every allow and refuse, including reads Q1 leaves to Microsoft 365 audit | **A** (assumed - pending review): B breaks FS-ACC-08's split between the hub log and Microsoft 365 audit and multiplies log volume. The reviewer may choose B |
| P-06b | Which strings are the nine role identifiers? | A: `engager`, `relationship_owner`, `se_lead`, `approver`, `data_steward`, `executive`, `hub_administrator`, `compliance_reviewer`, `support_admin`. B: the strings F-008 already uses for the others | **A** (assumed - pending review): F-008's plan is not on this branch, so the plan checks them against F-008 as built |
| A-09 | Which of the six actions are F-012's manual trigger, send-back and discard? | A: `edit` on configuration (applied). B: a seventh action | **A** (assumed - pending review): adds no action to FS §2.2 |

## Spec gate feedback 2 (2026-12-03)

`review/spec-feedback-2.md` restates D1 to D5, the worth-fixing items and the access-receipts proposal. All are already applied (see `spec.md` and `checklists/requirements.md` notes). No new question; the list of open defaults is unchanged: Q1 to Q9, P-06a, P-06b, A-09.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `docs/roadmap.md` | After replanning R-F-005 | `8184416888a9` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
