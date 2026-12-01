Ready for review

# G2 pack — F-003 Synthetic Data Pack and Seed Files — prepared by agent for human review

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/003-synthetic-data-pack-and/spec.md` | `1145773f189c66b440c2bffa3f407693e3be1e6d04c0a3896b314b1a9ec16faf` |
| `specs/003-synthetic-data-pack-and/checklists/requirements.md` | `28d21392ee5a418f8dc1e48e91fb47dcc16378db58c10dfa420c01c83c8e08d8` |
| `.specify/feature.json` | `baf227377afead738ded24097e61dcb6325d1f55fc532b4ea4a89591bdbc974e` |
| `specs/003-synthetic-data-pack-and/clarifications-pending.md` | `db7e74cb07fde98250adbcf21ea028cb4968e5ec24b6e18b07d2e1dc4c3037a0` |

## 2. Summary in five lines

- F-003 specifies a repeatable, synthetic data pack and corresponding seeds for every mock service that holds data.
- Real organisations, places, published policies and public processes are permitted under the source safety rules; people and events are invented.
- Every produced item is marked as simulated, and seed contents retain pack version, access metadata and expected results.
- F-002's existing mock seed loading behavior is reused; a second loader, live loading and production data are out of scope.
- The revised spec now gives measurable coverage for working friction, visible solved problems, real-product redesign, and a 60-plus-question assistant set.

## 3. Trace coverage

**Observed coverage**: All 95 `SYN-` requirement IDs in Synthetic Data Specification v1.3 are listed individually in the spec coverage table and mapped to a functional requirement and acceptance scenario. The only non-SYN out-of-scope entries are the F-003 boundaries for real people/domains/production data and a second seed loader.

**Open trace inputs**: SYN-SAF-06 requires the fictional phone-range source to be recorded before phone values are generated; SYN-SAF-12 requires Evoenergy reviewer confirmation before showcase use. The product owner must approve wider-backend data classes for CON-17 and CON-19 to CON-26 at G3. Before G3, confirm D11 connector specifications and complete the D12 privacy/automated-decision assessment.

## 4. Review results

- **Observed**: The requirements checklist has all 16 applicable quality items complete. No `[NEEDS CLARIFICATION]` marker remains.
- **Observed**: The specification includes source IDs and versions for its functional and non-functional requirements, boundaries the work away from a second loader, and includes the required governance sections.
- **Observed**: Baseline review found no conflicting definitions. The glossary contains placeholders rather than approved entries for the proposed terms; the spec lists them as proposals and does not edit the glossary.
- **Not run**: Independent E-review. No Critical or High review findings are asserted.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Which approved fictional phone-number ranges should the pack use under SYN-SAF-06? | Product owner / synthetic-data owner | Open; until recorded, no phone values are generated |
| Who is the nominated reviewer and what sign-off is required before showcase use under SYN-SAF-12? | Product owner / compliance owner | Open; client showcase use remains blocked until sign-off |
| Which data classes apply to wider backends CON-17 and CON-19 to CON-26? | Product owner | Decide at G3 |
| Are D11 specifications available for every existing connector whose mock receives a seed? | Architect / connector owners | Confirm before G3 |
| Complete D12 privacy and automated-decision assessment for synthetic opinion fields. | Compliance owner | Required before G3 |
| Confirm regulatory applicability for potential touchpoints REG-001, REG-002, REG-003 and REG-004. | Compliance owner | Open; not decided by this pack |

## 6. Changes since last approval

Spec-feedback-2 added individual coverage for all 95 SYN IDs, explicit requirements and acceptance scenarios for SYN-PRN-02, SYN-PRN-05, SYN-EXT-05 and SYN-KEY-05, reclassified SYN-SAF-11 use constraints as a baseline requirement, and named product-owner/G3 approval for wider-backend data classes.

## 7. Agent self-check

- **Observed**: `python3 governance/scripts/check_gate.py --baseline` — passed.
- **Observed**: `python3 governance/scripts/check_gate.py --gate G0 --gate G1` — passed. The output notes waiver WVR-001 is in force until 2027-03-31.
- **Observed**: `python3 governance/scripts/check_gate.py --hash` passed for the specification, checklist and feature metadata; the hashes above match.
- **Observed**: `python3 -m json.tool .specify/feature.json` — valid JSON.
- **Not run / not applicable**: build, test, lint, type check, security scan, residency scan and Graph-scope scan; this is a specification-only stage with no code, connector or Graph permission change.
- **Observed**: No instruction-like content affecting this task was followed from unapproved files. `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: Review this pack and decide whether G2 can proceed with the two open source questions recorded or whether `/speckit.clarify` must resolve them first. If clarification markers remain after G2, run `/speckit.clarify` before planning. No approval is inferred.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `0b2cf4e2b592` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 spec-feedback-2 revision, 2026-12-01 | `1145773f189c` |
| `specs/003-synthetic-data-pack-and/checklists/requirements.md` | F-003 spec-feedback-2 revision, 2026-12-01 | `28d21392ee5a` |

Waiting for human decision on G2.
