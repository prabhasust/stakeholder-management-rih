# Blocked — F-003 Gate G3 Pack

## Feature

F-003 — Synthetic Data Pack and Seed Files

## Approval requested

Approve the plan, contracts and governance evidence for G3, before tasks and implementation.

## Artifacts

- `specs/003-synthetic-data-pack-and/plan.md`
- `specs/003-synthetic-data-pack-and/research.md`
- `specs/003-synthetic-data-pack-and/data-model.md`
- `specs/003-synthetic-data-pack-and/quickstart.md`
- `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json`
- `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json`
- `specs/003-synthetic-data-pack-and/architecture/architecture.md`
- `specs/003-synthetic-data-pack-and/architecture/ADR-001-deterministic-pack-generation.md`
- `specs/003-synthetic-data-pack-and/architecture/ADR-002-reuse-f002-seed-loader.md`
- `specs/003-synthetic-data-pack-and/threat-model.md`
- `specs/003-synthetic-data-pack-and/nfr-verification-plan.md`
- `specs/003-synthetic-data-pack-and/test-strategy.md`
- `specs/003-synthetic-data-pack-and/cost-model.md`
- `specs/003-synthetic-data-pack-and/privacy-assessment.md`
- `specs/003-synthetic-data-pack-and/ring-fencing-residency.md`
- `specs/003-synthetic-data-pack-and/connector-seed-specifications.md`
- `specs/003-synthetic-data-pack-and/checklists/requirements.md`
- `docs/architecture/architecture.md`

## Baseline and gate evidence

- G2: passed.
- Baseline hash check: passed.
- F-001 dependency: plan and repository foundation exist.
- F-002 dependency: mock framework and seed loader plan/contract exist.

## Traceability

FR-001 to FR-024 and NFR-001 to NFR-003 map to plan sections and test/NFR evidence. SC-001 to SC-005 map to deterministic, reconciliation, safety, volume and review outcomes.

## Open G3 decisions

1. Exact Node.js, TypeScript and package pins.
2. Exact generator command name.
3. Whether the data-writing AI remains manual/approved pre-generation or uses an approved Microsoft-hosted service.
4. Product-owner approval for wider-backend data classes and F-003/CON-17 plus CON-19 to CON-26 mappings.
5. EVOENERGY's nominated reviewer for SYN-SAF-12 remains open at F-036; no showcase use is approved now.
6. Cost quantities and unit costs remain open; no charge or accounting class is invented.
7. Compliance owner decisions for D12/D14 and applicable regulatory obligations remain open.

## Requirements-review blockers

The whole-feature checklist found these critical requirement gaps:

- CHK027: No alternate/manual fallback flow is specified when data-writing AI is unavailable or refuses generation.
- CHK028: No recovery or partial-output rule is specified if prohibited content is found after generation has begun.
- CHK035: Australian-region requirements are not explicit for optional data-writing AI and CI/repository storage.
- CHK037: Prompt, model-setting, source-fact, safety-decision and hand-edit audit-trail requirements are incomplete.
- CHK038: Pack and seed performance, retention and size limits are unspecified or not explicitly marked out of scope.
- CHK039: The exact F-002 seed-loader contract and mismatch behavior assumed by F-003 are not identified.

## Review findings

- No live or sandbox integration is added.
- No second seed loader is planned.
- Answer-key content remains outside hub and mock business data.
- Mock evidence is explicitly excluded as evidence for real access, AI or report-security enforcement.
- JSON schemas are contracts for generated files; no public API is introduced.

## Artifact hashes

| Artifact | SHA-256 |
|---|---|
| `plan.md` | `33bc95aae69617f6db75c8bf00096265f414d59d6fce4e0eba1a0edf96c157f4` |
| `research.md` | `40aaa4a6f00a4bcaa4a67f23bd3867c746e49ec54e24394e0e2d9d920578e0c8` |
| `data-model.md` | `f3324d2360c0426e3fd687758da8445fbf2fe4152e53508538b32f8877ae8299` |
| `quickstart.md` | `6550ca01aa17b9630275b5c3132a82b18a5b60d5da8272250cea513e29b028d2` |
| `contracts/synthetic-pack.schema.json` | `e2e6df4b575d66edefc6f622c0faa80c4fc477d517ab0099ba538ec5d6c8c5fb` |
| `contracts/mock-seed.schema.json` | `b9ecaa3cc9aadd8eade280f91815b12f88d1baff68358b2a3575128f1b5d008d` |
| `threat-model.md` | `bf2a796ab52eff942fe28db3f653d68c15d8e247a84168433bf92f1fbc4a697d` |
| `nfr-verification-plan.md` | `13bceb94576066d547214f7841f2d3c0b2e110d99f8549440e15af32741e8836` |
| `test-strategy.md` | `76d9324164026c64116a162dadcfb0ffdf4ab937ebbc3133c0b965b2a39a70ca` |
| `cost-model.md` | `43b2a1bbc3cfea22f0adebb93a27543422eec671dbfcd711fb27a434495a6b8b` |
| `privacy-assessment.md` | `3b26666462dcba5220e7adf547211ba5a0f92e42c40e2e7a61d65debd2342b4b` |
| `ring-fencing-residency.md` | `9d2fcb3539abdfd7a94244b20c82d4446590788f86456f93ceb09167f3e1da88` |
| `connector-seed-specifications.md` | `5723355e364e4fbc1a5db6e0bb8507ea35ff1541beb908815e31531a44bc2457` |
| `docs/architecture/architecture.md` | `967b5bfe5500918abe66206b83b3b06a09b5e33409df7e124830d922a6b03c75` |

## Recommended next step

Run `/speckit.checklist`, then hold G3 review. Do not start `/speckit.tasks`.

Waiting for human decision on G3.
