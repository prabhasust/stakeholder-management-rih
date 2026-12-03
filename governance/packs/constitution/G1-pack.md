**Ready for review.** This is a G1 pack for replanning after F-006. It proposes **one MINOR
amendment**: 1.2.0 → 1.3.0 (P7, kept replies). It does not approve anything.

# G1 pack: constitution replanning after F-006, prepared by an agent for human review

## 1. What you are approving

This is a project-level replanning stage on branch `sdd/R-F-006`. There is no active feature.

| Artifact | Version | SHA-256 |
|---|---:|---|
| `governance/packs/constitution/constitution.draft.md` (proposed) | 1.3.0 | `f2aec5bc14b1d98bd59af6cb83a29060aa3cf7f0d6a0818ce0343beb78c3d3aa` |
| `.specify/memory/constitution.md` (current, not edited) | 1.2.0 | `37cd950b5362c14147699a7d75d45003ce70bf20ca56613e50833df28fc8727f` |
| `governance/packs/constitution/amendment-notes.md` | F-006 replanning | Reasons for the change and for each candidate left out |

## 2. Summary in six lines

- In F-006 a repeated Idempotency-Key got its kept reply before the access decision ran. A caller
  who had lost the role still got the first reply (review pass 2, blocking 3).
- The first fix still let a failed input check reach the kept reply (pass 3, blocking 1).
- F-012's merged background service has the same pattern (**Inferred**, `routes.ts:54-61`).
- BE-13 and API-08 make every write route keep replies. No source says to decide before a replay.
- Proposed: P7 adds that every request, a repeat included, is decided against the current
  settings, and a kept or cached reply goes only to an allowed caller. MINOR; nothing loosened.
- P10 gaps, a wiring gap (second time), cross-feature contract edits and a mock rule-id clash go
  to standards, templates and the backlog, not into the constitution.

## 3. Trace coverage

Only P7 changes. Every other principle keeps the sources and checks it has in 1.2.0.

| Principle | Source | How it is checked |
|---|---|---|
| P7 One access rule (amended) | BI-17, NFR-RF-01, NFR-RF-03, NFR-RF-04; fail-closed from F-008 pr-feedback-1 item 2 and P-13; kept-reply rule from F-006 `pr-feedback-2.md` item 1 and `pr-feedback-3.md` item 1 and its decision | Ring-fencing test pack (GTE-RF-01) and each plan's Constitution Check (reviewer). There is no dedicated catalogue control; this is review-only |

| Principle | How F-006 tested it | Result |
|---|---|---|
| P7 (kept reply) | Fail-first tests: export, settings change and scope change replay after the role is removed, with the same body, an undeclared property and no If-Match (notes, revise rounds 2 and 3) | Met in simulation (**Observed** by the implementer; mock is early warning, P18) |
| P7 (fail closed) | Missing settings grant nothing (AM-10); unreadable scope reaches nobody (T051); F-049 routes refuse with 403 | Met in simulation |
| P6 | The log writer uses a listed create-only service identity (AM-13) | Met in simulation; real privileges are sandbox (T107) |
| P10 | T117 lists eight tests without their own failing run as gaps | Gap reported; still review-only |

## 4. Review results

**Observed checks (this session)**
- `python3 governance/scripts/check_gate.py --gate G0` passed. Waiver WVR-001 is in force until
  2027-03-31.
- `shasum -a 256`: the draft is `f2aec5bc14b1…`; the current file is `37cd950b5362…`.
  `git diff --stat` shows one file changed (the draft): the sync report, version line, P7, one log
  row and three source rows.
- A grep of `governance/standards`, `harness`, `prompts` and `.specify/templates` for a rule to
  decide before a replay found none.

| G1 checklist item | Result |
|---|---|
| E00 constitution review has no Critical findings | Not run. An independent reviewer should run E00 on the draft |
| Amendment procedure followed (Part C) | Yes: MINOR bump, dated 2026-12-04, one log row, affected features and gates named |
| No MUST loosened | Yes. P7 only adds a restriction |
| Security lead consulted | Needed: P7 is an access rule. The product owner acts as security lead under WVR-001; the approval record must show it (Part C rule 1) |
| Approval record created | Not run. This is a human action |

Build, test, lint, type-check, scan, residency and Graph-scope checks do not apply to a
documentation-only stage, and none were run.

## 5. Assumptions and open questions

- **Needs human decision:** Is "a refused repeat is logged like a first call" right for the
  constitution? It comes from the pr feedback 3 decision. If approvers prefer to leave logging to
  the feature, delete that sentence; the rest of the rule still stands.
- **Needs human decision:** Confirm F-012 is non-conforming (**Inferred** from code reading, not a
  test), and add a backlog item to fix it. F-012's caller key includes the bearer token, but a
  settings change under the same token would still get the kept reply.
- **Needs human decision (repeated):** Install the P10 controls: (a) an E06 reject rule, (b) a
  commit-order check, (c) tasks-template wording.
- **PROPOSAL:** The tasks template asks for a started-backend integration test for each new route
  (F-006 T120, F-007 T098).
- **PROPOSAL:** BE-13 or API-08 points to P7's kept-reply rule (architect).
- **PROPOSAL (repeated):** The API standard says an additive contract change is a minor version.
  The mock standard allocates rule ids from one list per mock (CR-F006-02).

## 6. Changes since last approval

The last G1 approval was 1.2.0 (after F-008). The F-007 replan made no change. This round changed
`constitution.draft.md` (P7 and the version, header, log and sources), `amendment-notes.md` and
this pack. No template, human-owned file, roadmap or file under `specs/` was edited.

## 7. Agent self-check

- Did not edit `.specify/memory/constitution.md` or any other human-owned file.
- Followed `prompts/replan.md`. The default is no change. This change meets its first and second
  reasons to amend. No MUST was loosened; the mission and tech stack are unchanged.
- Did not edit an agent context file or any `.specify/templates/*` (governance step 3).
- No injection-suspect content was found.

## 8. Recommendation

**Recommendation only:** Accept 1.3.0 after the security lead is consulted and the two questions in
section 5 are answered. If approvers reject it, copy `.specify/memory/constitution.md` over the
draft to reset it to 1.2.0, and "no change" stands.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `governance/packs/constitution/constitution.draft.md` | 1.3.0 (proposed) | `f2aec5bc14b1` |
| `.specify/memory/constitution.md` | 1.2.0 (approved) | `37cd950b5362` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/006-access-model/review/pr-feedback-2.md` | As merged | `533f778b0886` |
| `specs/006-access-model/review/pr-feedback-3.md` | As merged | `6d53c28abf3d` |
| `specs/006-access-model/reviews/pr-review.md` | Pass 3 | `9d61b50807e0` |
| `specs/006-access-model/implementation-notes.md` | As merged | `8528a64a8334` |
| `specs/006-access-model/tasks.md` | As merged | `54690420476a` |
| `services/background/src/api/routes.ts` | F-012, as merged | `1a71d5206b39` |
