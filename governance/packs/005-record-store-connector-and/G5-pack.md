# G5 pack — 005-record-store-connector-and — prepared by agent for human review

**Ready for review.** The build is finished: T001 to T098 are ticked. Simulated mode only; nothing was committed, pushed or deployed. Responds to code gate feedback #4 (P10 evidence for eight tests; decisions recorded); feedback #3 was applied earlier.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/005-record-store-connector-and/tasks.md` (ticks only) | `bcfdbc622fbdec2ad424a4795629c63e8c0c7ff122c6feef40e2bf0904e49715` |
| `specs/005-record-store-connector-and/implementation-notes.md` (includes "How to read this change") | `bcad30a9e25740b692080d64c6ef0fdd35b4582ebb41f8c8e672aa6476737d42` |
| `specs/005-record-store-connector-and/traceability.md` | `5972cb1ee613be133617b1c4c5be222f0ab9285f9d3aabf26fdaae7fcc72c4cd` |
| `connectors/record-store/record-store-connector.ts` | `25e18951287116a0ea6ce89ed37c597f130b43df53b441e6aeeb06a68dda424f` |
| `connectors/record-store/write-once.ts` | `d5e1ced057011ae3422f913a504f5bfcdc5cac1e9bb786e611da803058d35a3a` |
| `connectors/record-store/index.ts` | `779ee3bfa0a33d7de1ec46da984fc18d4411918e0839286995a71ec6a1ce15b5` |
| `connectors/shared/rate-limiter.ts` | `3aa95822eba070a574d3a2bda9e12d6ec08d7c96eec5929a28cb652fbbf76c7a` |
| `mocks/record-store/record-rules.ts` | `93fa2a97dde33aa9dd915de33350ffca10b067de772ff9852c08417c303f3f82` |
| `docs/runbook-f005.md` | `4e88b79b8fe31da50173ecb9004c37a222796f2cae296241d4b6adca947db4bd` |
| `docs/release-notes/F-005.md` | `dcd625083a89c797bb17caaa1641fa4a6120dd30294f78d7dd08639690d2561a` |

The rest of the change (all other files under `connectors/record-store/`, `mocks/record-store/`, `packages/canonical-model/`, `services/bff/src/records/`, `data/synthetic/`, `tests/`) is in the working tree; read it in the order given in "How to read this change".

**Stale approvals** (expected, AGENTS.md): G3 because plan documents were updated as tasks told the implementer to (`docs/architecture/architecture.md`); G4 because `tasks.md` was ticked. A person re-approves them at this gate.

## 2. Summary in five lines

1. CON-08 now saves, reads, lists, searches, archives and tracks changes as the signed-in user, with exactly-once saves, retries, a breaker, a per-user limiter, a data-class filter and payload-free diagnostics.
2. The records mock applies RS-01 to RS-13, answers the five fault modes in the Dataverse format and describes itself; one contract file is read by both sides.
3. Pack 2.2.0 and the records seed are regenerated; internal people now carry a hub user.
4. The F-005 suite passes with every non-loopback connection refused (T-OFF-01).
5. Where the build differs from the connector specification, `implementation-notes.md` lists each difference (11) and each Proposal for you to confirm.

## 3. Trace coverage

- `check_traceability.py --feature 005 --stage implement`: **Observed** `TRACEABILITY PASSED`; 0 requirements without a task, 0 without a test.
- IDs left to other features, each with an owner: SIM-CON-09, NFR-INT-12, SIM-MCK-02, SYN-SEED-06, NFR-DAT-05, NFR-DAT-10, NFR-PRV-05, FR-022, SYN-CHK-08, FS-REG-01, FR-014 reference rows, P-RATE-01 (see "Left to other features").

## 4. Review results and evidence

| Check | Result |
|---|---|
| build (`npm run build`) | **Observed** pass |
| test (`npm test`) | **Observed** pass: 316 files, 2,201 tests, twice in a row |
| lint (`npm run lint`) | **Observed** pass |
| type-check (`npm run type-check`) | **Observed** pass |
| security scan (`foundation-scan`, `records-mock-security`, `record-store-boundary`) | **Observed** pass, inside `npm test` |
| residency (`check_residency.py`) | **Observed** pass: 0 region problems; 12 other systems have no location recorded, none is SYS-006 |
| graph scopes (`check_graph_scopes.py`) | **Observed** pass: 0 problems |
| offline (T-OFF-01) | **Observed** pass |
| contract lint (Spectral) | **Not run**: the tool is not installed, and adding it needs an ADR |
| E-review verdicts | none yet; the implementer never arranges its own review (A1 rule 11) |

Early-warning labels: every access, timing and search result above is from the mock and is **early warning**, not evidence of the real store (NFR-INT-11). S-16 is not provable in simulation and is not marked met. P-SRCH-01: 100 of 100 searches within 5 s, slowest 14 ms (mock only).

Tests written after their code: T045, T046, T048, T049, T072, T074, T075 and `records-handoff-notes.test.ts`. **Observed**: for each, one behaviour it covers was broken on purpose, the test failed, the code was restored exactly (file hashes match those above) and the test passed again. The command and failure of each are in `implementation-notes.md`, "Tests written after the code". Two of them (T049, T075) failed by running out of the test's time, not by a wrong value; the notes say so. No test and no product behaviour was changed.

**Decisions recorded** (product owner, WVR-001, 2026-12-03): the 11 differences from the connector specification, the five Proposals, and the `ETag` on a 204 staying a Confirm item for the sandbox-mode runner. See "Decisions for the code gate" in `implementation-notes.md`.

## 5. Assumptions and open questions

| Item | Owner |
|---|---|
| Decided at code gate feedback #4 (no action left): Proposals: `interaction.internalOnlyTypes` setting; owning-team ids; AI suggestion target `<table>:<id>`; `ETag` on a 204; simulation-only request limit (1,000 a second); breaker counts calls | Architect, at this gate |
| Prohibited fields: an undeclared field is refused as `bad_data`, not dropped (difference 6); a declared field of an unapproved class is dropped | Compliance owner |
| Mock `Retry-After` of 30 s equals the call budget, so a default throttled save ends at once as `throttled`; the wait-then-succeed test shortens it | Architect |
| Seven vendor facts (DEC-F005-15) plus the `ETag` on a 204 | The person who runs sandbox mode |
| Real Dataverse solution and plug-ins (DEC-F005-02, S-16) | Product owner (a new backlog feature) |
| Request limit for SYS-006 (DEC-F005-05) | F-036 |

## 6. Changes since last approval

Code gate feedback #4: only `implementation-notes.md` and this pack changed. Checks rerun in this session after the last edit: build, lint, type-check, `npm test` (316 files, 2,201 tests), validate, reconcile, residency (0 region problems), graph scopes (0 problems) and traceability all pass.

Code gate feedback #3 asked for the unfinished build to be completed (T040 to T098) from the merge `348973a`, keeping its F-004 pieces. They are kept: `startLocalMocks`, `startLocalSuite` on port 3443, `loadSeed` options, and the `test-only-` prefix (this run fixed one test file that used a `MOCK-TOKEN-` string for a made-up token). Decisions of feedback #2 stand: four CON-08 access plants, the two mock personas as viewers with RS-09 deciding, the pack's real-interface form.

Files changed outside the feature folder: `connectors/shared/*` (options with F-002 defaults, `rate-limiter.ts`), `docs/architecture/architecture.md`, `vitest.offline.config.ts`, and the regenerated `data/synthetic/**`. No dependency was added; `package.json` is unchanged.

## 7. Agent self-check

- Rules followed: no human-owned file edited; no real data; no Graph scope or region added; no connector set to live; no deploy; tasks.md changed only by ticking; notes in `implementation-notes.md`.
- A shell that blocks scripts, heredocs and `/tmp` made me use the edit tools; nothing else was affected.
- Stop events: none. Injection suspects: none.
- Not done by design: commit, push, review arrangement, gate approval.

## 8. Recommendation

**Agent's recommendation, not a decision**: approve the code gate, after a person (1) confirms or changes the Proposals in section 5, (2) re-approves G3 and G4, and (3) arranges the independent review. Do not treat any simulated access result as evidence for G6.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
| `specs/005-record-store-connector-and/connector-specification.md` | G3 draft | not computed |
| `specs/005-record-store-connector-and/review/pr-feedback-3.md` | code gate feedback #3 | not computed |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | not computed |
