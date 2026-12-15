# Clarifications pending — F-033 Migration, import and knowledge capture

**Needs input.** Seven questions have no answer in an approved source. For six of them, a recommended default is applied in `spec.md` and marked `(assumed - pending review)`; Q5 has option A applied as an interim. Each default is the most restrictive option, the cheapest to reverse and the closest to the baseline. **None of them is a person's decision.** The person approving G2 confirms or changes each one.

Q5 is a conflict between two approved sources. The coordinator (spec feedback 1, 10 Dec 2026) directed option A as the interim, labelled "interim, owner to decide A or B". No open marker remains in `spec.md`. The final decision is the product owner's, with the catalogue and compliance owners, and is not delegated.

Counts as written: assumed = 6, interim = 1, open markers = 0.

## Q1: When is a OneNote page's content kept as a document?

**Why it matters**: FS-MIG-05 says pages are "imported once as documents", with AI proposing interactions for a person to confirm, and that "each page becomes a capture item". FS-CAP-04 says nothing is saved from a mailbox or calendar without the user confirming, and a dismissed item keeps only its status and reference. Keeping every page as a document at import would store personal notes, which may hold opinions about people, before anyone has looked at them.

| Option | Answer | Implications |
|---|---|---|
| A | Each page becomes one capture item. Its content is stored as a document only when the user confirms the item, linked to the confirmed interaction. A dismissed item keeps only the F-018 minimum | Matches FS-CAP-04 and DC-12. A page that is dismissed is not kept in the hub |
| B | Every page is stored as a document at import, and each page also becomes a capture item | Keeps every page, including dismissed ones and pages with no stakeholder content. More personal notes are held |
| C | Pages are stored as documents only, with no capture item | Does not meet FS-MIG-05's acceptance ("Each page becomes a capture item") |

**Recommended default**: A. It is the most restrictive and is closest to the capture rules the product owner has already approved for F-018.
**What changes if another option is picked**: B adds a document write at import (CON-05) and a scope and sensitivity choice at import time; FR-019, Story 3 sc. 5 and 6 and SC-005 change.
**Applied in**: Clarifications; Story 3 sc. 5, 6; FR-019; SC-005.

## Q2: Which AI produces the proposals for OneNote pages and knowledge capture sessions?

**Why it matters**: FS-MIG-05 and FS-KCS-02 both need AI proposals. FS-AIC-01 (F-020, AI capture) already proposes summary, sentiment, topics, people, organisations, roles and deadlines for capture items, through the assistant connector (CON-11, F-019). FS-KCS-02 also asks for issues and state-of-play entries, which FS-AIC-01 does not list. A new AI service or agent needs the approvals in NFR-AI-11 and NFR-AI-12 and MS-29.

| Option | Answer | Implications |
|---|---|---|
| A | Use the existing AI capture path for pages; add the session proposal kinds (issues, state of play) as a change to that same path. No new AI service, model or agent | One AI path to review and approve (E09, NFR-AI-11, NFR-AI-12). F-033 depends on F-018, F-019 and F-020 (OI-02) |
| B | A separate AI agent for migration and sessions | A new AI service: MS-29 and full approvals; more to review and run |
| C | No AI in F-033: users enter everything by hand | Does not meet FS-MIG-05 or FS-KCS-02 |

**Recommended default**: A. It adds no AI service and keeps one place where AI behaviour is reviewed.
**What changes if another option is picked**: B adds a new AI service and an ADR; C drops FR-022 and FR-023 and changes the coverage of FS-MIG-05 and FS-KCS-02 to Out.
**Applied in**: Clarifications; Story 3 sc. 7; Story 5 sc. 3; Story 6 sc. 18; FR-022, FR-023; Governance flags (AI: Yes).

## Q3: Who may run each part?

**Why it matters**: FS 2.2 has no "import" right. The Data steward persona "reviews, merges, fixes" (FS 2.1), and workflow 8.7 has a "steward review". FS-KCS-02 says the participant confirms each proposal, but not who creates a session. The FS 2.2 Export column has "Own views" for SRIH Engager and "Config" for SRIH Hub Administrator, and neither is defined.

| Option | Answer | Implications |
|---|---|---|
| A | Import, review, load and sign-off: SRIH Data Steward only, in their own scopes. OneNote import: any user who may create capture items, from their own notebooks only. Sessions: created by SRIH Data Steward or SRIH S&E Lead; proposals confirmed only by the participant; spot-check by SRIH Data Steward. Export: roles with "Yes"; Engager only from their own saved personal view; Hub Administrator and Support Admin never | The narrowest reading of FS 2.1, 2.2 and workflows 8.7 and 8.8 |
| B | As A, and SRIH S&E Lead may also import and sign off | Wider; S&E Lead has Create "Scope" in FS 2.2 |
| C | As A, and SRIH Engager may export any list | Wider export; more data can leave the screens |

**Recommended default**: A.
**What changes if another option is picked**: FR-010, FR-029 and FR-031 and the Actors table change. Under A, an Engager is offered no export until F-027 saved views merge; C would change that.
**Applied in**: Clarifications; Story 1 sc. 13; Story 4 sc. 1; Story 5 sc. 1; FR-010, FR-029, FR-031; Actors and access.

## Q4: Which data classes may the notes and workbooks connectors read, and the seeds hold?

**Why it matters**: the catalogue approves SYS-005 OneNote for `general`, `sensitive`, `opinion`, and SYS-022 Excel for `general`, `general-personal` only. NFR-INT-08 says a connector carries only approved classes. **Observed**: `data/synthetic/seeds/sys-022.json` (pack 2.17.0) holds an access plant classed `sensitive`. The S&E master spreadsheet has "comments", which may be opinion. The data classification standard counts ring-fenced records as `restricted`, which neither target may carry.

| Option | Answer | Implications |
|---|---|---|
| A | Only the catalogue's classes. The current workbook plant is replaced. Workbook columns of other classes are not read on import. No canaries in these two seeds | Follows the catalogue as it stands. Ring-fenced notes and workbooks cannot be imported or seeded while A stands (OI-04) |
| B | Ask the catalogue owner to widen SYS-005 and SYS-022 first | Needs a catalogue change and the compliance owner; blocks the plan until done |
| C | Seeds may hold higher classes because they are synthetic | Breaks SIM-MCK-10 and IT-48 (the data class filter test) |

**Recommended default**: A. The catalogue owner may widen either target later by change request.
**What changes if another option is picked**: B adds restricted and Retail-facing items and canaries to the seeds and changes FR-034, FR-049 and the SIM-DAT-06 row.
**Applied in**: Clarifications; Story 6 sc. 9, 16; FR-034, FR-049; coverage row SIM-DAT-06; OI-04.

## Q5: What may an Excel export and refresh carry? — INTERIM A, owner to decide A or B

**Why it matters**: two approved sources point different ways, and the author may not choose between them (A4 rule 4):

- **The full list the user can see**: FS-MIG-06 acceptance @ FS v1.5, "Export downloads the list the user can see". FS-ACC-05 @ FS v1.5 adds that a hidden field is masked "on every screen, export and report", which implies the export otherwise carries what the screen shows, sensitive fields and restricted rows included for a cleared user.
- **Only the classes the target may receive**: IT-108 @ SIM v1.5 runs "Workbook import and export" through CON-07, so the export goes to SYS-022. NFR-INT-08 @ NFR v1.5 says "A connector shall send a field to a target only if that target is approved to receive its data classification". SYS-022 @ catalogue v2.7.0 is approved for `general` and `general-personal` only.

| Option | Answer | Implications |
|---|---|---|
| A | The export and the refresh carry only `general` and `general-personal` columns and rows. Other columns and rows are left out, and a note in the workbook says what was left out | Follows NFR-INT-08 and the catalogue. Exports of issue lists (state of play is `sensitive`) or restricted lists lose content |
| B | Widen SYS-022 in the catalogue to `sensitive` (and `restricted` for cleared users); the export carries what the user sees, masked fields masked | Follows FS-MIG-06 in full. Needs the catalogue owner and the compliance owner |
| C | Export is a download the hub produces without CON-07 and carries what the user sees; only refresh goes through CON-07 and is limited to SYS-022's classes | Export and refresh give different content for the same list; IT-108's export path differs from the baseline |

**Applied (interim, owner to decide A or B)**: A, on the coordinator's instruction in spec feedback 1. It is the most restrictive.
**Owner**: product owner, with the catalogue owner and the compliance owner (OI-05). Not delegated.
**What changes if B is picked**: FR-030, Story 4 sc. 2 and 5, SC-007 and the Data table row for exported contents change; the SYS-022 catalogue entry changes first.
**Applied in**: Clarifications; FR-030; Story 4 sc. 2, 5, 6, 11; SC-007. No `[NEEDS CLARIFICATION]` marker remains.

## Q6: How is "refresh" offered?

**Why it matters**: FS-MIG-06 carries its own open point, "[Confirm how refresh is offered now that lists are built in the web app.]". CON-07 "Imports, exports and refreshes workbooks". A refresh that runs on its own would need a standing grant to the user's storage and would send data without a user's action (NFR-INT-13).

| Option | Answer | Implications |
|---|---|---|
| A | Started by the user only: the user picks a workbook the hub exported for them earlier, and the hub rewrites its list table through CON-07 as that user, with what they may see now. No schedule, and no stored link or token | Uses CON-07's write (IT-108). Nothing refreshes without a user |
| B | A scheduled refresh of each exported workbook | Needs a standing grant or offline token; sends data without a user's action |
| C | No refresh: the user exports again | Simplest, but does not offer "refresh" (FS-MIG-06) |

**Recommended default**: A.
**What changes if another option is picked**: B adds a service identity or offline grant (an ADR and the security lead); C drops FR-033 and Story 4 sc. 6 to 8.
**Applied in**: Clarifications; Story 4 sc. 6, 7, 8; Story 6 sc. 16; FR-033.

## Q7: What volume of migration, notebook, workbook and session data does the pack carry in this build?

**Why it matters**: SYN 9.5 gives pilot counts for the migration defects (40 duplicate people, 55 leavers, 30 disagreements, 20 organisation defects) and SYN 9.4 gives 14 unverified records at T. This build runs on the Local pack (10 organisations, 40 people, 150 interactions, SYN 9.1), which F-048 says carries the 9.6 plants, not the 9.5 defects. 55 leavers in a 40-person Local pack would need extra people in the cast.

| Option | Answer | Implications |
|---|---|---|
| A | Full SYN 9.5 and 9.4 counts in the Local pack, adding the extra people to the cast as people who have left | Closest to the baseline numbers; grows the Local cast and may disturb F-048's reconciliation within 5% |
| B | At least one of each kind in the Local pack; the pilot counts recorded in the pack's required-counts table and reached when the Pilot pack is built | The pattern the product owner chose for F-005 (Q1), F-007 (Q6) and F-017 (Q7). The full counts are proved later (F-036) |
| C | Counts scaled down in proportion to the Local pack | Numbers not in any source |

**Recommended default**: B.
**What changes if another option is picked**: A changes FR-052 and Story 6 sc. 15 and 16 to exact counts and adds people to the cast.
**Applied in**: Clarifications; Story 2 sc. 10; Story 6 sc. 15, 16; FR-052; coverage rows SYN 9.4 and 9.5.

## Assumed defaults (one table)

| Question | Default applied | Why | What changes if the person picks another option |
|---|---|---|---|
| Q1 | Page content kept as a document only on confirm; dismissed keeps only the F-018 minimum | Most restrictive; matches FS-CAP-04 | B: document written at import; FR-019, SC-005 change |
| Q2 | Existing AI capture path; session kinds added to it; no new AI service | No new AI service; one review point | B: new AI service and ADR; C: FS-MIG-05 and FS-KCS-02 out |
| Q3 | Data steward imports; own notebooks; facilitator is a steward or S&E lead; participant confirms; FS 2.2 export with Engager on own views only | Narrowest reading of FS 2.1, 2.2, 8.7, 8.8 | FR-010, FR-029, FR-031 change |
| Q4 | Only catalogue classes for SYS-005 and SYS-022; workbook plant replaced; no canaries in these seeds | Follows the catalogue and NFR-INT-08 | B: catalogue change first; seeds gain restricted items and canaries |
| Q6 | User-started refresh only, through CON-07 as that user | Nothing leaves on its own (NFR-INT-13) | B: standing grant and ADR; C: no refresh |
| Q7 | At least one of each kind in Local; pilot counts recorded | Product owner's earlier pattern (F-005, F-007, F-017) | A: exact counts now; cast grows |

assumed=6 interim=1 open=0
