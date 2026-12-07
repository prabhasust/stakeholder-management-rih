Needs input

# G2 pack — F-031 Data quality, stewardship and weekly digest — prepared by agent for human review

Addressed to the product owner (Q1 and Q2 also to the security lead, Q1 also to the compliance owner; one person under waiver WVR-001). Revision 1, written at the specify stage on 2026-12-08 with no person available.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/031-data-quality-stewardship-and/spec.md` | `a47a159cc0822920ae3e6f61892f89056411cf6e015cb13d0193555f91fa671a` |
| `specs/031-data-quality-stewardship-and/checklists/requirements.md` | `ac2f5f26457beb29608449611438ee64ef808a83463749c0775836f2b61252a6` |
| `specs/031-data-quality-stewardship-and/clarifications-pending.md` | `bc0d6fdf1c6f7dfb41d77e7005dccc9e65f474e0b4bb476adf9f43dbd3baed76` |
| `specs/031-data-quality-stewardship-and/review/G02-FS-DQ-01-vs-F006-FR-006.md` (draft report) | `71c2fc92d05a45406a6cb5dcf0719da1549e70805faf8322061ad342280e0cd4` (draft, not an approval input) |
| `.specify/feature.json` | `a0f2f21ebc1bddbb4cc7a383309bb0c3b08a74cc5c9ba6e7e78915e857b9ad52` |

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- Every person, organisation, issue and position gets a **named steward**. People, organisations and positions get a **next review date** from configurable periods (6 and 3 months by default), and a steward **recertifies** a record in one action. That covers 10 user stories, 28 FRs, 5 NFRs and 12 success criteria.
- The hub **flags stale records**: no confirmed contact in 60 days, or a person Moved or Left. That includes the client's own staff when the directory shows they moved or left (carried from F-009 and F-014).
- A **Data quality page** (S17) for data stewards and the S&E lead brings together Reviews due, Stale, Unverified, No steward and Leaver handover, with the four measures from NFR-DAT-07.
- A **weekly digest** for each user is written at 7:00 am Canberra time on their day (Monday by default): what changed, what is overdue, what is next, and for the S&E lead, new interactions by role. Each digest is worked out with the user's own access, kept in the hub, and handed over for email or Teams. **Sending** is F-032's (Q1, following F-017 Decision Q4).
- The pack generator is extended, with a new minor version, to cover stewards, overdue and due-soon reviews, stale and boundary cases, internal leavers and movers, digest content and choices. Each has answer-key entries. Nothing in the feature uses AI.

## 3. Trace coverage

**Inferred** (read while writing, not by script): every FS §6.16 ID and every ID the spec cites has a row in the spec's coverage table.

| Status | IDs |
|---|---|
| Covered | FS-DQ-02, 03, 04; FS-NOT-05; FS §9.4 S17; FS §5.2 and §5.4 (steward, review date, status, periods, threshold); NFR-DAT-01 (this feature's changes), 07, 08, 09 (reassignment half); NFR-MNT-01 (this feature's settings); NFR-INT-03, 06, 09, 11; NFR-RF-01, 04; NFR-PRV-02, 04; NFR-UX-01, 03 to 06, 09, 10; NFR-PERF-02, 08 (quick checks); SIM §7.2 `tick`; SYN-KEY-01, 04, 06; SYN-SEED-01 to 05; SYN-TIM-01, 02; SYN-GEN-04; SYN-CHK-08, 19 |
| Covered, interim | FS-DQ-01 (hub administrator sees counts only, Q2; G02 report draft) |
| Covered in part | FS-DQ-05 and FS-DQ-06 (written and handed over; sending is F-032's); FS-POS-07 (flag here; position screens F-022); FS §9.4 S20 (digest channel and day only); IT-20 (in-hub and hand-over; mail and Teams legs after F-032); IT-127; SIM §3.2 CON-02 and CON-04 rows |
| Out of scope (carried by) | FS-R2-03 duplicate merge and gap reporting (Release 2); FS-R2-14 (F-044); FS-PRI-05 (F-025); ARIA leavers and duplicates (F-033); SYN content type 28 Teams digests seed (F-032); Pilot pack totals (OI-05) |
| Applied | Manifest decisions 1, 2, 4, 5; F-009 P-01 and Q3; F-014 hand-offs; F-017 Decision Q4 |

## 4. Review results

- **Not run**: independent spec review (E-review), the traceability script.
- **Observed**: `check_gate.py --gate G1` (which also checks G0) and `--baseline` passed on 2026-12-08.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 41 lines marked "(assumed - pending review)", covering Q1 to Q6. `clarifications-pending.md` ends `assumed=6 open=0`.
- **Observed**: the requirements checklist has 16 of 16 items ticked, after one iteration that added Story 4 scenarios 7 and 8.
- **Observed** (pack 2.10.0): no record in the records seed names a steward. Every generated person, organisation and position has a fixed review date of 2027-06-01 or 2027-03-01, so none is overdue at T. Only GOV-010 is Moved and GOV-016 is Left. There is no digest choice and no internal Moved or Left person. Issue and position schemas have no steward field.
- The author self-check for specify (`prompts/author-self-check.md`) was applied, and its findings were fixed in the files.

## 5. Assumptions and open questions

### 5.1 Assumed defaults (one table, as `prompts/clarify-headless.md` step 5 asks)

| Question | Default applied | Why | What changes if another option is picked |
|---|---|---|---|
| Q1 Digest delivery and mail or Teams text | F-031 writes, keeps and hands over the digest; F-032 sends it. Restricted items appear in mail or Teams text only as "open the hub" lines | Follows F-017 Decision Q4 and F-032's brief; keeps restricted content in the hub | Building sending here adds CON-02 send, CON-04 and its mock, a permission entry and an ADR |
| Q2 Hub administrator and "no steward" (**interim**, two approved sources differ) | Counts per record type only; the named list goes to data stewards and the S&E lead | Keeps F-006 FR-006's control; G02 report draft for the product owner and security lead before G5 | Option B reopens F-006 with a change request and security review |
| Q3 Steward eligibility and rights | Steward holds SRIH Data Steward and may open the record; Data Steward or S&E Lead assign by scope; Data Steward with update right recertifies | Mirrors F-014 FR-012 and F-014 Q4 | Refusal cases and answer key change |
| Q4 Local pack counts | SYN §9.4 and §9.5 figures (9, 12, 5, 3); at least 3 Moved and 3 Left external; 1 internal leaver and 1 mover; boundary and access cases | Baseline figures fit the Local pack | Counts in FR-025 and SC-002, SC-003 |
| Q5 Digest details | Owner, secondary or steward stakeholders; 7 days back and ahead; Canberra time; Teams and Monday defaults, user picks; "Nothing new this week"; no digest for administrator, compliance reviewer, support administrator | FS S20, SIM §8 step 1, SYN §12.1, F-006 FR-006 | FR-016, FR-017, FR-021 |
| Q6 Review dates and completeness | Review dates on person, organisation and position only; period change applies next time a date is set; completeness lists as settings seeded from FS §5.2 key fields | FS §5.2 and §5.4 give these fields and periods only | Issue schema change, or a bulk recalculation |

### 5.2 Other open items

| Item | Owner | Due |
|---|---|---|
| OI-01 G02 report: FS-DQ-01 against F-006 FR-006 (Q2) | Product owner; security lead | Before G5 |
| OI-02 Add the F-031 hand-over to F-032's brief (sending, permission, ADR from F-017 OI-05) | Product owner | Replanning after F-031 |
| OI-03 Steward on issue and position: schema change, ADR and G3 change request | Tech lead; architect | G3 |
| OI-04 Where the digest choice and latest digest are kept ("Digest Preference" is a Release 2 table in FS §5.2) | Tech lead; architect | G3 |
| OI-05 Pilot pack totals (SYN §7.3) | Product owner | Before F-036 |
| OI-06 Glossary terms | Term owners | Before G7 |
| A-01 to A-12, P-01 (leaver handover list) | As in spec | G2 or G3 |

## 6. Changes since last approval

None. This is the first G2 pack for F-031.

## 7. Agent self-check

- Rules followed: A1, A4 and A6. Only this feature's folder, its pack folder and `.specify/feature.json` were written. No human-owned file was edited. Nothing was committed.
- Checks run (**Observed**): `check_gate.py --gate G1` and `--baseline` passed; marker and requirement counts as in section 4; file hashes as in section 1.
- Stop events: none. Injection suspects: none.
- Governance flags raised (assessments before G3):
- Ring-fencing and residency (D14): new surfaces (Data quality page, flags, in-hub digest, digest text).
- Privacy and automated-decision (D12): stale flags, internal staff Moved and Left, people named in digests. `REG-003` and `REG-004` are candidates.
- Connectors: only existing CON-08 and CON-01, plus CON-13 if the plan routes change events there. CON-02 and CON-04 sending is F-032's.
- AI: **No**. Cost: **No** new charge.
- Regulatory candidates for the compliance owner: `REG-001`, `REG-003`, `REG-004`, `REG-006`, `REG-008`.

## 8. Recommendation (the agent's recommendation, not a decision)

Approve G2 with the six defaults as written, after reading Q1 (sending left to F-032) and Q2 (interim, counts only for the hub administrator). Q2 stays interim until the G02 report is decided before G5. If you would rather F-031 send mail and Teams itself, choose Q1 option B before the plan starts, because it adds a permission entry and an ADR.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| Full list | — | In `spec.md`, "Sources used" |

Waiting for human decision on G2.
