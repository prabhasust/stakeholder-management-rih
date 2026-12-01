# Independent review: plan gate

Blocking findings: 2

## Blocking
- `specs/003-synthetic-data-pack-and/plan.md` lines 31-33, `architecture/ADR-003-approved-build-time-writing-process.md`, and `governance/standards/technology-radar.yaml` AI section: the plan and ADR use an outside build-time coding agent that is explicitly not hosted in Australia, while `NFR-AI-01` requires AI processing to remain in Australia and `NFR-AI-02` prohibits an AI vendor other than Microsoft without Evoenergy approval. The plan also says no AI service is used in the hub or mock runtime, but it does introduce an external AI writer in the build process. This leaves G3 with an unresolved vendor, residency and approval decision. Fix: either remove external-AI use and make the manual/approved pre-generation process the selected design, or obtain the named Evoenergy/Microsoft approval and record an Australian processing location, vendor/model, cost, threat controls and GTE-RES-01/GTE-ARCH-04 evidence in the ADR and plan. Requirement IDs: FR-023, NFR-AI-01, NFR-AI-02, GTE-RES-01, GTE-ARCH-04.
- `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json` `writingAuditRecord`: `approvedBy` and `approvedAt` are nullable while `test-strategy.md` FR-023 acceptance requires every audit-trail field and fails if any field is absent or null. This contract cannot represent the named review and approval required before generated writing is used or stored. Fix: make `approvedBy` and `approvedAt` non-null strings for accepted packs, and model pending or rejected audits as separate states rather than allowing null approval metadata. Requirement IDs: FR-023, SYN-GEN-06.

## Worth fixing
- `specs/003-synthetic-data-pack-and/spec.md` and `specs/003-synthetic-data-pack-and/plan.md`: G2 is stale for the plan gate. The approved G2 record names SHA-256 `694a649f2e71e1c3410a3bc6ae25ee75759ac2cf14af9ade8d25e24cd442997d`, while the current spec SHA-256 is `ac05ea7b8117b358244dcd7a44b4431b17a51e76672b2103b2107435b0489779`; re-approve or document the exact spec delta.
- `specs/003-synthetic-data-pack-and/threat-model.md` lines 13-15: prompt-injection, source-trace and answer-key isolation controls are named, but the threat model does not give exact measurable thresholds or evidence filenames for refusal. Fix: add the pass/fail thresholds already planned in `test-strategy.md` to the threat model and E09 evidence set.
- `specs/003-synthetic-data-pack-and/plan.md` Data-writing process: the outside service and the manual fallback have conflicting operational ownership; the plan says the coding agent is the approved process while the cost model and privacy assessment say external AI is not approved or selected. Fix: choose one option, state who may invoke it, and keep the fallback non-duplicative.

## Checked and found sound
- The approved baseline hashes pass `check_gate.py --baseline`.
- The plan has context, container, data-flow and happy/failure sequence views and no runtime public API or live/sandbox call.
- The plan and architecture consistently reuse F-002's existing seed loader and exclude SYS-011/SYS-012 under SYN-SEED-01.
- `synthetic-pack.schema.json` and `mock-seed.schema.json` use explicit fields and reject unknown properties for pack and seed records.
- `threat-model.md` identifies the maintainer-to-repository, generator-to-schema and repository-to-loader trust boundaries and names answer-key, prompt-injection and cross-run credential threats.
- `privacy-assessment.md`, `ring-fencing-residency.md`, `data-model.md`, `test-strategy.md` and `cost-model.md` are present and trace synthetic-only, mock-only and repository-only boundaries.
- Deterministic rebuild, prohibited-data refusal, reconciliation failure, simulated markings and mock-startup isolation are described in the plan and test strategy.
