Ready for review

# G2 pack — F-015 Role lens — prepared by agent for human review

Addressed to the product owner (also security lead and architect under waiver WVR-001). Fourth round, after spec gate review 3.

**Hold**: even with a clean review, this feature waits at the spec gate until F-016 is merged into the base branch. The coordinator approves G2 then.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/015-role-lens/spec.md` | `f6ce17843085fe0127385148f779349dbd1d990e24ac8b7d9a4a19cd7fec085a` |
| `specs/015-role-lens/checklists/requirements.md` | `db8c561fa8b255dc44ad7b89063f86145343a3b0cf79f974d9d685dabace07e0` |
| `specs/015-role-lens/clarifications-pending.md` | `186d633ba96368cb2912a69bc0ef94dcc97216356a72613fc5c13f47840f4291` |
| `.specify/feature.json` | `22bcb37811bd4dff077564820d7fb77bb66d68b4229fba18c7cce2334d609a96` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- The role lens (FS-ROL-01 to 04): lists of the six record types can be narrowed by an "Internal role" and an "External role". A record matches when any link the user may open holds the role (FS-DM-05). The spec has 6 stories, 22 FRs, 3 NFRs and 9 SCs.
- Where: person and organisation pages and every list of the six types on the base branch, including the F-016 timeline and the F-013 proving lists. Not Home. Later lists carry it, enforced by an automated check.
- A filter, not a wall: "All contexts" gives exactly the unfiltered list; it combines with a list's own role filter; hidden links never make a match.
- Save and confirm: F-016's rules are kept (no save while a person row has no role). F-015 adds two confirm refusals, a pending suggestion and a hidden link with no role, both with F-016's one sentence.
- A suggested person and role live only in a pending AI Suggestion log entry, with no link until the user confirms or changes it; nothing is shown when the "people" or "roles" field mode, or all AI, is off. No AI runs here.

## 3. Trace coverage

Every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-ROL-04; FS-DM-05, 06; FS 9.3; FS 9.5 to 9.8; FS 5.1, 5.2; FS 5.4 and O2; BRU-01, BRU-02; D2; FS 12 (BR-32, FR-55); NFR-UX-01, 04, 05, 06, 09, 10; NFR-RF-01; NFR-SEC-D07; NFR-INT-09 to 11; SIM 3.2; SIM-MCK-05, 10, 12, 15, 16; SIM-CON-08; SIM-DAT-01 to 03, 06, 08, 10; IT-30, IT-109, IT-115, IT-121; SYN 12.1 steps 3 and 5; SYN 12.2; SYN-KEY-01, 02, 04, 06; SYN-PRN-04, 07; SYN-SEED-01 to 04; SYN-CHK-15, 16; SYN-TIM-01; SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06; constitution P10 |
| Covered in part | FS-ROL-01 (later lists); FS-ROL-02 (rule: F-016); FS-ROL-03 (suggestion made by F-020); FS-DM-02, 03, 04 (F-016); FS 9.4 S2, S4, S5, S6; FS 2.2; FS-REG-08 and BRU-09; FS-INT-06 and BRU-03; FS-AIC-02, 03; FS-AIG-01, 03, 04, 06; FS section 4 and FS-ACC-03, 04; NFR-PERF-02; NFR-AI-06; NFR-DAT-01; SIM 6.3, SIM 8 steps 3 and 5; SYN 4.2, 5.2, 6.2, 9.3, 9.6, 10.2; SYN 9.1, 9.2; SYN-CHK-08 (whole-pack role split not checked); constitution P7 (real-store enforcement: OI-F015-07) |
| Out of scope | FS-DM-01 (F-016 FR-015); FS 9.4 S1 (OI-F015-02); FS-POS-08 (F-022); FS-REG-04 (F-014); FS-AIC-01 (F-020); NFR-PERF-01, 09 (F-036); NFR-AI-11, 12 (F-020); SYN 10.3 (F-020) |

**Not run**: `check_traceability.py`, which applies from the tasks stage.

## 4. Review results

- Independent review pass 1: 8 blocking, 8 worth fixing, decided in `review/spec-feedback-1.md`.
- Independent review pass 2 (`reviews/spec-review.md`): 2 blocking, 5 worth fixing, all decided in `review/spec-feedback-2.md` and applied.
- Independent review pass 3 (`reviews/spec-review.md`): 1 blocking, 2 worth fixing, all decided in `review/spec-feedback-3.md` and applied. **No independent review has run since these edits.**
- **Observed** (grep): 0 `[NEEDS CLARIFICATION]` markers; 0 "assumed - pending review" marks. `clarifications-pending.md` ends `assumed=0 open=0`.
- **Observed**: `check_gate.py --baseline` passed in this round.

## 5. Decisions, assumptions and open questions

**Assumed defaults pending review**: none. Q1 to Q7 and the three points of review 3 were decided by the coordinator agent under DLG-001, not by the product owner in person.

| Question | Decision | Why | If you pick another option |
|---|---|---|---|
| Q1 Which views | Record pages and every list of the six types; not Home | Closest to FS 9.3; not blocked behind later features | Waiting for all lists blocks the feature |
| Q2 Confirm rule and role form | Reuse F-016; add only what is missing | One rule in one place | F-015 would duplicate F-016 |
| Q3 AI split | No AI here; pending log entries; nothing shown when Off | Most restrictive | AI approvals would enter this feature |
| Q4 Two roles and persistence | Two groups with "Any"; kept until cleared or sign-out | Matches FS-ROL-01 and "persistent" | FR-002 and FR-007 change |
| Q5 Home | No pills yet | Nothing on Home to filter | Pills that do nothing |
| Q6 Saving with no role | Not allowed; F-016's rule kept | Keeps FS-DM-01 and RS-04 | An approved integrity rule changes |
| Q7 Suggested person | Held in the log entry, no link | No rule changes | RS-04 changes, or the state cannot be created |
| Review 3: suggested role no longer allowed | "edited" or "rejected" is recorded; a suggestion for a person already linked is not shown | One result for each case (FS-AIC-03) | The entry could return and block a confirm |
| Review 3: AI settings | "people" Off, "roles" Off or all AI off hides it | Most restrictive | A suggested person shows while "people" is Off |
| Review 3: log access | Every reader of the log is bound | Constitution P7 | Reports or AI could name a hidden person |

**Please check** (Reviewer notes):
1. **F-023 Home card**: the feedback says F-023 registers none (OI-F023-12). **Observed** on `sdd/F-023` at `ec1956a`: FR-031 and T058 still register "Open risks", and OI-F023-12 is not committed there. If it stays, OI-F015-02 falls to F-023.
2. **"Show all contexts"** in an empty list is kept, as the lens's own "All contexts" action (FR-022).
3. **Two refusal sentences**: F-016 uses one when the form stops a save (T047) and another when a confirm is refused (T053). Each is used where F-016 uses it.
4. **Hidden link with no role** (FR-012 case b): the hub never creates such a link, so only loaded data can. It is kept so the confirm fails closed, but it needs OI-F015-04. Dropping it would remove that plan risk.

**Still to confirm** (Proposals): P-03 (at least 4 multi-role people), P-06 (an unseen suggestion keeps no outcome, so a second role suggested for a person already linked is never offered), P-07 (form pick lists and the Ask sources list need no lens), P-08 (the person-page sentence), P-09 (AI Off hides the suggested person too), P-10 (a suggestion for a person the owner may not open blocks nothing), P-11 (two rows for one person given the same role make one link, "AI confirmed" if either confirmed its suggestion).

**Open items**:

| ID | Item | Owner, by |
|---|---|---|
| OI-F015-01 | Add F-016 to F-015's `depends_on` in `features.yml` | Product owner, before the plan |
| OI-F015-02 | Home pills come with the first feature that fills a six-type card | Product owner, after F-051 |
| OI-F015-03 | Roles seen counts confirmed interaction links only | Product owner |
| OI-F015-04 | Refusing on a hidden role-less link needs a service identity or a record-store rule; neither is approved | Architect and security lead, G3 |
| OI-F015-05 | The new cases may not fit within 157 interactions | Product owner, G3 |
| OI-F015-06 | AI capture holds suggested people in the log entry, not as role-less links | F-020, at its specify |
| OI-F015-07 | How the real record store stops a log entry naming a person its reader may not open | Architect and security lead, with the compliance owner (D14), G3 |

**WVR-PERF-01** is cited by NFR-001 but its record does not exist yet; the owner places it before G5.

**Assessments triggered before G3**: ring-fencing and residency (D14); privacy and automated decisions (D12; REG-004 To confirm); CON-08 connector and records mock specifications (D11); E09 AI safety review; cost model (D13), zero with the reason. Potential REG rows: REG-001, REG-003, REG-004, REG-008. The compliance owner decides.

## 6. Changes since the last pack

No approval yet. Since the third pack: a suggested role that is no longer allowed now gets an outcome; a suggestion is not shown while the draft links that person; the "people" field mode also hides a suggestion; the access rule binds every reader of the log; "AI confirmed" needs a shown suggestion; Story 5 sc. 9 to 11; new pack cases in FR-018 item 7; P-11; OI-F015-07. Downstream effects: `specs/015-role-lens/review/impact.md`.

## 7. Agent self-check

- **Rules followed**: `prompts/apply-feedback.md` and the specify and clarify list of `prompts/author-self-check.md`. No human-owned file was edited. Nothing was committed or pushed.
- **Reads from other branches** (`git show` and `git grep`, read-only): `sdd/F-016`, `sdd/F-023`, `sdd/F-051`. Their text may change before merge.
- **Stop events**: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's recommendation, not a decision)

Run the next review, settle the F-023 Home card point, and approve G2 once F-016 has merged, after checking that its form, save rule and sentences did not change. Look closely at OI-F015-04 and OI-F015-07: either could stop the plan.

Waiting for human decision on G2.
