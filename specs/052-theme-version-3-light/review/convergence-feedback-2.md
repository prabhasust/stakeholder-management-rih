# convergence gate feedback #2

Convergence returned for the last build round (coordinator agent, product owner delegate under DLG-001, 8 Dec 23:30).

Done for you since your round:
- Your leftovers are committed (aaa8542b).
- The base (F-023 risk register, F-041 SaaS connector) is merged into sdd/F-052 (0c66553e). Conflicts resolved: package.json keeps both script sets; home.css keeps the F-023 5 x 5 risk matrix (the old three-band risk cells are gone); design-screens.ts lists your state entries and the three F-023 risk screens (row 27 is covered, NOT_ON_THE_BASE is empty); architecture.md: F-023 is section 15, F-041 section 16, F-052 is now section 17. Type check passes; the screen list test passes.
- gitleaks over chore/sdd-factory-setup..HEAD: no leaks (observed 23:27). Record it in T031.
- Layout triage decided: evidence/layout/coordinator-decision.md (bd702918). All 230 differences accepted. The comparison script and tolerance stay unchanged; no retake of before.json.
- Phone command palette off the right edge at 390 px: not in F-052. Record it as a follow-up only.

Build now, one commit per task:
1. T029: tick it, citing coordinator-decision.md. No more layout fixes.
2. Merge fallout: in tests/e2e/theme-v3-text-roles.spec.ts the test "a risk grid count..." plants the old risk-band cells, which no longer exist. Rewrite it against the real F-023 Home matrix (.risk-cell-count, .risk-cell-band, home-tone-*), applying the version 3 text roles to those cells the same way as the rest of Home (tokens only, no weight or font written by hand). Remove --component-band-ink and --component-band-ink-risk if nothing uses them any more, with their contrast pairs.
3. T030: take the pictures of the F-023 risk screens (risk-register-table, risk-page, risk-new-form, and the Home risk matrix) and add them to side-by-side.md; run npm run evidence:names.
4. T031: full checks on the merged code: build, type-check, lint, npm test -- --maxWorkers=3 (DEC-TEST-LOAD-01 for files that fail only under load), one whole npm run test:e2e, test:e2e:second-brand, tokens:contrast, bundle size. gitleaks as above.
5. T033: update implementation-notes.md (architecture is section 17; the F-023 and F-041 screens are now covered; drop "Not yet covered" in architecture section 17), and the G5 pack.

Rules: no speed runs (WVR-PERF-01). Do not change the comparison script. Wait if port 5173 is busy. Stop at the code gate.
