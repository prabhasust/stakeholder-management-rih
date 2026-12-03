# Clarifications pending — F-010 Web app shell

Raised at specify, 2026-12-03, with no person available. Each default below is applied in `spec.md`
and marked `(assumed - pending review)`. None is a person's decision. The product owner confirms or
changes each one at G2. Defaults were chosen as the most restrictive, cheapest to reverse and closest
to the approved baseline (`prompts/clarify-headless.md` step 3).

## Q1 — Which navigation items does each security role see?

**Why it matters**: FS-ACC-01 says the web app shows only the menu items the user's roles allow, but
no baseline document lists which items each role may see. The answer sets what every role sees in
the navigation and what the answer key expects.

| Option | Answer | Implications |
|---|---|---|
| A | Read the table from FS §2.2: an item is shown to a role FS §2.2 gives read access to the records behind it; Capture inbox only to roles that capture (Engager, Relationship Owner, S&E Lead); Data quality to Data Steward and S&E Lead; Admin to Hub Administrator; Board report reader, SRIH Compliance Reviewer and SRIH Support Admin (UST) see Home only | Restrictive; derived from the baseline; a setting, so changes need no code release |
| B | Show every item to every hub role; the backend refuses what a role may not do | Simpler, but FS-ACC-01 asks the menu to follow the roles; users see doors they cannot open |
| C | Wait for F-006 to define the role-to-action matrix, and show Home only until then | Shell cannot be tested by role; blocks Story 2 |

**Revised after spec feedback 1 (D1, D5)**: there are nine security roles in FS §2.2, named "SRIH Engager" to "SRIH Support Admin (UST)". Board report reader is a persona with no hub role and no row; an account with no hub role sees F-004's "no hub role" page. FS §9.3 has no navigation item for audit or access reports, so the SRIH Compliance Reviewer ("Audit, access reports" in FS §2.2) sees Home only; this is a gap the security lead should see, not a derivation. That page arrives with F-034. SRIH Support Admin (UST) ("Technical only") also sees Home only.

**Recommended default**: A. **Applied** in FR-006 and Story 2. Owner: product owner, with the security lead.
If B is picked: FR-006's table becomes "every hub role" and the answer key changes. If C: FR-006 and Story 2 move to F-006.

## Q2 — What is the "role lens" the shell carries?

**Why it matters**: "Role lens" in FS §6.2 means filtering artefacts by stakeholder role (FS-ROL-01 to
04, carried by F-015). The brief says "the signed-in user's identity and role lens", which can also
mean the lens of the user's own hub roles.

| Option | Answer | Implications |
|---|---|---|
| A | The user's own hub roles: shown in the user menu and used to choose the navigation. The shell keeps the place for the role filter chip in the page area; F-015 fills it | Stays inside the brief ("any business screen" is out); no stakeholder-role data needed |
| B | The shell also holds the stakeholder-role filter selection across pages (value list from the record store) | Pulls FS-ROL-01 and record-store reference data into the shell; overlaps F-015 |

**Recommended default**: A. **Applied** in FR-003 to FR-006. If B: FS-ROL-01 and FS-ROL-04 move into this feature and the shell reads the stakeholder-role setting through the backend-for-frontend.

## Q3 — What theme values does the shell use before the client's brand values exist?

**Why it matters**: FS §9.1 says the exact colours and typeface are not in the specification and the
design lead must record them before build; it also says brand ownership needs a check. The design
reference says the hub has its own look and is client-neutral.

| Option | Answer | Implications |
|---|---|---|
| A | Neutral placeholder values that pass contrast, marked as placeholders and as simulated; client values are a client setting the design lead supplies | No real brand used; easy to replace by setting (NFR-UX-07) |
| B | Wait for the design lead's values before building the shell | Blocks the shell and every screen after it |

**Recommended default**: A. **Applied** in FR-017 to FR-019 and OI-03. If B: the feature waits for OI-03.

## Q4 — What does the shell show for a control or navigation item whose feature is not built yet?

**Why it matters**: FS §9.3 lists header controls and navigation items whose screens belong to later
features. A control that does nothing is confusing and fails accessibility reviews; hiding navigation
items would leave the role table untestable.

| Option | Answer | Implications |
|---|---|---|
| A | Navigation items allowed for the role are shown and open a "not ready yet" page; header controls and phone bottom-bar items are not shown until their feature exists | Role table fully testable; no dead controls |
| B | Show every control, disabled, with "Coming soon" | Dead controls on every page; more to remove later |
| C | Hide everything not built, navigation included | Navigation shows Home only; Story 2 cannot be tested |

**Recommended default**: A. **Applied** in FR-008, FR-009, Story 1 scenarios 6 and 7, Story 5 scenario 3.

## Q5 — How is "first use" known for the privacy notice?

**Why it matters**: NFR-PRV-06 requires the notice on first use. Remembering it per person would need
a stored preference about the user, which no feature yet holds.

| Option | Answer | Implications |
|---|---|---|
| A | First sign-in on each browser; a yes/no mark kept on that browser only, holding no personal data; notice always in the footer | No new personal data; a second user on a shared browser may not see it there (known limit) |
| B | Show the notice at every sign-in | Always seen; tiresome |
| C | Store "seen" per user in the record store | Exactly "first use"; adds personal data and a record-store dependency |

**Recommended default**: A. **Applied** in FR-022 and Story 7. If C: a user-preference record is added (data model change at plan, ADR).

## Summary

assumed=5 open=0
