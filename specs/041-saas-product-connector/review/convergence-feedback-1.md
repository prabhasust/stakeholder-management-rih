# convergence gate feedback #1

# F-041 convergence feedback 1 (product owner)

Not converged. Build Phase 10 and finish T045, then go back through the code gate (G5) before converging again.

The coordinator merged the base into `sdd/F-041` at `9b92d77d` (F-016 and F-023 kept; architecture section 16 is F-041's; pack rebuilt at 2.13.0; 418 tests pass). Do not merge again.

## Build, test first, one commit per task

1. **T050 (Critical, Constitution P7).** The send filter must read ring-fenced scopes from the running hub's settings, not from `data/synthetic/seeds/sys-006.json`. Test first: change a scope in the running hub, then show that a send is filtered by the new value.
2. **T051 (High, FR-013).** Retry only 502, 503 and 504. Map every other 5xx to a final error. Put `CON-23.md` back to the FR-013 wording.
3. **T052 (Medium).** Do not count the hub's own limiter as a product failure. A wait for the limiter must not end as `timeout` and call afterwards.
4. **T053 (Medium, FR-009).** Keep the webhook door address in the plan file, as F-043's probe already reads it. Record this in `implementation-notes.md` as the decision. Do not change F-043's guard.
5. **T054 (Medium, FR-015).** The started system reads its SaaS settings through `saasSettingsFromVariables`, including `SAAS_WEBHOOK_*`.
6. **T055, T056, T057 (Low).** Build them as written in `tasks.md`.
7. **T045 (High, FR-022, SC-012).** Raise the pack version to the next minor and regenerate. If the directory or change-record seeds change, stop with the new `seedSha256` values. The product owner writes those review records; do not write them yourself.

## Then

- Run build, lint, type check, residency and Graph scopes. Run the F-041 tests and the full suite with `--maxWorkers=3`. No speed runs (WVR-PERF-01).
- Refresh the G5 pack and `traceability.md`, then stop for the code gate.

`tasks.md`: tick boxes only. Anything else goes in `implementation-notes.md`.
