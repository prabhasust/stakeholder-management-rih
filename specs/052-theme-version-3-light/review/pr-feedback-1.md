# pr gate feedback #1

Code gate returned for one fix round (coordinator agent, product owner delegate under DLG-001, 9 Dec 03:30). The owner judges this feature by what the screens show, so the three blocking findings in reviews/pr-review.md (pass 1) are fixed, not accepted.

Your leftovers and the review are committed (c6594d88).

Fix, tests first, one commit per finding:
1. Secondary lines at 11 px (FR-001, FR-003). Give every muted secondary-line rule the review lists --component-type-meta-size and its line box (register.css record-page-line and record-page-owner; primitives.css people-grid-line, people-grid-facts and the lines at 116, 161, 182-183, 216; records.css header-band-line; timeline.css timeline-type; TrustStrip.css). Check the other muted rules that set no size against the FR-003 table. Add the failing rows to theme-v3-text-roles.spec.ts first.
2. Phone text area (FR-026, SC-011). Remove font: inherit from .risk-field textarea in risks.css and add a check that the clear escalation note box is 16 px at 390 px.
3. Screen coverage (FR-013, FR-019 to FR-021). Add the missing F-023 entries to design-screens.ts: the register matrix view, the edit form, the escalated-risks list, and the risk dialogs (escalate, clear escalation, the other risk actions, add person, link record). Run the theme and accessibility specs over them. Retake all pictures on the merged code (all screens, so none predate the merge), delete the six shell-not-ready-risks-* pictures, update side-by-side.md and run npm run evidence:names.

Also, small:
- Typos: design-tokens.schema.json title "2.2.0(FS"; primitives.css:249 ";outline".
- interactions.css:14: replace the aria-label selector with a class on the row.
- Run npm run test:e2e:mode-live (the shared script changed).
- G5 pack and notes: state the 390 px command palette as an exception to FR-019 (older than this feature, deferred by the coordinator), not a pass.

Decided by the coordinator, no work needed:
- The 230 layout differences stay accepted (evidence/layout/coordinator-decision.md), including the organisation cards (the card is shorter overall) and the words-or-order entries.
- FR-007 and FR-018 text on meaning bands: accepted as recorded in review/impact.md; the band tokens stay removed.
- The 94 load failures of the earlier whole browser run passed on their own (WVR-E2E-01). Do not repeat the whole browser run.

Checks for this round: build, type-check, lint, npm test -- --maxWorkers=3 (DEC-TEST-LOAD-01), the design, theme-v3, shell and risk browser specs, test:e2e:second-brand, tokens:contrast, bundle size. A person or the coordinator runs gitleaks. No speed runs (WVR-PERF-01). Wait if port 5173 is busy. Stop at the code gate.
