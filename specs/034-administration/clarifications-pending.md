# Clarifications pending — F-034 Administration

These questions were raised at specify on 2026-12-04, when no person was available to answer them.
Q2 to Q5 each have a default. It is applied in `spec.md` and marked `(assumed - pending review)`. None
of these defaults is a person's decision; the product owner confirms or changes each one at G2.
Each default was chosen to be the most restrictive, the cheapest to reverse and the closest to the
approved baseline (`prompts/clarify-headless.md` step 3).

Q1 has no default and is left open as a `[NEEDS CLARIFICATION]` marker in FR-035. Every answer to it
except "no" adds scope that the F-034 brief (FS §6.19) does not name. Step 3 of
`prompts/clarify-headless.md` says to leave such a question open.

## Q1 — Does F-034 add the access-report page and a Compliance Reviewer navigation item? (OPEN)

**Why it matters**: F-008 built the access report behind a door and has no page for it. F-008's
decision D-Q4 (option A, product owner, 2026-12-01) reads: "F-034 (Administration) adds the page that
shows the access report; a person adds this to F-034's brief." The F-010 spec (D5) and the roadmap's
F-034 line repeat it. The F-034 brief in `features.yml` still says only "FS section 6.19". FS §9.3 has
no navigation item for audit or access reports. So today the SRIH Compliance Reviewer sees Home only.
That role is given "Audit, access reports" in FS §2.2, and FS-ACC-10's acceptance needs an access report.

| Option | Answer | Implications |
|---|---|---|
| A | Yes. F-034 adds a page that shows F-008's access report for a chosen period, and adds an "Access report" item for the SRIH Compliance Reviewer (under Care, next to Admin). The page offers F-008's export | Closes the F-008 and F-010 hand-offs. Adds a security-class surface (D14) and a navigation item outside FS §9.3, and adds a story to this feature. A person updates the brief |
| B | No. A small new feature, or F-036, carries the page | F-034 stays to its brief. The Compliance Reviewer has no page until that feature lands |
| C | Yes, the page only, reached from the Admin area by the Compliance Reviewer | Avoids a new navigation group, but mixes a reports surface into a configuration area that the Compliance Reviewer cannot otherwise open |

**Recommended option**: A, because it carries out the product owner's decision F-008 D-Q4.
**No default applied.** A adds scope the brief does not have. B goes against D-Q4. So no option is
safe to assume (`prompts/clarify-headless.md` step 3), and the marker stays in FR-035. If A or C is chosen, this story is added at the plan stage:

> *Draft story (not in spec.md):* The compliance reviewer opens "Access report", picks a period within
> the retention period, and sees every elevation with the requester, approver, role, scopes and levels
> opened, reason, requested duration, actual start, approved end and actual end, and every refused,
> lapsed or over-maximum request with its outcome (F-008 FR-008). They can export it. No other role
> sees the item or the page. (src: F-008 FR-008, D-Q4; FS-ACC-10; FS §2.2)

Owner: product owner, with the security lead.

## Q2 — What may the hub administrator see in the usage report and on the success measures page?

**Why it matters**: FS-ADM-03 and FS-ADM-04 say administrators see usage and success measures. FS §2.2
gives the Hub Administrator configuration rights only and "no access to restricted records by default".
F-006 D5 puts what each role may read into classes: business record, report, configuration and
technical. Usage and measures are counted from business records in every scope and level, so a split
that is too fine could point to a single restricted record. Showing who was not active also amounts to
monitoring staff, which is a privacy question (NFR-PRV-02, DC-09).

| Option | Answer | Implications |
|---|---|---|
| A | Whole-hub totals only: counts and percentages, no names, no records, no split by scope, sensitivity, organisation or person. "N of M pilot users active". A change request on F-006 adds a record kind for totals | Most restrictive. Meets FS-ADM-03 and FS-ADM-04 as written. An administrator can't chase a named inactive user from the hub |
| B | As A, plus a list of the pilot users not active in the week, by name | Lets the administrator follow up, but is a person-level view of staff activity. Needs a stronger privacy case |
| C | Totals split by scope and sensitivity | More insight, but a split can isolate a ring-fenced or restricted record (REG-001) |

**Recommended default**: A. **Applied** in FR-020, FR-022 and FR-028, Story 5 scenarios 3 and 4, and Story 6 scenario 8.
Owner: product owner, with the security lead and compliance owner.
If B is chosen, FR-020 and FR-022 change, and the D12 assessment covers a named list. If C is chosen, the D14
assessment must show that no cell reveals a record.

## Q3 — Does "groups" mean stakeholder groups? Does the admin area change F-006's access settings?

**Why it matters**: FS-ADM-01 lists "roles, groups". FS-REG-08 says "stakeholder groups, roles and
classifications", and FS §5.2 has a Stakeholder Group table. F-006 holds directory-group mappings as
access settings, in the same Setting table, and protects them with checks: fail closed, refusal of a
self-grant, impact preview and restore (F-006 FR-012, FR-028, FR-031; F-049). A generic settings
editor that reached those rows would go round F-006's checks.

| Option | Answer | Implications |
|---|---|---|
| A | "Groups" means stakeholder groups. The admin area never shows or changes access settings, and its setting door refuses them. They stay on F-006's doors | Most restrictive. No control weakened. The hub administrator still has no screen for access settings (carried to the next replanning, P-02) |
| B | As A, plus an access-settings section in the admin area that calls F-006's own doors and shows F-006's impact preview | Gives the administrator a screen. Adds a security-sensitive screen that the brief does not name, overlapping F-049 |
| C | "Groups" means directory-group mappings | Conflicts with FS-REG-08 and FS §5.2. Stakeholder groups would then have no editor |

**Recommended default**: A. **Applied** in FR-001, FR-013, Story 3 scenario 7, Story 4 scenario 4 and SC-010.
Owner: product owner, with the security lead.

## Q4 — Does F-034 build the editing of AI field modes listed on screen S18?

**Why it matters**: FS §9.4 S18 lists "AI field modes", and NFR-MNT-01 includes them in what
administrators change. Their requirements, FS-AIG-01 and FS-AIG-02, are in FS §6.15, which F-019
carries. Manifest decision 1 says Auto mode is not built in this build.

| Option | Answer | Implications |
|---|---|---|
| A | No. The admin area keeps a section that F-019 fills. A section no feature fills is not shown. F-034 stores no AI field mode | Matches the F-013 "slot" pattern. There is one owner for AI controls, and no AI behaviour is added here |
| B | F-034 builds the editor for Off and Suggest, and F-019 makes AI honour it | The S18 screen is complete sooner, but F-034 then owns part of FS §6.15, and both features change the AI controls |

**Recommended default**: A. **Applied** in FR-031 and Story 7 scenario 2. Owner: product owner.

## Q5 — Where does each success measure's value come from?

**Why it matters**: FS §11 names, for each measure, where it is measured: FS-CAP-10 (F-018), FS-ASK-01
(F-028), FS-BRF-01 (F-030), FS-COM-01 (F-021), FS-ACC-06 (F-019, F-028) and FS-ADM-03 (this feature).
F-034 depends on no feature in `features.yml`, so most of those features may not be merged when it is.
Two measures are judgements that a person makes: the six-week answer "checked as accurate by Alison",
and the permission tests. Constitution 1.4.0 P3 forbids a second definition of a shared measure.

| Option | Answer | Implications |
|---|---|---|
| A | F-034 works out "Use" and "Commitments" from records. Capture rate, briefing time and the AI-lines part of AI trust use the owning feature's published definition, showing "Not measured yet" and naming the feature until it is merged. The six-week check and the permission-test result are entered by the hub administrator as a kept, logged result | No second definition. The page works from day one and fills in as features merge. One small write is added: the manual results |
| B | F-034 works out every measure itself from records | Complete at once, but duplicates F-018's and F-030's definitions (P3) |
| C | Only "Use" is shown. The page shows the other measures as targets only | Simplest, but fails FS-ADM-04's acceptance, "each measure against its target" |

**Recommended default**: A. **Applied** in FR-025 to FR-027, and Story 6 scenarios 4 to 7.
Owner: product owner.

## Defaults table

| Question | Default applied | Why | What changes if another option is picked |
|---|---|---|---|
| Q1 | None (open); recommended A | A adds scope that the brief does not have; B goes against F-008 D-Q4 | A or C: a story and an FR are added at the plan stage; the D14 assessment covers a security-class page |
| Q2 | Whole-hub totals only; no names | Most restrictive; FS-ADM-03 and FS-ADM-04 are met as written | B: a named list and a D12 case. C: a split by scope and level, with a D14 proof |
| Q3 | Stakeholder groups; access settings not touched | Keeps F-006's controls whole | B: an access-settings section through F-006's doors. C: a conflict with FS-REG-08 |
| Q4 | A section that F-019 fills | One owner for AI controls | B: F-034 edits Off and Suggest |
| Q5 | Use and Commitments computed here; the rest from their owners or manual results | No second definition (P3) | B: duplicate definitions. C: FS-ADM-04 is not met |
