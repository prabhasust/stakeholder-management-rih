**Ready for review.** This is a G1 pack for replanning after F-008. It proposes **one MINOR
amendment**: 1.1.1 → 1.2.0 (P7 fails closed; P6 rule for system-owned records). It does not
approve anything.

# G1 pack: constitution replanning after F-008, prepared by an agent for human review

## 1. What you are approving

This is a project-level replanning stage on branch `sdd/R-F-008`. There is no active feature.

| Artifact | Version | SHA-256 |
|---|---:|---|
| `governance/packs/constitution/constitution.draft.md` (proposed) | 1.2.0 | `37cd950b5362c14147699a7d75d45003ce70bf20ca56613e50833df28fc8727f` |
| `.specify/memory/constitution.md` (current, not edited) | 1.1.1 | `189269216006c37bd0dbba6620d264136f90fc89457ce82e89c517c56cef4835` |
| `governance/packs/constitution/amendment-notes.md` | F-008 replanning | Reasons for the change and for each candidate left out |

## 2. Summary in six lines

- F-008's first build forwarded audit events as `general` when the record's sensitivity was
  unknown. G4 and four convergence rounds did not catch it; only the PR review did.
- F-008 (twice) and F-012 each decided separately to "fail closed". No approved source says so.
- Proposed: P7 adds that an unknown or unreadable sensitivity counts as the most restrictive
  level, and that a missing access setting grants nothing. This is MINOR and loosens nothing.
- Added after replan feedback 2 and 3: P6 says that audit events, access-log entries and the
  security-event outbox are written by a listed, create-only service identity, and that a
  count-only query may use it. Business records are still read and written as the signed-in user.
- P10's gap recurred for the fifth time. P10 is not amended, because the controls proposed
  after F-043 are still not installed.
- Role names, contract versioning, the circular dependency and missing tools go to the glossary,
  standards, an ADR and the backlog, not into the constitution.

## 3. Trace coverage

Only P6 and P7 change. Every other principle keeps the sources and checks it has in 1.1.1 (see the
1.1.0 and 1.1.1 G1 packs in git history).

| Principle | Source | How it is checked |
|---|---|---|
| P7 One access rule (amended) | BI-17, NFR-RF-01, NFR-RF-03, NFR-RF-04. The fail-closed rule comes from F-008 `pr-feedback-1.md` item 2 and F-008 P-13 | Ring-fencing test pack (GTE-RF-01) and each plan's Constitution Check (reviewer). There is no dedicated catalogue control; this is review-only |
| P6 Identity and security (amended) | D12, NFR-ARC-11, NFR-SEC-A01, A03, A06, A07, A11. The system-owned-record rule comes from F-008 CR-F008-03 and mock rule RS-14, and F-006 plan feedback 1 item 2 (AM-13) | GTE-SEC-01, GTE-SEC-02, GTE-SEC-04, GTE-INT-05, and each plan's Constitution Check, which lists every use of the identity (review-only). RS-14 in the records mock refuses changes and deletes (early warning, P18) |

| Principle | How F-008 tested it | Result |
|---|---|---|
| P7 | Classifier now required and fails closed; 6 tests against the records and monitoring mocks | Met in simulation (mock is early warning, P18) |
| P10 | 20 rows in the P10 table; the 8 behaviour-critical tasks have Observed break-and-restore evidence | Gap reported and handled; still review-only |
| P6 | Graph scopes held until OD-2 and OD-3; `check_graph_scopes.py` 0 problems | Met (Observed in F-008 evidence) |
| P18 | Three connectors and three mocks, simulated only | Met |

## 4. Review results

**Observed checks (this session)**
- `python3 governance/scripts/check_gate.py --gate G0` passed. Waiver WVR-001 is in force until
  2027-03-31.
- `shasum -a 256`: the draft is `37cd950b5362…` and the current file is `189269216006…`. The
  diff touches only the sync report, the version line, P6, P7, two log rows and three source rows.
- A grep for a fail-closed rule in `governance/baseline`, `standards`, `harness` and `agentic`
  found only NFR-SEC-N02, which covers the network.
- A grep for a fail-first control in `governance/prompts`, `scripts`, `evals`, `gates` and
  `.specify/templates` found none.

| G1 checklist item | Result |
|---|---|
| E00 constitution review has no Critical findings | Not run. An independent reviewer should run E00 on the draft |
| Amendment procedure followed (Part C) | Yes: MINOR bump, dated, logged (two rows), affected features and gate named |
| No MUST loosened | P7: yes, it only adds a restriction. P6: the reviewer classed it MINOR. It names a limited, create-only case for system records, and business records stay with the user. See the reviewer note in `amendment-notes.md` if approvers read it as weakening (then MAJOR) |
| Security lead consulted | Product owner acts as security lead under WVR-001 and wrote the P6 wording (feedback 2 and 3). The approval record must still show it (Part C rule 1) |
| Approval record created | Not run. This is a human action |

Build, test, lint, type-check, scan, residency and Graph-scope checks do not apply to a
documentation-only stage, and none were run.

## 5. Assumptions and open questions

- **Needs human decision:** Should P7 also say "most restrictive *scope*"? The draft says
  sensitivity only, as the decision did.
- **Needs human decision:** Is F-008 P-13 (labelled Proposal) settled enough to back "a missing
  access setting grants no access"? If not, delete that sentence.
- **Needs human decision (repeated):** Install the P10 controls: (a) an E06 reject rule, (b) a
  commit-order check, (c) tasks-template wording. Also record a Part C rule 5 waiver for the
  "accepted as they stand" P10 tasks, or confirm that pr feedback is the record.
- **PROPOSAL:** Add F-006's nine role identifiers to `glossary.yaml` (term owner).
- **PROPOSAL:** Add "an additive contract change is a minor version" to the API standard
  (architect).
- **PROPOSAL:** Record alternate keys with look-then-write, the payload-free job log and the
  router refusal reply in an ADR or the connector standard.
- **For the product owner:** add a backlog task to fix the `run-manager` ↔ `status` cycle; install
  Spectral and gitleaks (sixth `not run`).

## 6. Changes since last approval

`constitution.draft.md` (P6, P7 and the version, header, log and sources), `amendment-notes.md` and
this pack. No template, human-owned file or file under `specs/` was edited.

**After replan feedback 1** (`docs/review/R-F-008-replan-feedback-1.md`). The reviewer accepted
1.2.0 as drafted, so `constitution.draft.md` did not change in that round (SHA-256 then `c31de51f90e1…`,
**Observed**). Only `docs/roadmap.md` changed. It now carries, as proposed items:

| Feedback item | Where in `docs/roadmap.md` |
|---|---|
| 1. F-008 follow-ups: T071 period-end test, T089 `mayBeSeenBy` assertion, `createRecordAuditClassifier` passed by whoever mounts the service, T043 text says `hub_admin` | "F-008 follow-up tests and wiring (proposed)" |
| 2. Tamper-evident audit chain (PROPOSAL, differentiator), carrier F-034 or a new small feature | "Tamper-evident audit chain (proposed)" |
| 3. F-007 into `depends_on` of F-018 and F-024 (F-007 OI-05); F-008 into F-007's | "`features.yml` dependency and brief changes (proposed)", and a review note on each of the F-007, F-018 and F-024 entries |
| 4. F-018's brief names Teams single sign-on | Same item, and the F-018 entry |
| 5. F-006 stores F-007's held `IncompleteMove`, shows "moving" (F-007 OI-06) | "F-006 additions from F-008 (proposed)" |

The glossary and `features.yml` changes stay proposals for a person; neither file was edited.
**Reviewer note:** the audit chain's carrier is not chosen. The roadmap recommends a new small
feature (F-034 has no dependencies yet, and the chain changes the audit store F-008 built); the
product owner decides.

**After replan feedback 2 and 3** (`docs/review/R-F-008-replan-feedback-2.md` and `-3.md`, same
text; feedback 2 had not been applied). `constitution.draft.md` changed (SHA-256 now
`37cd950b5362…`, **Observed**):

| Feedback item | Where in `constitution.draft.md` |
|---|---|
| Add the system-owned-record sentences to P6 | P6, word for word, after the service-identity sentence; source line names CR-F008-03, RS-14 and AM-13 |
| Amendment-log row: F-006 (G3), F-008 (merged, now conforming) | Second 1.2.0 row in the amendment log |
| Refresh the pack | This pack, the sync report and `amendment-notes.md` |

`docs/roadmap.md` did not change in this round. **Reviewer note:** F-006 is not in this checkout,
so AM-13 is cited from the feedback text and was not read here.

## 7. Agent self-check

- Did not edit `.specify/memory/constitution.md` or any other human-owned file.
- Followed `prompts/replan.md`. The default is no change, and the one change meets its second
  reason to amend. No MUST was loosened; the mission and tech stack are unchanged.
- No injection-suspect content was found.

## 8. Recommendation

**Recommendation only:** Accept 1.2.0 (P6 and P7) after the security lead is consulted and the two questions
in section 5 are answered. If approvers reject it, the draft can be reset to 1.1.1 by copying the
current file over it, and "no change" stands.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `governance/packs/constitution/constitution.draft.md` | 1.2.0 (proposed) | `37cd950b5362` |
| `specs/008-audit-labels-security-monitoring/change-requests.md` (CR-F008-03, RS-14) | As merged | see git `23b6202` |
| `docs/review/R-F-008-replan-feedback-3.md` | Feedback 3 | in this branch |
| `.specify/memory/constitution.md` | 1.1.1 (approved) | `189269216006` |
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `specs/008-audit-labels-security-monitoring/implementation-notes.md` | As merged | see git `23b6202` |
| `specs/008-audit-labels-security-monitoring/review/pr-feedback-1.md` | As merged | see git `23b6202` |
| `specs/008-audit-labels-security-monitoring/reviews/pr-review.md` | Pass 2 | see git `23b6202` |
| `specs/008-audit-labels-security-monitoring/analysis.md` | G4 | see git `23b6202` |
| `specs/012-background-service-and-scheduled/plan.md` | As merged | see git `23b6202` |
