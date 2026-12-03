# Constitution Amendment Notes: F-008 Replanning

**Ready for review.** **Decision (proposed): one MINOR amendment, 1.1.1 → 1.2.0.** P7 gains a
fail-closed rule. After replan feedback 2 and 3, P6 also gains a rule for system-owned records.
Nothing else changes. `.specify/memory/constitution.md` was not edited. The proposal is in
`constitution.draft.md` (SHA-256 `37cd950b5362…`, **Observed**).

## Evidence reviewed

- `specs/008-audit-labels-security-monitoring/spec.md` (Edge Cases, P-13), `plan.md`, `analysis.md`
  (§"Constitution alignment")
- `tasks.md`: 124 tasks in 8 phases. There is no `## Phase N: Convergence` section, but there were
  four convergence feedback rounds and one pr feedback round (`review/`) (**Observed**)
- `implementation-notes.md`: all of it, including the P10 table (lines 158–183)
- `reviews/pr-review.md` (pass 2), `review/convergence-feedback-1.md` to `-4.md`,
  `review/pr-feedback-1.md`
- `specs/012-background-service-and-scheduled/plan.md` lines 263–264, for the precedent
- The F-005 amendment notes this file replaces (in git history), so the reasoning stays consistent

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-008? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | P10 gap again (fifth feature), but see "P10" below: not amended | Implementation notes lines 158–183 |
| A decision every later feature must follow | **Yes: fail closed when sensitivity is unknown** | See "Amendment" |
| A principle that proved wrong or unworkable | No | `analysis.md` finds no conflict; no principle was waived |

## Amendment: P7 fails closed (MINOR)

**Source facts (Observed by reading):**
- The first build of T059 forwarded audit events as scope `hub` and sensitivity `general` by
  default (`implementation-notes.md` line 68: "with the defaults a restricted document's read is
  forwarded as `general`"). The implementer raised it as an OPEN QUESTION.
- G4 `analysis.md` checked P7 alignment and did not flag this. Neither did any of the four
  convergence rounds. Only the PR review found it. The product owner, acting as security lead
  under WVR-001, then decided in `pr-feedback-1.md` item 2: "When the record cannot be read or
  found, label the event with the most restrictive sensitivity … Never fall back to general."
- F-008 also decided separately that a missing required setting "fails closed" (spec Edge Cases
  and P-13, owner security lead). F-012 independently chose "fails closed" for its hub-user list
  and audit log (`plan.md` lines 263–264).
- No approved source states this rule. A grep of `governance/baseline`, `governance/standards`,
  `governance/harness` and `governance/agentic` for "most restrictive", "fail closed" and similar
  terms finds only NFR-SEC-N02, which covers network deny-by-default (**Observed**).

**Why it belongs in the constitution:** this is the second reason in `prompts/replan.md`, a data
rule every later feature must follow. Every later feature that reads a record onto a new
surface hits the same question: AI, search, reports, exports, notifications or the SIEM. That
covers F-006, F-024, F-028, F-034 and the AI features. Today each feature answers it again, and
when one gets it wrong, it is caught late. P7 already says rules are not weakened, but it does not
say what to do when the level is unknown. So a `general` default could pass the G4 P7 check.

**What changed:** one sentence group added to P7, its source line extended, and one row added to
the amendment log. MINOR, because it is a materially new rule (Part C rule 2). Nothing is
loosened, and no other principle or article is touched.

**Deliberately left out (ASSUMPTION / for approvers):**
- The rule names the most restrictive *sensitivity* level, as the decision did. It says nothing
  about *scope*. F-008 labels an unknown record with scope `hub`, and the approved sources do not
  say whether `hub` is the most restrictive scope. **Needs human decision:** whether P7 should
  also say "most restrictive scope".
- "A missing access setting grants no access" rests on F-008 P-13, which the spec labels
  **Proposal** (owner security lead, due G3), and on F-012's plan. If G1 approvers do not
  accept P-13 as settled, delete that sentence; the sensitivity rule stands alone.

**Affected open features (P7):** none in progress (every folder under `specs/` is merged). Each later
feature applies the rule at its G3 Constitution Check. F-008 already complies: the classifier is
required and fails closed (`pr-review.md` "Checked and found sound").

## P10 (why it is not amended again)

- F-008 is the fifth feature in a row with code written before its tests (F-011, F-043, F-004,
  F-005, F-008). `implementation-notes.md` lines 158–183 list 20 rows: some with import-level red
  only, some retroactive, some with none.
- The 1.1.1 wording again worked as written. The PR review raised P10 as its one **blocking**
  finding (pass 1). A person decided the disposition of each task. The eight behaviour-critical
  tasks got Observed break-and-restore evidence, and that evidence also found a real coverage gap
  (T071 `to` boundary).
- The F-005 threshold is not met. It was "amend only if the gap recurs after the controls are
  installed". A grep of `governance/prompts`, `scripts`, `evals`, `gates` and
  `.specify/templates` for "fail-first", "first failing run", "red run" and "assertion-level"
  still finds nothing (**Observed**). Rewording P10 would not fix a work-order problem.
- **Needs human decision (repeated):** install the controls: (a) an E06 reject rule, (b) a
  commit-order check, (c) tasks-template wording.
- **Needs human decision (repeated from F-005):** the PO's "accepted as they stand" for T005 to
  T007, T041 to T048, T062, T064 to T066 and T093 is in practice a Part C rule 5 waiver. No waiver
  record with an owner, compensating control and expiry exists. Either write one, or confirm that
  pr feedback is the record.

## Candidates looked at and not amended

1. **Role identifiers.** F-008 invented the placeholders `ust_support_admin` and `hub_admin`, and
   two feedback rounds renamed them to F-006's approved `support_admin` and `hub_administrator`.
   Article 3 already says to use glossary code names and that a placeholder is not approved. The
   gap is that `glossary.yaml` has no role code names (**Observed**: grep finds none).
   **PROPOSAL:** the term owner adds F-006's nine role identifiers to the glossary (human-owned).
2. **Cross-feature contract change (CR-F008-03).** F-008 added four tables to closed F-005's
   contract, and the contract went from 1.0.0 to 1.1.0 for an additive change. The change-request
   route in AGENTS.md handled this, and P5 covers it. Semver for contracts is a standards matter.
   **PROPOSAL:** the architect adds "additive contract change = minor version" to the API
   standard.
3. **Shared mechanisms:** alternate keys with look-then-write treated as duplicate, the
   payload-free job log, the `BackendRouter` refusal reply and `connectors/*/failure.ts`. These
   are mechanisms under P5, P11 and P18. **PROPOSAL:** record them in an ADR or the connector
   standard.
4. **Circular dependency `mocks/shared/run-manager.ts` ↔ `status.ts`.** PR feedback 1 sent it to
   this replanning. It is a code defect in F-002, not a principle; P4 already covers it.
   **PROPOSAL:** the product owner adds a small fix task to the backlog (`features.yml`).
5. **Tools missing (sixth time).** Spectral and gitleaks are not installed, so the contract lint
   and the scan were `not run` again. As before, this is tooling, not a principle. **PROPOSAL**
   (repeated): install them through an approved route.
6. **Test runner outside the worktree.** The verification run loaded a parent vitest config.
   This is the driver's configuration, not a principle.
7. **One task per commit.** The work landed as `wip` and `feat` commits again. This is an
   AGENTS.md rule enforced at merge.

## Outcome

- `constitution.draft.md` is 1.2.0 (`37cd950b5362…`). `.specify/memory/constitution.md` is still
  1.1.1 (`189269216006…`) and was not edited.
- No MUST was loosened. The mission and tech stack are unchanged. No file under `specs/` was
  touched.
- Because the text changed, the gate cannot auto-approve. A person reviews it at G1, consulting
  the security lead (Part C rule 1).

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `.specify/memory/constitution.md` | 1.1.1 (approved) | `189269216006` |
| `governance/packs/constitution/constitution.draft.md` | 1.2.0 (proposed) | `37cd950b5362` |
| `specs/008-audit-labels-security-monitoring/change-requests.md` (CR-F008-03, RS-14) | As merged | see git `23b6202` |
| `docs/review/R-F-008-replan-feedback-3.md` | Feedback 3 | in this branch |
| `specs/008-audit-labels-security-monitoring/implementation-notes.md` | As merged | see git `23b6202` |
| `specs/008-audit-labels-security-monitoring/review/pr-feedback-1.md` | As merged | see git `23b6202` |
| `specs/008-audit-labels-security-monitoring/reviews/pr-review.md` | Pass 2 | see git `23b6202` |
| `specs/008-audit-labels-security-monitoring/analysis.md` | G4, as merged | see git `23b6202` |
| `specs/008-audit-labels-security-monitoring/spec.md` | As merged | see git `23b6202` |
| `specs/012-background-service-and-scheduled/plan.md` | As merged | see git `23b6202` |

## Replan feedback 1 (roadmap only)

The reviewer accepted 1.2.0 as drafted. At that round the constitution draft was unchanged
(SHA-256 `c31de51f90e1…`, **Observed**; replaced by the P6 change below). The roadmap gained the F-008 follow-ups, the proposed
tamper-evident audit chain, the `features.yml` dependency and brief changes, and the F-006
`IncompleteMove` addition. None of these touches a principle, so none is a constitution amendment.

## Replan feedback 2 and 3: P6 and system-owned records (same amendment, still MINOR)

Feedback 2 and feedback 3 have the same text. The previous round did not apply feedback 2, so
this round applies it once.

**Source facts (Observed by reading, except where marked):**
- F-008 writes its four `security` tables (elevation requests and steps, the security-event
  outbox, the read cursor) with the hub service identity. Mock rule RS-14 copies the security
  role. It answers 403 to any change the privilege does not allow and to every delete
  (`specs/008-…/change-requests.md` CR-F008-03; `threat-model-results.md` T-STO-01).
- F-006 plan feedback 1 item 2 (AM-13) writes access-log entries and runs count-only queries with
  the same identity while a user is present. F-006 is not in this checkout, so this fact comes
  from the reviewer's text in feedback 3 (**Inferred**; not read here).

**Why it belongs in the constitution:** P6 says that where a user is present, reads and writes act
as that signed-in user. F-008 (merged) and F-006 (at plan) both write records that a user must not
be able to change or suppress, so the user's token cannot be what writes them. Without this rule,
each Constitution Check would either report a P6 breach or decide the exception again.

**What changed:** the reviewer's sentences were added to P6 word for word, after the
service-identity sentence. P6's source line now names CR-F008-03, RS-14 and AM-13, and adds each
plan's Constitution Check as a check. One amendment-log row was added (1.2.0; F-006 re-checks at
G3; F-008 is merged and now conforms). The sync report and the sources table were updated.

**Reviewer note (classification):** the new text narrows who writes three kinds of system
record. It could also be read as an exception to "act as that signed-in user". The reviewer
decided it is MINOR, and the draft follows that decision. Three things support it:
- business records are still read and written as the user;
- the identity can only create, never change or delete;
- each use must be listed and refused to user tokens.

If the approvers read it as weakening a rule, Part C rule 2 makes it MAJOR (2.0.0). Only the
version number and the log row would change.

**ASSUMPTION:** the log row gives F-008's earliest gate to re-check as "none", because F-008 is
merged and already conforms.
