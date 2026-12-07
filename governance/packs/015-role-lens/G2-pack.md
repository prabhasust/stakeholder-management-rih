Ready for review

# G2 pack — F-015 Role lens — prepared by agent for human review

Addressed to the product owner (also security lead and architect under waiver WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/015-role-lens/spec.md` | `ef83617eda32f444e4e04f8a364ab8bc71afa7ecefef0da6c35c0ab317606018` |
| `specs/015-role-lens/checklists/requirements.md` | `a0c1b644e905414bbe8b3f613a8d1eb3289ced43a55bdcc2e9d2a8f40d27b077` |
| `specs/015-role-lens/clarifications-pending.md` | `e9ba42c29324155e65a28ba1e080c65925afaaf5f6dfda0e168cdf00f816d4c6` |
| `.specify/feature.json` | `22bcb37811bd4dff077564820d7fb77bb66d68b4229fba18c7cce2334d609a96` |

These hashes come from `check_gate.py --hash`, run after the last edit to each file.

## 2. Summary in five lines

- The role lens (FS 6.2, FS-ROL-01 to 04): any list of interactions, issues, commitments, risks, documents or positions can be narrowed to one stakeholder role and/or one client role. A record matches when any link the user may open holds that role (FS-DM-05). The spec has 6 stories, 21 FRs, 3 NFRs and 9 SCs.
- Where the lens appears now: "All contexts" plus one pill per role on the person and organisation pages, role pills on Home (the owner's concept screens, 7 Dec 2026), and every list of the six types on the base branch. Later lists carry the same lens; an automated check fails any list that lacks it (FR-005).
- A filter, not a wall: "All contexts" gives exactly the unfiltered list. A link the user may not open never makes a record match, because a link takes the stricter scope of its record and its person (F-005 RS-03). Every surface goes into the ring-fencing pack and the canary sweep.
- A role on every link: a draft interaction cannot be confirmed while anyone on it has no role, a wrong-side role or an unconfirmed suggestion. The hub refuses this on every route.
- Suggested roles show as "AI suggested" until a person confirms or changes them. No AI runs in this feature; F-020 makes the suggestions. The pack generator and answer key are extended with every role-lens case (FR-018, FR-019).

## 3. Trace coverage

**Observed**: every baseline id cited in `spec.md` has a row in its Scope coverage table.

| Status | IDs |
|---|---|
| Covered | FS-ROL-02, FS-ROL-04; FS-DM-01, 03, 04, 05, 06; FS 9.3; FS 9.5 to 9.8; FS 5.1, 5.2; FS 5.4 and O2; FS 2.2; BRU-01, BRU-02; D2; FS 12 (BR-32, FR-55); NFR-UX-01, 04, 05, 06, 09, 10; NFR-RF-01; NFR-SEC-D07; NFR-INT-09 to 11; SIM 3.2; SIM-MCK-05, 15, 16; SIM-CON-08; SIM-DAT-01 to 03, 06, 08, 10; IT-30, IT-109, IT-115, IT-121; SYN 12.1 steps 3 and 5; SYN 12.2; SYN-KEY-01, 02, 04, 06; SYN-PRN-04, 07; SYN-SEED-01 to 04; SYN-CHK-08, 15, 16; SYN-TIM-01; SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06; constitution P10 |
| Covered in part | FS-ROL-01 (later lists: F-016, F-021 to F-024, F-026); FS-ROL-03 (the suggestion is made by F-020); FS 9.4 S1, S2, S4, S5, S6; FS-REG-08 and BRU-09 (admin screens: F-034); FS-INT-06 and BRU-03 (drafts: F-016); FS-AIC-02, 03; FS-AIG-01, 03, 04, 06; FS section 4 and FS-ACC-03, 04 (F-006); NFR-PERF-02 (measured in the end-to-end pass before F-036); NFR-AI-06; NFR-DAT-01; SIM 6.3, SIM 8 steps 3 and 5; SYN 4.2, 5.2, 6.2, 9.3, 9.6, 10.2; SYN 9.1, 9.2 |
| Out of scope | FS-POS-08 (F-022); FS-REG-04 (F-014, merged); FS-AIC-01 (F-020); NFR-PERF-01, 09 (F-036); NFR-AI-11, 12 (F-020's AI service); SYN 10.3 role-suggestion scoring (F-020) |

**Not run**: `check_traceability.py`, which applies from the tasks stage.

## 4. Review results

- **Observed**: in the requirements checklist, 16 of 16 items are ticked after two validation passes. Pass 1 found three FRs with no acceptance scenario (FR-005, FR-016, FR-017) and three cited ids with no coverage row (FS 2.2, SIM 3.2, constitution P10). All six are fixed.
- **Observed** (grep): `spec.md` has 0 `[NEEDS CLARIFICATION]` markers. 20 lines carry "assumed - pending review", all tied to Q1 to Q5. `clarifications-pending.md` ends `assumed=5 open=0`.
- **Observed**: `check_gate.py --gate G0 --gate G1` and `--baseline` passed in this session. The baseline hashes match the manifest.
- **Not run**: E01 independent spec review. The entry check "E01 has no Critical findings" is therefore still open; a reviewer runs E01 before approval.

## 5. Assumptions and open questions

**Assumed defaults (pending your review)**. Each is applied in `spec.md`. Confirm each one or pick another option.

| Question | Default applied | Why | If you pick another option |
|---|---|---|---|
| Q1 Which views get the lens now | A: record pages, Home and every list of the six types on the base branch; later lists carry it, enforced by an automated check | Closest to FS 9.3 "every list page"; not blocked behind six features | B: the plan waits for the list features. C: FR-005's check is dropped |
| Q2 Who owns "role before confirm" and the role-per-person choice | A: this feature; the hub refuses on every route; forms stay with F-016 and F-018 | One rule in one place; most restrictive | B: FR-012, FR-013 and Story 4 move to F-016 |
| Q3 FS-ROL-03 split with F-020 | B: no AI here; show "AI suggested" until confirmed; F-020 makes suggestions; tests use the answer key | Adds no AI behaviour; keeps BRU-02 in one place | A: AI service and approvals enter this feature. C: FR-014, FR-015 and Story 5 move to F-020 |
| Q4 Stakeholder and client role together; persistence | A: one of each, both must match; the choice follows the user across pages until cleared or sign-out; never stored | Matches the concept's single-select pills and FS 9.3 "persistent" | Only FR-002 and FR-007 change |
| Q5 What Home pills filter | A: cards built from the six types; other cards say "Not filtered by role" | Least intrusive; no new rule | B: adds a rule for people cards. C: no pills on Home |

**Assumptions** A-01 to A-05 and **Proposals** P-01 to P-04 are in `spec.md`. Check these in particular:
- **A-02**: the screen patterns come from the F-051 design system (§10, §12.1). F-051 is not merged, and the plan builds on its finished branch.
- **A-03**: a suggestion the user changes is saved with role source "User".
- **A-04**: client roles in the pack are labelled placeholders until the client decides O2.
- **P-02**: the record header, details, owners and Roles seen are not filtered by the lens.
- **P-03**: the role split must be within 5 percentage points of SYN 9.3, and the Local pack must hold at least 4 multi-role people.

**Assessments triggered before G3** (governance flags): ring-fencing and residency (D14); privacy and automated decisions (D12; REG-004 is To confirm); the CON-08 connector and records mock specifications (D11); E09 AI safety review; the cost model (D13), which states zero with the reason. Potential REG rows: REG-001, REG-003, REG-004, REG-008. The compliance owner decides which apply.

## 6. Changes since last approval

None. This is the first G2 pack for F-015.

## 7. Agent self-check

- **Rules followed**: A1, A4 and A6. The spec says what is wanted and does not choose a technology. Every FR and NFR carries `(src: …)`. Facts, assumptions and proposals are labelled. No human-owned file was edited. The author self-check (`prompts/author-self-check.md`, specify list) was applied and its findings were fixed.
- **Checks run**: G0 and G1 gate check, and the baseline hash check, both passed (**Observed**). Build, test, lint, type check and scan: not applicable at specify (no code changed).
- **Agent context file**: not updated. `CLAUDE.md` and `AGENTS.md` are human-owned.
- **Reads outside this checkout**: `design/design-system.md` was read from branch `sdd/F-051` with `git show`, read-only, to apply the owner's concept-screen pattern.
- **Stop events**: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's recommendation, not a decision)

Run the E01 independent spec review. Then approve G2 with Q1 to Q5 as defaulted, unless you want the lens to cover only the record pages (Q1 C) or Home cards about people to follow "Roles seen" (Q5 B).

Waiting for human decision on G2.
