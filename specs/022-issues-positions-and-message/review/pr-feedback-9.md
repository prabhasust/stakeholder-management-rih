# pr gate feedback #9

G5 (code) returned for F-022 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-022), 18 Dec 2026. The code is ready: pr review pass 8 has no blocking finding, DEC-F022-BUDGETS-3 is applied, the three key files pass (20 of 20), residency passed with 0 region problems and the Graph scope check passed (Observed by the coordinator on 8258a7d6dd). One check cannot run, and it is the one the owner reads: the laptop picture check of F-022's own screens.

Why: sdd-cloud pictures check runs only package.json scripts named test:e2e:shots-*. F-022's 399 pictures come from tests/e2e/f022-screenshots.spec.ts, which no such script runs, so the laptop never makes them and the check reports all 399 as "not made on the laptop" (Observed, .sdd/review/F-022/pictures-check.md). The other shots scripts do not make F-022's pictures.

What to do:
1. Add one script to package.json, in the same form as the others: "test:e2e:shots-issues": "playwright test --config tests/e2e/playwright.config.ts f022-screenshots.spec.ts". Change nothing else in package.json.
2. Run that script once in this job and record the result (tests passed, pictures written) in implementation-notes.md. Do not change the spec or any picture by hand.
3. In the pack, list the T085 pictures table as ready for the owner to look at, and record these as known picture-check failures that are not F-022's (each fails on the base too, Observed): capture CAP-02 and CAP-12, families "light at 1440: loading, empty, no match and error", relationships "priority map, heat map: loaded, opened, table twin (light)". The admin and migration picture failures were flakes (pass alone on the base and the branch).
4. Keep everything else as it is. Commit no test-results/ change. Do not run the whole npm test.

Test values: no test or synthetic file may hold a value that looks like a credential (a long random string named key, token, secret or password). Use short obvious fakes such as "test-token-not-a-secret", so the secret scan has nothing to flag.
