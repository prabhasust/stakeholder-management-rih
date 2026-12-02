# Independent review: spec gate

Pass: 3

Blocking findings: 0

Reviewed: `spec.md` (SHA-256 `8577647893c1…`), `clarifications-pending.md` (`50a20141dd92…`), `checklists/requirements.md`, `review/spec-feedback-2.md`, `review/impact.md`, `governance/packs/005-record-store-connector-and/G2-pack.md`. Checks from `E01-spec-review.prompt.md` and the "Specify and clarify" list in `prompts/author-self-check.md`, limited to the pass 2 findings and what their fixes changed. **Observed** in this session: `check_gate.py --gate G1` passes (WVR-001 in force). G2 was not checked, as the review rules require. `git status` shows only untracked files under `specs/005-record-store-connector-and/` and `governance/packs/005-record-store-connector-and/`, so no human-owned file was changed by the run.

## Pass 2 findings

| Pass 2 finding | Status |
|---|---|
| N1 Parent rule contradicts refusal rule | **Fixed.** Story 2 scenario 14 is limited to records with no parent. Scenario 15 (child takes the parent's values), scenario 16 (differing value refused, nothing saved) and scenario 17 (link takes the stricter sensitivity; a General link is refused) now agree with FR-014 (a), (b), (c), the Edge Cases line and SC-012. All three rules are recorded as a Decision with owner and date (Clarifications, N1). I found no scenario pair that cannot pass together. |
| N2 Canary minimum asks a link to hold free text | **Fixed.** Links are excluded from the free-text kinds. Scenario 17, FR-038, SC-002 and Q1 (spec and `clarifications-pending.md`) say the same thing: six kinds with free text, Ministerial – restricted, Network and Retail-facing, plus one link to a canary-bearing restricted artefact that is checked as not returned. The reviewer note explains why Executive and Shared services do not count. |
| Worth fixing: scenarios 8 and 9 on one line | **Fixed.** Scenario 9 is on its own line. |
| Worth fixing: link to a restricted person | **Fixed** by N1 (c) and scenario 17. |
| Worth fixing: G2 pack stale | **Fixed in substance.** **Observed**: the pack's section 1 hashes match all five files (`shasum -a 256`), and the 111 / 86 / 16 / 9 coverage count matches the table (counted with `grep`). One line is out of date; see below. |

## Blocking

None. Approving the spec as it stands does not build the wrong thing, break a requirement or weaken a control. Q8 (which scope is stricter across two ring-fenced scopes) is open, assigned to the product owner before G3, and stated in FR-014 (c), scenario 17 and the coverage table. It is not written into the spec as decided.

## Worth fixing

- `spec.md` FR-014 (b) and (c), Story 2 scenarios 16 and 17: a link sent with a sensitivity *stricter* than both its artefact's and its person's (for example Ministerial – restricted on two General records) is neither clearly accepted nor refused. Rule (b) says a differing value is refused; rule (c) says the link takes the stricter. A test author can read it either way. Fix: add "a link sent with any value other than the stricter is refused" to scenario 17 and FR-014 (c), or say a stricter value is allowed.
- `spec.md` FR-014 (b), Story 2 scenario 15: the child tables are named with "such as" (position version, briefing source, migration row) and the link. Tables that point at another record but are not named (commitment's source interaction, relationship assignment's stakeholder, AI suggestion's target record, capture item) are not placed on either side of the rule. `review/impact.md` hands the table-by-table marking to `data-model.md`, so this does not change what gets built today, but the tests for scenarios 14 and 16 depend on it. Fix: say in the spec that the plan lists, for each FS §5.2 table, "no parent" or "child of X", and that the product owner confirms the list at G3.
- `spec.md` SC-012 and Story 2 scenario 17: "100% of links carry the stricter of their artefact's and person's … scope and sensitivity" cannot be tested for a link across Network and Retail-facing while Q8 is open. Fix: add "for links whose artefact and person are in the same scope" until Q8 is decided, and say the seed holds no cross-scope link until then.
- `spec.md` Story 3 scenario 17 and FR-038: "at least one canary … in each ring-fenced scope" does not say whether the scope canary must also be at Ministerial – restricted, or whether the six per-kind canaries must be spread over both scopes. The smallest reading (six canaries at Ministerial – restricted in any scope, plus one in each scope) works, but a generator and a test could read it differently. Fix: state the smallest accepted reading in one sentence.
- `governance/packs/005-record-store-connector-and/G2-pack.md` section 4: it describes only pass 1 and says "Not run: a second independent review of this revision". Reviews of pass 2 and 3 now exist. `spec.md` Sources used and `clarifications-pending.md` Sources used also list the pass 1 review hash. Fix: regenerate the pack after the next revision and cite the current review.

## Checked and found sound

- Every Decision in the spec (Q1 to Q5, no queue and no copy, every record scoped, N1, N2, classification) carries an owner and the date 2026-12-01, and matches `review/spec-feedback-1.md` and `review/spec-feedback-2.md`. `spec.md` has no `[NEEDS CLARIFICATION]` marker (**Observed**: `grep` count 0).
- Q6, Q7 and Q8 are open questions with options and a recommended default in `clarifications-pending.md`, each with an owner and a due point (OI-03, OI-04, OI-05). OI-01 and OI-02 are assigned to people. The agent did not edit the human-owned catalogue.
- Feedback #2 was applied in full: scenarios 14 to 17, FR-014, Edge Cases, FR-038, SC-002, SC-012, Q1, the scenario 9 line break, and the regenerated pack and checklist. The checklist and `impact.md` hashes match the pack.
- Coverage table: 86 covered, 16 partial, 9 out of scope, 111 rows (**Observed** by counting). Each partial and out-of-scope row names its reason or carrier.
- The reviewer note on A-02 is correct: A-02 and SYN section 9.3 split records only between Network and Retail-facing.
- `review/impact.md` lists what the plan must take up for N1, N2 and Q8, and correctly says no plan, data model, contract or tasks exist yet.
- No real person, address, domain or identifier, and no technology choice beyond what the baseline fixes.
- INJECTION-SUSPECT: none found in the reviewed files.
