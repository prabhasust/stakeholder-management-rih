# Waiver WVR-E2E-01 — full test suites once per feature and once a night, not every round

- **Rule being waived:** the expectation that every revision round and every gate pack carries a
  full `npm test` and a full `npm run test:e2e` run on the feature branch (AGENTS.md "Run all five
  before saying a task is done", as applied to the test command; G5 and G6 evidence). Build, lint,
  type check and security scan are not waived and still run in full.
- **What is allowed instead:**
  - **Every revision round, implement and convergence step:** the unit and integration tests
    related to the changed code (`npx vitest run --changed <base branch>`), the feature's own
    browser specs (new or changed files under `tests/e2e/`), and the browser smoke set:
    `sign-in.spec.ts`, `shell-frame.spec.ts`, `shell-navigation.spec.ts`, `route-guard.spec.ts`,
    `register-list-and-pages.spec.ts`, `framework-form.spec.ts`, `style-guide-access.spec.ts`.
  - **Once per feature, in the round that writes the code-review (G5) pack:** the full `npm test`,
    plus the light browser set above. DEC-TEST-LOAD-01 applies to the full run.
  - **A feature that changes shared screens for every page** (the shell, the design system or theme,
    the record screens framework, or the access model) also runs the full browser suite once,
    in the G5 round.
- **Why the rule cannot be met now:** one shared 8-core laptop builds up to three features at once.
  Full browser runs on every round take hours, time out under load and are re-run, and that
  has held features for a day or more (F-051, 7 to 8 December 2026).
- **Risk and who carries it:** a feature can break another feature's screens and pass its own
  tests; the break is found up to a day later instead of at its gate. The product owner carries it.
- **Compensating controls:**
  - The coordinator runs the full `npm run test:e2e` on the base branch every night, when no
    feature is building or testing, and records the result in `.sdd/coordinator/nightly/`.
  - A failure is traced to the merges since the last clean nightly run. The coordinator stops
    further merges into the base until it is fixed or a person decides otherwise.
  - Every gate pack states which tests ran (light set, related tests, full) and names this waiver.
  - Access-rule, ring-fence and security tests are never left out of a run as "unrelated": any
    change under `packages/access-model/`, `services/bff/src/api/` or `mocks/*/access*` runs those
    tests in full.
  - One full browser and speed pass runs before F-036 Pilot readiness, with WVR-PERF-01.
- **Expiry and exit plan:** at F-036 Pilot readiness, or when builds move to a machine or CI runner
  that runs each feature's suites on their own, whichever is first. After that every gate pack
  again carries full runs.
- **Approved by:** Prabha Periasamy, product owner, also holding the security lead role under
  waiver WVR-001, 8 December 2026.
