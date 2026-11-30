# Independent review: pr gate

Blocking findings: 1

## Blocking
- `AGENTS.md`, `governance/harness/tool-policy.yaml`, `governance/scripts/check_gate.py`, `prompts/checklist-resolve.md`, `prompts/implement-guardrails.md`, `prompts/independent-review.md`: these human-owned files differ from `main` and are present in the feature implementation diff. The run changed protected governance and agent instructions instead of retaining the base versions. Fix: restore these files to the `main` versions, or obtain the appropriate human-owned change and separate it from this feature implementation.

## Worth fixing
- `tests/unit/foundation-placeholders.test.ts:18-21,27-31`, `tests/unit/repository-layout.test.ts:19-21`, `tests/integration/merge-protection.test.ts:8-10`, `tests/integration/pipeline-status.test.ts:8-10,24-29`: these tests hide assertions inside loops, contrary to `RD-26` and the testing instruction that arrange/act/assert contain no hidden logic. Fix: replace loops with explicit assertions or Vitest parameterized cases so each requirement and file is independently visible.

## Checked and found sound
- `governance/scripts/check_gate.py --baseline` passed in this session.
- G3 and G4 gate checks passed in this session.
- G5 is absent as expected before a human approval record; this is not counted as a finding.
- Observed: `npm run build`, `npm run lint`, `npm run type-check`, and `npm run test` all passed. The test run reported 13 test files and 15 tests passed.
- `scripts/start-local.ts:8-17` catches placeholder exceptions and continues through the remaining placeholders; `tests/integration/local-start-failure.test.ts:5-25` verifies a thrown failure is reported as overall failure.
- `pipeline/proposed/ci.yml` uses `push:` and `pull_request:` and defines independent build, lint, type-check, and test jobs with read-only repository contents permission.
- `pipeline/proposed/required-checks.md` identifies the required check names and the human-only branch-rule hand-off.
- `specs/001-repository-skeleton-and-delivery/implementation-notes.md:3-7` provides the T049 "How to read this change" note and clearly records the no-infrastructure and proposed-workflow decisions.
- No secret assignment, real-data pattern, Graph scope, live connector, or external region was found in the implementation; the foundation remains tenant-free and resource-free.
