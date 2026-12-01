# Open items from the requirements checklist

**Updated**: 2026-12-01, after plan feedback 1. The product owner decided every conflict and gap that was open (CHK001 to CHK040; see `plan.md` "Decisions at G3"), and 41 of the 43 checklist items are ticked in `requirements-quality.md`. Nothing here blocks G3 except the spec re-approval, which is the approval itself. Recommendation first in each line.

## For a person to do

- **Re-approve `spec.md` at this gate.** It changed after G2 (`checklists/spec-changes.md`: 13 edits, then 20 more at plan feedback 1). G3 cannot pass on the G2 hash. **Recommend** approving the spec and plan together, citing the spec hash shown in the G3 pack.
- **PD-16, IA-01 and test-harness touchpoints.** No IA-01 clause exempts a test harness (**Observed**). Options: (A) confirm the matrix does not apply to touchpoints that carry no hub data and are never deployed; (B) fill the matrix row by row; (C) ask the architect to add an exemption to the standard. **Recommend A.** Owner: tech lead, by G3 approval.
- **Glossary (CHK011, P-07).** Add "scenario", "scenario engine", "simulated time", "retail-side probe", "retail-side service identity", "Retail-facing scope" and "fault proxy" to `governance/harness/glossary.yaml`. The glossary is human-owned, so an agent does not edit it. Owner: glossary term owners. Before G5.
- **`features.yml` briefs (human-owned).** (1) Add to the brief of each door feature (F-005, F-007, F-010, F-019, F-027, the connector-endpoint and webhook features) one sentence: "Adds the probe door adapter, and answers a read of a ring-fenced item outside the caller's scope as the real interface does (403, or 404 or an empty result, with no item content) while writing an `access.denied` event with the request identifier and the door; permitted reads have their own test" (CHK001, CHK015, CHK017; plan "Intake each door feature receives"). (2) Add to F-008's brief that `access.denied` carries the request identifier and the door (A-04). (3) Add to F-048's brief that the five-minute start target (NFR-002) becomes binding there (PD-01 option B; **Observed**: the brief does not mention it today). (4) Add to F-037's brief that a person can lodge a submission by hand at the portal mock (CHK026). Owner: product owner.

## Carried, with an owner and a date

- **CHK037 / S1.** The restricted-letter check (Story 3 scenario 3) is "not checked" until the catalogue owner settles the data classes of SYS-002, SYS-003 and SYS-021, before F-017 reaches G3. Owner: architect (catalogue owner).
- **CHK038 / O3.** The product owner names the owner of sandbox play before F-036 reaches G3. Until then FR-003's "the same file can later be played in `sandbox`" is a design intent.
- **CHK009.** The spec's Status and Gate status lines are filled by the approval tooling. No action by the agent.

## Settled by plan feedback 1 (for the record)

CHK001, CHK015 (what counts as refused, option A); CHK003 (names, option A); CHK004 (fault keyed by run, option B); CHK014 (webhook door, option A); CHK016, CHK020, CHK026, CHK028, CHK029, CHK030, CHK031, CHK033, CHK040 (option A); CHK017 (option B); CHK018 (week offsets, option A); CHK027 (option A); PD-01 (option B); PD-02 (option A); PD-03 (as a rate). Their wording is in `spec-changes.md`.
