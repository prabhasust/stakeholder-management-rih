# Pending Clarifications: Local Data Pack at Full Size and Name Screening

Questions a person must decide. Q9 to Q13 were added by the headless clarify run of 2026-12-01 (focus:
security); see the section of that name below.

**Status at G2 (2026-12-01)**: every question is answered. The product owner, who also holds the security
lead and compliance owner roles under waiver WVR-001, decided each in `review/spec-feedback-1.md`. Each
decision is written into `spec.md` (Clarifications, decisions D-Q1 to D-Q13) and its marker removed. One
item stays open by decision: Q9 is decided at F-036 together with assumption A-03 (spec open item OI-01).

| Q | Decision | Applied in `spec.md` |
|---|---|---|
| Q1 | Option A with a floor: each share within 5 percentage points of its target, and any share whose target is above zero has at least one item; volume counts within 5% of the count; section 9.6 plant counts reconciled exactly | FR-003, FR-006, SC-001 |
| Q2 | Option A, as a closed list | FR-010 |
| Q3 | Option A, as a closed list | FR-011 |
| Q4 | Option A | FR-001 (A-01) |
| Q5 | Option B: a match counts against any organisation on the list | FR-009 to FR-011 (P-02) |
| Q6 | Decide at F-036; the committed pack and every automated run use the test list | FR-014, A-03 |
| Q7 | A supplied list may be used only on the data designer's own machine, never in a shared or hosted environment and never in a pipeline | FR-015, FR-020 |
| Q8 | A supplied list is treated as personal information of real people and is never stored by the build | FR-015, Data and classification |
| Q9 | Option C: decide at F-036 together with A-03; nothing is built for it now | FR-004, open item OI-01 (owner: product owner; decided at F-036 G2) |
| Q10 | Option A | FR-015 |
| Q11 | Option A | FR-015, FR-020 |
| Q12 | Option A | FR-009, FR-018 |
| Q13 | Option B: test-list entries name a fictional organisation used only by the screening tests, never a section 4.2 organisation and never Evoenergy; no committed file pairs a name with a real organisation under the label office-holder | FR-014 |
| Scope | Screening covers every invented person in the pack, the simulated Evoenergy accounts of section 4.4 included | FR-008 to FR-011, FR-014 |
| Clearance | In this feature no pack ever reports itself cleared; clearance is recorded and checked at F-036 | FR-016, FR-017, SC-006 |

The questions below are kept as the record of the options offered.

## Q1. How section 9.3 is checked at Local size (FR-003)

**Question**: Which section 9.3 rows does the reconciliation check for a pack of 40 people and 150
interactions, how do the rows written as absolute numbers apply, and what does "within 5%" mean for a share?

**Why it matters**: Some rows are shares (storyline, role on links, interaction type, sentiment,
sensitivity, scope, commitments). Others are absolute numbers sized for the pilot pack: "four engagers
hold 45%; three hold almost none", "20 people account for half of all contact; 148 have none", and
"over time" is not numeric. 148 is more than the 40 people in the Local pack. Read as 5% of each share,
some targets cannot be met at 150 interactions: informal 5% is 7.5 interactions, and 7 or 8 are both
about 6.7% away. **Source**: SDS §9.1, §9.3, SYN-CHK-08 @ SDS v1.3. The arithmetic is **Inferred**.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | Share rows are checked, each within 5 percentage points of its target. Volume counts are checked within 5% of the count (10 organisations exactly; 40 people 38 to 42; 150 interactions 143 to 157). Engagers, stakeholders and over-time rows are checked for shape only: a few engagers hold most interactions and some hold almost none; a minority of people account for half of contact and some people have none; activity rises towards T with a year-end dip | Every target can be met; the absolute rows keep their test value without invented Local numbers |
| B | As A, and the absolute rows are scaled by the people ratio (for example about 20 of 40 people with no contact) and checked within 5 percentage points | More precise; the scaled numbers are new figures a person must approve into the table |
| C | Every share within 5% of its own value (relative) | Literal reading; some targets cannot be met at 150 interactions, so the check would always fail |

## Q2. What counts as a partial match (FR-010)

**Question**: Which near-matches to an office-holder name must be rejected?

**Why it matters**: Too narrow lets a real person's name through; too broad leaves few names to choose
from. **Source**: SYN-SAF-02 @ SDS v1.3; Brief.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | After ignoring case, accents, punctuation, spacing, titles and honorifics: the same given and family name in either order or with a middle name added or dropped; the same family name with the same first initial; or a common short form of the given name with the same family name (for example a short form of a longer given name) | Catches the usual ways one person's name is written; the short-form check needs a list of common short forms kept with the tests |
| B | The first two forms of A only | Simpler; misses short forms such as a nickname used in email |
| C | The same family name alone | Strictest; rejects many safe names and may make regeneration fail in small organisations |

## Q3. What counts as a collision (FR-011)

**Question**: What does "collision" in the brief mean?

**Why it matters**: The brief names collisions as a third case to reject, without defining them.
**Source**: Brief.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | Both: a replacement name that matches the list again, and an invented name identical to another invented person's full name. The SYN-PPL-05 look-alikes share only surname and initial, so they stay | Covers both readings; no conflict with SYN-PPL-05 |
| B | Only a replacement that matches the list again | Two invented people could share a full name, which confuses tests that look people up by name |
| C | Only two invented people with the same full name | A replacement could itself match the list unless FR-012 still rescreens it |

## Q4. Who the "40 people" are (FR-001, assumption A-01)

**Question**: Are the 40 people government people only, or government people and Evoenergy accounts together?

**Why it matters**: Section 9.2 counts 300 government people and 45 Evoenergy accounts separately; the
Local row says "40 people" and sets nothing for accounts. **Source**: SDS §9.1, §9.2 @ SDS v1.3.

| Option | Answer | Implications |
|---|---|---|
| A (recommended, used in the spec) | 40 government people. Evoenergy accounts are drawn from the pilot set as the content needs, counted and reported, not reconciled | Matches the 9.2 split; the account number is not checked |
| B | 40 people in total, government and Evoenergy together | Fewer stakeholders; the split must be set by a person |
| C | 40 government people plus a fixed number of accounts set now | Fully reconciled; needs a number from a person (SDS open item D14 is still open on 45 against 39) |

## Q5. Organisation scope of a match (FR-009 to FR-011, proposal P-02)

**Question**: Is a name rejected only when it matches an office-holder in the same organisation, or in any organisation?

**Source**: SYN-SAF-02 says "in that organisation".

| Option | Answer | Implications |
|---|---|---|
| A | Same organisation only (the spec's current wording, per SYN-SAF-02) | Literal; a real office-holder's name could appear in a different organisation |
| B (recommended) | Any organisation on the list | Stricter; a few more regenerations |

## Q6. Keeping a pack screened against a supplied list (assumption A-03)

**Question**: Is a pack screened against a supplied list kept in the repository, and how is it rebuilt where the list is absent?

**Recommended default**: Decide at F-036. In this feature the committed pack and every automated run use the test list.
**Source**: SYN-PRN-07 @ SDS v1.3; Manifest decision 5; Brief.

## Q7. Where a supplied list may be used (FR-015)

**Question**: SIM-ENV-05 says SIM-LOCAL holds synthetic data only. A supplied list holds real people's
published names. May a person use it on a developer machine, or only somewhere else they choose?

**Recommended default**: The list is used only on the data designer's own machine, outside the shared
SIM-LOCAL setup, and is never copied into the pack, seeds, reports or logs (FR-015). Compliance owner to confirm.
**Source**: SIM-ENV-05 @ SIM v1.5; SDS §16 item D8.

## Q8. Data class of a supplied list (Data and classification)

**Question**: Which data class does a list of real office-holders' published names fall under, and does using it need a D12 entry?

**Recommended default**: Compliance owner decides; until then the list is treated as personal information of real people and is never stored.
**Source**: Data Classification and Privacy Standard v2.4.0 (DC-06, DC-09).

## Headless clarify run 2026-12-01 (focus: security)

Run by the clarify agent with no person available (`prompts/clarify-headless.md`). Each question below
touches security or real people's personal information, so none was assumed: each was marked for
clarification in `spec.md` for the reviewer at G2, and each was answered at G2 (table above). Suggested owner for every answer: the
security lead with the compliance owner; the product owner where scope changes. The risks described are
**Inferred** (reasoned from the spec, not observed). Each recommendation is a **Proposal**.

## Q9. Can a reader work out which candidates were rejected against a supplied list? (FR-004, FR-015)

**Question**: FR-004 makes the build deterministic, and the generator, configuration and seed are
committed. If a pack built against a supplied list is compared with a pack built from the same inputs
against the test list, every person whose name differs shows a candidate that was rejected against the
supplied list, meaning that candidate name matches or resembles a real office-holder. Must a
supplied-list build prevent this inference?

**Why it matters**: FR-015 forbids writing a rejected candidate anywhere. A diff of two packs would
reveal the same thing, and anyone with the committed generator could make that diff. A-03 defers whether a
supplied-list pack is kept, but the pack exists to be shown, so it leaves the data designer's machine
at some point. **Source**: FR-004, FR-015, A-03 (this spec); SYN-SAF-01, SYN-PRN-07 @ SDS v1.3.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | When a supplied list is used, people's names are drawn using an extra name seed that the person keeps with the list and never commits. FR-004 still holds for anyone who has the same configuration, seed, name seed and list. Test-list builds are unchanged | The cast's names differ throughout, so a diff shows nothing about which candidates were rejected; the person must keep the name seed to rebuild the same pack |
| B | Accept the risk and record it: rejected candidates are invented names, and only resemblance to some office-holder can be inferred | No change to the design; the security lead records an accepted risk |
| C | Decide at F-036 together with A-03, when it is known whether a supplied-list pack is kept or shared | Nothing built now. If F-036 picks A, the generator changes again |

## Q10. What "a log" covers when a supplied list is used (FR-015, FR-018, FR-020)

**Question**: FR-015 keeps supplied-list names and rejected candidates out of "a log". Does that include
everything else a build can leave behind or print?

**Why it matters**: The most likely leaks are a parse error that echoes a line of the list, a debug
print of a rejected candidate, a temporary copy, a cache or a test snapshot. FR-020 also asks the build
to "say why" a list was refused, which could quote the file. **Source**: FR-015, FR-018, FR-020 (this
spec); SYN-SAF-01 @ SDS v1.3; NFR-INT-10 @ NFR v1.5.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | Yes. Nothing the build writes or prints may hold a supplied-list name or a rejected candidate: console and error output, the FR-020 reason (which may give a line number, never its content), temporary files, caches, test snapshots and pipeline artefacts. Temporary copies are removed when the build ends, whether it succeeds or fails | One rule the tests can check by searching every output for the stand-in names (SC-005) |
| B | Only files named as logs, plus the pack, seeds and report | Smaller test surface; error output and temporary files can leak |
| C | As A, but temporary copies need not be removed | Leaves real names on the person's disk outside their own list file |

## Q11. Keeping a supplied list out of the repository (FR-015)

**Question**: How is "never committed" made to hold for a supplied list?

**Why it matters**: A list saved inside the checkout is one `git add` away from the repository, which
NFR-002 forbids. The brief says the file is local; it does not say how a mistake is stopped.
**Source**: Brief; FR-015, NFR-002 (this spec); SYN-SAF-01 @ SDS v1.3.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The build refuses a supplied-list path that is inside the repository checkout: no pack, and it says why | Testable in this feature; nothing outside the feature's code changes |
| B | A, and a person also adds a commit-time check against files that look like an office-holder list outside the test list's folder | Stronger; needs a change to human-owned files (hooks or the secret-scan configuration), which this feature cannot make |
| C | Rely on the person and code review | No control the tests can check |

## Q12. Supplied-list entries with no usable organisation (FR-009 to FR-011, Q5)

**Question**: FR-009 to FR-011 reject a match "in the same organisation". What happens to a supplied-list
entry that has no organisation, or names an organisation that is not in section 4.2?

**Why it matters**: Under a same-organisation rule, such an entry can never match, so a real
office-holder's name could pass screening without any warning. The question does not arise if Q5 is
answered "any organisation". **Source**: SYN-SAF-02 @ SDS v1.3; FR-009 to FR-011, FR-020 (this spec).

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The entry is screened against every organisation; the report counts such entries | Fails safe; a few more regenerations |
| B | The list is refused: no pack, and the build gives the line numbers (never the content) | Strict; the person must fix the list first |
| C | The entry is ignored and counted in the report | A real name can pass screening; not recommended |

## Q13. Making sure the committed test list holds no real office-holder (FR-014, NFR-002)

**Question**: The test list is committed. Its entries are invented names paired with real section 4.2
organisations, and they must look like names the generator produces, since the generator has to be able
to hit them. With no real list available (Manifest decision 5), what shows that no entry is, by chance, a
real office-holder of that organisation?

**Why it matters**: If one entry coincides with a real person, the repository would hold that real
person's name next to their real organisation and labelled as an office-holder. That breaks SYN-SAF-01 and
NFR-002 in a committed file, which is harder to undo than a pack. **Source**: Manifest decision 5; FR-014,
NFR-002 (this spec); SYN-SAF-01 @ SDS v1.3; NFR-SEC-D07 @ NFR v1.5.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The test list is covered by the same check as the pack's names: the real screening or the nominated reviewer's check of every name, recorded and checked at F-036 under Manifest decision 5. Until that check, the test list carries the same "not cleared" mark | No change to FR-014's shape; the reviewer's check covers a few more names |
| B | Test-list entries name a fictional organisation used only by the screening tests, never a section 4.2 organisation | No entry can read as a real office-holder of a real organisation; FR-014 changes, and the tests add that organisation to the cast |
| C | Accept "invented and marked as test data" as enough | Relies on the author alone |

## Raised after spec feedback 1

## Q14. Does the Local pack stay a true cut of the Pilot pack? (FR-001, assumption A-04)

**Question**: SDS §9.1 calls the Local pack "a small cut of the pilot pack", but the Pilot pack is built
by later features. Must the Local pack's organisations, people and interactions remain items of the
Pilot pack once it is built?

**Why it matters**: If not, tests written against the Local pack may not hold against the Pilot pack, and
later features may rename or replace Local people. Raised by the independent review (Worth fixing, FR-001).
**Source**: SDS §9.1 Local row @ SDS v1.3; Brief.

| Option | Answer | Implications |
|---|---|---|
| A (recommended, written as A-04) | Yes: the Local pack is drawn from the same world, seed and cast the Pilot pack will use; a later feature that grows the Pilot pack keeps the Local items | Matches "a cut of"; later features must not change the Local items |
| B | The Local pack is drawn from the same world only; later features may change it, and the reconciliation keeps it in shape | Freer for later features; "cut" is read loosely |

Owner: product owner. Due: G3. The spec carries this as assumption A-04, not as a decision.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `features.yml` (entry F-048) | 2026-12-01 | `9dd2af7a712e` |
| `specs/048-local-data-pack-at/review/spec-feedback-1.md` | Feedback 1 | `249a4b964dae` |
