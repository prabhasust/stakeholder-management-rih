# Constitution Amendment Notes: F-006 Replanning

**Ready for review.** **Decision: one MINOR amendment, 1.2.0 → 1.3.0 (P7, kept replies).**
`.specify/memory/constitution.md` was not edited (still `37cd950b5362…`). The proposal is in
`constitution.draft.md` (`f2aec5bc14b1…`, **Observed**). Because the text changes, the gate cannot
auto-approve. A person decides at G1.

## Evidence reviewed

- `specs/006-access-model/tasks.md`: nine build phases and **`## Phase 10: Convergence`**, T117 to
  T124. T121 moved to F-049 (CR-F006-04); the rest are ticked (**Observed**).
- `review/convergence-feedback-1.md` (G10 restart: adopt F-008's security-event format unchanged).
- `review/pr-feedback-1.md` to `-3.md`; `reviews/pr-review.md` (pass 3: 0 blocking).
- `implementation-notes.md`: "P10 gaps for the code gate (T117)", the 22 open reviewer decisions,
  and revise rounds 1 to 3.
- `analysis.md` "Constitution alignment (1.2.0)": P7 partly met, as accepted at G3. No principle
  conflict.
- `services/background/src/api/routes.ts` (F-012, merged), `services/bff/src/api/elevation-routes.ts`
  (F-008, merged).

## Why convergence was needed (the `Phase 10` question)

| Task | Cause | Principle gap? |
|---|---|---|
| T117 | Tests written after their code (T066 repair, T081, parts of T067, T082, T091, T120) | No new rule. P10 1.1.1 already makes them reported gaps; they were reported (see "P10") |
| T118 | Search dropped restricted hits but logged none, because the log step took one table | A feature defect under FR-016/FR-017. P7 and P8 already cover it |
| T119, T121, T122 | A restore source gap, a mock rule-id clash with F-008 (RS-14), and other features' contracts edited with no task | Change-request housekeeping. The CR route worked (CR-F006-01 to -04) |
| T120 | The started backend did not wire the F-006 routes (every route 503 outside tests) | A wiring gap. See candidate 2 |
| T123 | No security scan command exists | Tooling. Carried to G7 (pr feedback 1 item 8) |
| T124 | Open reviewer decisions collected for the G5 pack | Process, not a gap |

## The amendment: P7 kept-reply rule

**What failed.** A write route keeps its first reply for a repeated `Idempotency-Key` (BE-13,
API-08). In F-006 the kept reply was returned before the access decision ran. A caller whose role
mapping had been removed still got the first CSV page or settings reply (review pass 2,
blocking 3; FR-008, FR-015). The fix in revise round 2 decided first, but only when the input
check passed. A repeat with an undeclared property or a missing If-Match skipped the decision and
still got the kept reply (pass 3, blocking 1). It took two PR rounds to close.

**Why it qualifies** under `prompts/replan.md`:
- *Recurring failure the principles did not prevent.* It happened twice in F-006, in two forms.
  The same pattern is in F-012's merged background service: `idempotent()` returns
  `replies.get(key)` before `startJobNow` runs `decideManualStart`
  (`services/background/src/api/routes.ts:54-61`, **Inferred** from reading the code; the F-006
  implementer reported it at revise round 2). P7 "one access rule on every surface" did not name
  this path, and G4 and convergence did not catch it; only the PR review did.
- *A decision every later feature must follow.* BE-13 and API-08 make every write route take an
  idempotency key, so every later feature builds a kept reply. A search of `governance/standards`,
  `harness`, `prompts` and `.specify/templates` for a rule to decide before a replay found none
  (**Observed**). BE-13 says only "a retry never creates a duplicate".

**What changes.** P7 adds: every request, a repeat included, is decided against the current
access settings. A kept or cached reply goes only to a caller that this decision allows. No other
check (input, key match) can lead to a kept reply without that decision. A refused repeat is
refused and logged like a first call. The source is PR feedback 2 item 1 and PR feedback 3 item 1
and its decision ("a refused repeat is logged on every repeat").

**Version.** MINOR (Part C rule 2: a materially new rule). It only adds a restriction; no MUST is
loosened. The mission and tech stack are unchanged.

**Affected features (Part C rule 3).**
| Feature | State | Earliest gate |
|---|---|---|
| F-049 and every later feature with kept replies | Not started | G3 (Constitution Check) |
| F-012 | Merged; **Inferred** non-conforming | G3 of whichever feature carries the fix. **PROPOSAL:** the product owner adds a backlog item "F-012: decide access before a kept reply" to `docs/roadmap.md` |
| F-008 elevation route | Merged; checks the token role before the replay (`elevation-routes.ts:165`). **Inferred** conforming | None; the reviewer confirms |
| F-006 | Merged; conforms after revise round 3 (pr-review pass 3: 0 blocking) | None |

## Tests against `prompts/replan.md`

| Reason to amend | Found in F-006? | Evidence |
|---|---|---|
| A recurring failure the principles did not prevent | **Yes**, kept replies (above). P10 gaps again; not amended (below) | pr-review passes 2 and 3; F-012 `routes.ts:54-61`; notes T117 |
| A decision every later feature must follow | **Yes**, the same kept-reply rule | BE-13, API-08 |
| A principle that proved wrong or unworkable | No | `analysis.md` constitution alignment; no waiver was asked for |

## P10 (why it is not amended again)

T117 listed eight tests with no own first failing run, each reported as a gap, not a pass. That is
P10 1.1.1 working at the gate. The F-005 threshold ("amend only if the gap recurs after the
controls are installed") is still not met. **Needs human decision (repeated from F-005, F-008,
F-010 and F-007):** install (a) an E06 reject rule, (b) a commit-order check, (c) tasks-template
wording. Notes T117 also report that `git checkout` of an older commit was refused in the session,
so after-the-fact fail-first runs could not be made.

## Candidates looked at and not amended

1. **Built but not started.** T120: the started backend served none of the F-006 routes. F-007's
   T098 was the same kind of gap (`npm run probe` never ran the document doors). That is a second
   occurrence. P7 and P18 already require each surface to work in simulated mode. The gap is a
   missing test type, not a missing principle. **PROPOSAL:** the tasks template requires, for each
   new route, one integration test that starts the backend the way `scripts/start-local.ts` does.
   Revisit the constitution if a third feature repeats it.
2. **Cross-feature contract edits with no task** (CR-F006-03; fourth feature after F-008, F-010
   and F-007). The CR route worked again. **PROPOSAL (repeated):** the API standard states that an
   additive contract change is a minor version, re-approved at the changing feature's code gate.
3. **Mock rule-id clash** (CR-F006-02, RS-14 used by F-008 and F-006). **PROPOSAL:** the mock
   standard says rule ids are allocated from one list per mock. This is a standard, not a principle.
4. **Fail-closed decisions in F-006** (missing settings grant nothing; unreadable scope reaches
   nobody; F-049 routes refuse with 403). These are P7 1.2.0 working as written.
5. **Adopting F-008's security-event format unchanged** (convergence feedback 1). This is a
   one-feature decision that the existing contract route already handles. No principle gap.
6. **Security scan `not run` again** (T123). This is gate housekeeping carried to G7. The product
   owner decides under Article 8.
7. **Kept replies held in memory** (an Assumption in the notes; a durable store needs an ADR).
   P20 and P15 already route that through an ADR.

## Outcome

- `constitution.draft.md` is 1.3.0. Only the sync report, version line, P7, one log row and three
  source rows changed (`git diff --stat`: 1 file, **Observed**).
- `.specify/memory/constitution.md` is unchanged. No file under `specs/`, no template and no
  human-owned file was edited. `docs/roadmap.md` was not edited.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/replan.md` | Unversioned | `1d5e867dbc10` |
| `.specify/memory/constitution.md` | 1.2.0 (approved) | `37cd950b5362` |
| `governance/packs/constitution/constitution.draft.md` | 1.3.0 (proposed) | `f2aec5bc14b1` |
| `specs/006-access-model/tasks.md` | As merged (`e38e2d4`) | `54690420476a` |
| `specs/006-access-model/implementation-notes.md` | As merged | `8528a64a8334` |
| `specs/006-access-model/analysis.md` | G4, as merged | `3f7c980f3097` |
| `specs/006-access-model/review/convergence-feedback-1.md` | As merged | `34b8948f687b` |
| `specs/006-access-model/review/pr-feedback-2.md` | As merged | `533f778b0886` |
| `specs/006-access-model/review/pr-feedback-3.md` | As merged | `6d53c28abf3d` |
| `specs/006-access-model/reviews/pr-review.md` | Pass 3 | `9d61b50807e0` |
| `services/background/src/api/routes.ts` | F-012, as merged | `1a71d5206b39` |
| `governance/standards/backend-service-standard.md` (BE-13), `api-contract-standard.md` (API-08) | 2.7.0 | not re-hashed |
