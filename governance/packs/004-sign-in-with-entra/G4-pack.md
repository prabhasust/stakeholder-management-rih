# Ready for review — F-004 Gate G4 Pack (Sign-in with Entra ID): task list

The agent prepared this pack for a person to review. It is not an approval. It replaces the first G4 pack after tasks feedback #1 (`specs/004-sign-in-with-entra/review/tasks-feedback-1.md`). `/speckit.analyze` was re-run: **0 critical issues**.

## 1. What you are approving

| Artifact | SHA-256 |
|---|---|
| `specs/004-sign-in-with-entra/tasks.md` | `e373382b5b9fe7bc2d85c11ce8bd549579ffe78c62c45b1fefd5f2ae6bec5be6` |
| `specs/004-sign-in-with-entra/traceability.md` (evidence only) | `74f82aa40abbb5f5f98238e860768fffc43f7e0e39499297e9f5d2277d9009b6` |
| `specs/004-sign-in-with-entra/analysis.md` (evidence only; same text as `analysis-report.md` here) | `ad77ac02654f07930614959f11d7454495cd255626f8d8202cef38a534f15250` |

Plan documents changed by this feedback, which you re-approve with G4 (G3 shows as stale for them, as AGENTS.md expects):

| Artifact | SHA-256 |
|---|---|
| `specs/004-sign-in-with-entra/plan.md` | `89c29797fd7704071d3db2fd615a60ddcfbb3b0affa82ef012064949ac500831` |
| `specs/004-sign-in-with-entra/quickstart.md` | `028e1777030c23961604bf369d54c656dc857a34b1b97c7f5093fa6183eecb67` |

## 2. Summary in five lines

1. There are 141 tasks in nine phases; every requirement (53 of 53) has at least one task, and each behaviour task comes after a failing-test task (Observed: `check_traceability.py --feature 004 --stage tasks` passed).
2. Both critical findings are closed: T010 now limits the 401, 403 and 429 check to `/api/*` and expects `security: []` on `/health/*`; T009 is the first task of Phase 1, before T007.
3. T055 accepts `--identity-seed` only when a test harness sets it, and T054 holds a test that fails for any other caller. Both start options are in the plan's command list and the quickstart, and listed as G3 changes.
4. The seed names now come from F-048's name lists by script (T140 test, T141 code). T104 and every task after it wait until F-048 is merged and this branch has taken the base branch.
5. Decisions DG-03, DG-05, DG-06, DG-07, DG-10, DG-12, DG-13, DG-14 and DG-25 are recorded in the plan as decided on 2026-12-01 with owner. DG-08 (UST profile placed by a person before the pilot) stays open and is not a build blocker.

## 3. Feedback points and where each is applied

| Feedback point | Applied in |
|---|---|
| Decisions DG-03, 05, 06, 10, 12, 13, 14, 25 | plan.md "Decisions for G3" |
| H1 done on the base branch | tasks.md H1, T009; plan.md P6 and DG-02 |
| H2 fixture profile until a person places the UST profile | tasks.md H2, T055, T056; plan.md DG-08 |
| H4 names from F-048 by script | tasks.md H4, T104, T140, T141; plan.md DG-07 |
| H5 stop at the review record | tasks.md H5, T125 (unchanged) |
| Three more packages, pinned exactly | tasks.md T001; plan.md "New packages and licences" |
| 1. T010 | tasks.md T010 |
| 2. T009 first, Dependencies updated | tasks.md Phase 1, "Dependencies", "Implementation strategy" |
| 3. T055 option, test, plan and quickstart, G3 change | tasks.md T054, T055; plan.md "Commands", "Changes to the G3-approved plan"; quickstart.md step 5 |
| 4. H table numbers | tasks.md H3, H4, H5 |
| 5. T008 pack version; T113 count | tasks.md T008, T113 |
| 6. `live` case; no-MFA-claim assertion; HTTPS on Vite with a TLS 1.2 test | tasks.md T036, T038, T044, T070 |
| 7. T137 two items | tasks.md T137 |
| Worth fixing in `reviews/tasks-review.md` | G5: T007 placeholder; G7: T138 message list; G8: threats cited in T066 and T107; the rest as above |
| Regenerate analysis and this pack | `analysis.md`, `analysis-report.md`, this pack |

## 4. Trace coverage

`check_traceability.py --feature 004 --stage tasks`: **PASSED** (Observed, this session): requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none.

## 5. Review results

`/speckit.analyze` re-run: 0 CRITICAL; the 19 first-run findings are closed except two LOW notes that need no change (A1 term drift, D1 repeated counts). No independent review has run on the revised `tasks.md`.

## 6. Assumptions and open questions

| Item | Owner | Needed by |
|---|---|---|
| Re-approve `plan.md` and `quickstart.md` (changed by this feedback) with G4 | Product owner | G4 |
| F-048 merged and this branch up to date with the base branch | Product owner, tech lead | Before T104 |
| H2: place the UST profile in `environments/` | Tech lead | Before the pilot; not a build blocker |
| H5: record the seed review after generation | Named reviewer | T125 |
| H6: SYS-001 residency in the catalogue (the known limit stands) | Architect | Not a blocker |
| ASSUMPTION (plan): the three added packages are MIT; checked against the lock file at G5 | Tech lead | G5 |
| ASSUMPTION: the F-048 name lists keep one shape T141 can read; if they do not, T104 or T141 stops with a stop note | Implementer | T141 |
| `contracts/invented-names.schema.json` allows `suppliedByRole` of `product-owner` or `synthetic-data-maintainer`; T141 writes `synthetic-data-maintainer`, so no contract change | — | — |

## 7. Changes since the last version of this pack

`tasks.md` (139 → 141 tasks), `plan.md`, `quickstart.md`, `traceability.md`, `analysis.md` and `analysis-report.md` were edited in place. `spec.md` was not changed. G4 is not approved: `governance/approvals/004-sign-in-with-entra/` holds G2 and G3 only. Impact on other artifacts is in `review/impact.md`.

## 8. Agent self-check

I followed A1, A4 and A6, and applied `prompts/apply-feedback.md` and the tasks list of `prompts/author-self-check.md`. Per `apply-feedback.md` I did not run the gate check first. Nothing was committed. No human-owned file was edited. Build, test, lint, type check and scan were not run: no code is written at this stage. No injection suspect found.

## 9. Recommendation

This is the agent's recommendation, not a decision. Re-approve the plan changes and approve G4.

Alignment check, as you asked for at each gate:
- **Built so far:** specification, plan and tasks only.
- **Next:** the build, in phase order: T009 first.
- **Drift from intent:** none. The seed names now come from one source (F-048), which keeps "no person writes a separate list".
- **Possible differentiator:** the `--identity-seed` refusal (T054, T055) gives a demonstrable "no unreviewed seed can be loaded by any caller outside the tests" control.

STATUS: done
STAGE: tasks (feedback applied)  FEATURE: 004-sign-in-with-entra
CHANGED: specs/004-sign-in-with-entra/tasks.md, plan.md, quickstart.md, traceability.md, analysis.md, review/impact.md; governance/packs/004-sign-in-with-entra/G4-pack.md, analysis-report.md
TRACE: 53 of 53 requirements; T140, T141 added
CHECKS: build n/a test n/a lint n/a typecheck n/a scan n/a residency not run graph-scopes not run (traceability ✔, observed)
MODE: n/a
DELEGATIONS: none
ASSUMPTIONS: see section 6
OPEN QUESTIONS: none beyond section 6
INJECTION-SUSPECT: none
NEXT HUMAN ACTION: Review this pack, re-approve plan.md and quickstart.md, and approve or reject G4

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/tasks.md` | G4 candidate | `e373382b5b9f` |
| `specs/004-sign-in-with-entra/plan.md` | G3 plus feedback changes | `89c29797fd77` |
| `specs/004-sign-in-with-entra/quickstart.md` | G3 plus feedback changes | `028e1777030c` |
| `specs/004-sign-in-with-entra/traceability.md` | Regenerated | `74f82aa40abb` |
| `specs/004-sign-in-with-entra/analysis.md` | Re-run | `ad77ac026545` |
| `specs/004-sign-in-with-entra/review/tasks-feedback-1.md` | Feedback #1 | not calculated |
