# Clarifications pending — F-031 Data quality, stewardship and weekly digest

Written at the specify stage on 2026-12-08 with no person available (`prompts/clarify-headless.md`). Each default below is applied in `spec.md` and marked **(assumed - pending review)**. It is not a person's decision. The reviewer confirms or changes each one at G2.

## Q1 — How the digest reaches the user, and what the mail or Teams text may hold

**Question**: FS-DQ-05 says the digest goes "by email or Teams". Does F-031 send it, and what may the text that leaves the hub hold?

**Why it matters**: Sending mail as the service needs a send permission that the permission register does not hold, and an ADR for a service identity (F-017 OI-05). F-017 **Decision** Q4 (product owner by delegation, 2026-12-04) moved notification mail to F-032. The Teams connector CON-04 and its mock are in F-032's brief. Separately, text in a mailbox or a Teams chat sits outside the hub's access checks.

| Option | Answer | What it means |
|---|---|---|
| A | F-031 writes each digest, keeps it as the user's latest digest in the hub, and hands it over for the chosen channel. F-032 sends it. Restricted items appear in the mail or Teams text only as "1 restricted item changed: open the hub to see it" | Matches F-017 Q4 and F-032's brief. The digest is visible and testable in the hub now. Mail and Teams arrive when F-032 merges |
| B | F-031 also builds mail sending (CON-02) and the Teams connector and mock (CON-04) | Pulls F-032's scope forward. Needs the permission entry and ADR before F-031's plan. Goes against F-017 Q4 |
| C | Move the whole digest to F-032 | F-031 loses FS-DQ-05 and FS-DQ-06, against its brief |
| D | As A, but the mail or Teams text holds counts and a link only | Most restrictive. Less useful to read on a phone |

**Recommended default**: A. It follows a recorded decision, keeps restricted content in the hub, and is cheap to reverse.

**What changes if another option is chosen**: B adds two connector operations, a mock, a permission register entry and an ADR. C removes Stories 6 to 8. D changes FR-022 and Story 8 scenario 4.

## Q2 — What the hub administrator sees of records without a steward (difference between approved sources)

**Question**: FS-DQ-01's acceptance says "Records without a steward are listed for the hub administrator". F-006 FR-006 (approved, merged) says the hub administrator "MUST receive no business record by any route by default". FS §2.2 says only "No access to restricted records by default".

**Why it matters**: Listing record names to the hub administrator reverses an approved access control. Not listing them narrows an FS acceptance line. Two approved sources differ (A4 rule 4), so this spec applies an interim default and raises a G02 report: `review/G02-FS-DQ-01-vs-F006-FR-006.md`.

| Option | Answer | What it means |
|---|---|---|
| A | Interim: the hub administrator sees a count per record type, with no name, field or link. Data stewards and the S&E lead see the named list | Keeps F-006's control. The administrator knows the size of the gap and can ask a steward |
| B | The hub administrator sees the named list of non-restricted records without a steward | Follows FS §2.2's wording. Changes F-006 FR-006, so it needs an F-006 change request and a security review |
| C | The hub administrator sees nothing; only stewards see the list | Simplest, but drops FS-DQ-01's administrator line entirely |

**Recommended default**: A, interim, until the product owner and the security lead decide the G02 report before G5.

**What changes if another option is chosen**: B changes FR-003, Story 1 scenario 6 and the ring-fencing pack, and reopens F-006. C removes Story 1 scenario 6.

## Q3 — Who may be a steward, who assigns one, and who recertifies

**Question**: The FS names a "data steward" per record set and the SRIH Data Steward role. It does not say whether the named steward must hold that role, who assigns stewards, or whether any data steward may recertify.

**Why it matters**: It decides the refusals in Stories 1 and 2 and what the answer key expects.

| Option | Answer | What it means |
|---|---|---|
| A | Steward: holds SRIH Data Steward and may open the record. Assigns: SRIH Data Steward or SRIH S&E Lead with update right by scope. Recertifies: SRIH Data Steward with update right, named steward included | Mirrors F-014 FR-012 (owners) and F-014 Q4 (confirm unverified) |
| B | As A, but only the named steward may recertify | Stricter. A record stalls if its steward is away |
| C | Any hub user may be steward | Looser. Steward lists lose meaning |

**Recommended default**: A. It is closest to decided F-014 rules.

**What changes if another option is chosen**: B changes FR-006 and Story 2 scenarios 3 and 4. C changes FR-002 and removes Story 1 scenario 4.

## Q4 — How much planted data the Local pack holds

**Question**: SYN §9.4 and §9.5 give the planted-defect figures (9 overdue reviews, 12 no steward, 5 positions past review, 3 no contact in 60 days). SYN §7.3 gives 25 moves and 15 leavers over 24 months for the Pilot pack. The Local pack is "a small cut of the pilot pack ... and every plant in 9.6". What does the Local pack hold for this feature?

**Why it matters**: It sets the counts the tests check (prompts/author-self-check.md, "The output is the size the specification says").

| Option | Answer | What it means |
|---|---|---|
| A | The §9.4 and §9.5 figures exactly: 9, 12, 5 and 3. At least 3 external Moved and 3 Left. At least 1 internal leaver and 1 internal mover. Boundary and access cases as in FR-025 | The showcase numbers appear on the Local pack. The pack grows a little |
| B | Smaller minimums, at least 1 of each case | Cheapest. The showcase figures are not seen until a Pilot pack exists |
| C | The full Pilot pack figures, §7.3 included | Needs the Pilot pack, which has no carrier yet (F-028 OI-05) |

**Recommended default**: A. The figures come from the baseline and fit the Local pack's size.

**What changes if another option is chosen**: FR-025, SC-002, SC-003 and the answer key's counts.

## Q5 — Digest details the FS does not set

**Question**: Whose stakeholders count? What time windows? Which time zone? What default channel? May the user pick a day? What is sent when there is nothing to report? Who gets no digest?

**Why it matters**: Each of these sets what the answer key expects for every user.

| Option | Answer | What it means |
|---|---|---|
| A | Stakeholders where the user is primary owner, secondary owner or steward. 7 days back for "changed", 7 days ahead for "next". Canberra time with daylight saving. Default channel Teams, default day Monday, user picks a weekday. Empty digest says "Nothing new this week". No digest for the hub administrator, compliance reviewer and support administrator | Matches FS S20 ("digest day"), SIM §8 step 1 ("weekly digest in Teams"), SYN §12.1 step 1 ("last 7 days") and F-006 FR-006 |
| B | As A, but default channel email | Works before F-032 builds Teams, but differs from the showcase |
| C | As A, but no digest is written when it would be empty | Less noise. Differs from "shall go to each user" |

**Recommended default**: A.

**What changes if another option is chosen**: B changes FR-021's default. C changes FR-017 and Story 6 scenario 5.

## Q6 — Review dates for issues, period changes, and the completeness measure

**Question**: FS-DQ-02 says "records shall carry a next review date", but FS §5.2 gives that field only to Person, Organisation and Position, and FS §5.4 gives periods only for those. What happens to existing dates when a period changes? NFR-DAT-07 names "completeness" without saying what is counted.

**Why it matters**: It sets FR-004, FR-012 and FR-014, and whether the issue data model changes.

| Option | Answer | What it means |
|---|---|---|
| A | Review dates on person, organisation and position only. A period change applies the next time a date is set. Completeness lists as settings, seeded from FS §5.2 key fields (FR-014) | No issue schema change for review dates. Predictable dates |
| B | Also give issues a review date (period: 6 months) | Adds a schema change and an invented period |
| C | Recalculate every open date when a period changes | Mass change to records, with one audit entry per record |

**Recommended default**: A.

**What changes if another option is chosen**: B adds an issue field, a setting and an ADR. C changes FR-004 and adds a bulk change with audit.

---

assumed=6 open=0
