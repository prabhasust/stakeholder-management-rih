# Constitution Amendment Notes: F-007 Replanning

**Ready for review.** **Decision: no amendment.** The constitution stays at **1.2.0**.
`.specify/memory/constitution.md` and `constitution.draft.md` are byte-identical (SHA-256
`37cd950b5362…` for both, **Observed**). Neither file was edited. Because the text is unchanged,
the gate can auto-approve (`prompts/replan.md` rule 1).

## Evidence reviewed

- `specs/007-document-store-connector/tasks.md`: ten build phases and a **`## Phase 11:
  Convergence`** section, T096 to T100. T096 to T099 are ticked; T100 is open (**Observed**).
- `review/convergence-feedback-1.md` and `-2.md` (only the heading differs; the body is the same), and
  `review/pr-feedback-1.md`.
- `reviews/pr-review.md` (pass 2: 0 blocking).
- `implementation-notes.md`: §4 (first failing runs), §4g, §8 (open questions) and §9 (PR feedback 1).
- `analysis.md` "Constitution alignment issues" (line 58): no principle conflict.
- `review/replanning-items.md`: backlog items for the product owner, not constitution matters.

## Why convergence was needed (the `Phase 11` question)

| Task or item | Cause | Kind of gap | Principle gap? |
|---|---|---|---|
| T096 | A kept-value drop was built beyond the feedback's text, with no test | A P10 gap. It was found and closed at the code gate | No new rule. P10 1.1.1 already names this as a reported gap (see "P10" below) |
| T097 | When the list-item fields update failed, the label call was skipped, so the file stayed stored with no label | A feature defect under FR-035 and FR-010 | No. P7 (fail-closed) and P11 already cover it. The caller was never told "stored" |
| T098 | `npm run probe` never ran the four document doors | A feature wiring gap under FR-019 | No. P7 and P18 already require it; the review caught it |
| T099 | The audit test sent label calls to a test double, not the SYS-010 mock | Test depth (FR-034). Fixed additively, with no change to F-008's contract | No |
| T100 | T-SET-03 failed once in four full runs under load | Not reproduced in 16 full runs. **Inferred** cause: machine load | No. Test-environment housekeeping, left for a person to close |
| PR feedback 1, item 1 | (a) The mock dropped a slow write that real SharePoint would have applied. (b) The move then treated a 404 after its own DELETE as `bad_data`, so the file was left with no reachable place | Mock fidelity plus feature logic (FR-006) | See candidate 1 |
| PR feedback 1, item 1e | The gateway lost the `IncompleteMove` journal when the security event or the alert failed | Feature error handling | No. P11 ("tell users what failed") already covers it |
| Convergence feedback items 1 and 2 | Drive id patterns across F-008 and F-048 (CR-F007-02). List-item fields added to the contract (additive) | Cross-feature contract changes | No. The change-request route worked (candidate 2) |

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-007? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | P10 gaps again (seventh feature). Not amended; see below | notes §4 (T035, T065/T066, T069/T071, T082 passed first run); T096; review "Worth fixing" (20-field limit) |
| A decision every later feature must follow | No new one at constitution level. The candidates below are already covered or belong in a standard | See "Candidates" |
| A principle that proved wrong or unworkable | No | `analysis.md` line 58; no waiver was asked for |

## P10 (why it is not amended again)

- F-007 handled P10 the way 1.1.1 asks. Tests that passed on their first run are reported as such,
  each with a mutation run showing it can fail (notes §4, T065/T066 and T069). T096 was added at
  convergence to give an untested behaviour its failing-first run. That is the principle working
  at the gate, not failing.
- One P10 gap is still open: the 20-field limit in `extra-fields.ts` has no test (pr-review
  "Worth fixing"). It is reported, not claimed as a pass.
- The F-005 threshold for another amendment is still not met ("amend only if the gap recurs after
  the controls are installed"). A grep of `governance/prompts`, `governance/scripts`,
  `governance/evals`, `governance/gates` and `.specify/templates` for "fail-first", "first failing
  run", "red run" and "assertion-level" still finds nothing (**Observed**). Changing the wording
  again would not change the order the work is done in.
- **Needs human decision (repeated from F-005, F-008 and F-010):** install the controls: (a) an
  E06 reject rule, (b) a commit-order check, and (c) wording in the tasks template.
- **New observation (Inferred):** T096 and the 20-field limit share a cause. Both are behaviour
  added *beyond* the task or feedback text while a fix was being built, so no test task existed
  for it. **PROPOSAL:** E06 asks one extra question: "does any behaviour in the diff go beyond the
  task text, and where is its failing run?" This is a review-prompt change (human-owned), not a
  principle.

## Candidates looked at and not amended

1. **A timed-out write may have been applied** (PR feedback 1, item 1). A write that times out
   is never repeated blindly; the connector's own record of what it sent decides. A mock's slow
   fault must still apply the write, as the real service does.
   - This is not new. F-005 made the same rule for record writes (F-005 notes line 39, R-06). It
     is already in standards IA-08, BE-13 and API-08 (idempotent writes), and in P18 (a mock is
     early warning, so it must behave like the real service).
   - F-007's gap was one feature's move logic and one mock's fidelity. The existing rules caught
     it at review. It is not the same gap recurring across features.
   - **PROPOSAL:** the architect adds to the connector and mock standards: "a timed-out write is
     treated as possibly applied; a mock's slow or timeout fault applies the write and then
     delays the reply."
2. **Cross-feature contract change** (CR-F007-01: F-005's record-store contract 1.2.0;
   CR-F007-02: F-008 and F-048 schemas, widened additively). This is the third feature in a row
   to make such a change (after F-008 and F-010). Each time the change-request route worked, and
   the owners re-approved at the code gate. **PROPOSAL (repeated):** the architect adds
   "an additive contract change is a minor version, re-approved at the changing feature's code
   gate" to the API standard.
3. **A side report must not swallow the main result** (item 1e: the event or alert failure lost
   the journal). This is one feature's error handling, covered by P11. **PROPOSAL:** the backend
   standard may state it as a coding rule.
4. **OQ-F007-LOWER** (a move to a lower sensitivity needs a label justification). This is an open
   product decision for the product owner with the F-006 and F-008 owners. The built behaviour
   fails closed, as P7 1.2.0 requires. It is not a principle gap.
5. **Plan documents lagging the code** (`mock-specification.md`, `test-strategy.md`,
   `connector-specification.md`; `review/impact.md`). P17 and the AGENTS.md stale-approval rule
   already cover this: a person updates them at the next plan change.
6. **Backlog dependencies** (`review/replanning-items.md`: F-008 → F-007; F-007 → F-018, F-024;
   F-006 owns the move cascade). These are roadmap and `features.yml` items, not constitution
   matters.
7. **Spectral lint moved to G7, and the security scan not run.** These were decided by the product
   owner as gate housekeeping under Article 8 and Part C rule 5.
8. **Observation, not a constitution matter:** notes §8 say `npm run generate` prints a
   client-like name from an earlier feature's generator. **PROPOSAL:** a person checks it
   against the AGENTS.md "no real data" rule.

## Outcome

- The constitution is unchanged at 1.2.0 (`37cd950b5362…`), and so is the draft.
- `governance/packs/constitution/G1-pack.md` is unchanged, because no new G1 decision is needed.
- No MUST was loosened, and the mission and tech stack are unchanged. No file under `specs/` was
  touched, and no template was edited.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `.specify/memory/constitution.md` | 1.2.0 (approved) | `37cd950b5362` |
| `governance/packs/constitution/constitution.draft.md` | 1.2.0 (unchanged) | `37cd950b5362` |
| `specs/007-document-store-connector/tasks.md` | As merged (`915bc11`) | `610b6a5f47ed` |
| `specs/007-document-store-connector/implementation-notes.md` | As merged | `344878c5b2f3` |
| `specs/007-document-store-connector/analysis.md` | G4, as merged | `a2f441568509` |
| `specs/007-document-store-connector/reviews/pr-review.md` | Pass 2 | `bc94c374e17c` |
| `specs/007-document-store-connector/review/pr-feedback-1.md` | As merged | `5279b2c3eb65` |
| `specs/007-document-store-connector/review/convergence-feedback-1.md` (and `-2.md`, same body) | As merged | `c9dab3ba2cc5` |
| `specs/007-document-store-connector/review/replanning-items.md` | As merged | `805b74e93d7c` |
| `specs/005-record-store-connector-and/implementation-notes.md` (line 39) | As merged | `bcad30a9e257` |
| `governance/standards/integration-architecture-standard.md` (IA-08) | 2.7.0 | `7b5197993ef7` |
