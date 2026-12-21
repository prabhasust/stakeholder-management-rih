# Impact of spec feedback 1 on other artifacts

No plan, data model, contract or task list exists yet for F-029, so none is invalidated. `checklists/requirements.md` and the G2 pack are updated.

For the plan stage, the revised spec reaches beyond the new interface:

| Area | Why | Requirement |
|---|---|---|
| Backend-for-frontend sign-in check (all routes) | Every route outside the interface must refuse and log an assistant client's token. ADR and G3 change request | FR-023, OI-05 |
| Identity mock (F-004) | Today it names the web client on every user token (observed by the pass 1 review); it must issue tokens for assistant clients | FR-023 |
| AI query entry (F-019, F-008) | New assistant field and new "ask in the hub" outcome | FR-015, OI-05 |
| Synthetic pack and every seed | New questions and delivery markers; new pack version. Existing canary patterns in the question set builder must not treat a delivery marker as a canary | FR-017, FR-021 |
| Ring-fencing pack (F-006) and probe (F-043) | New surface | FR-008 |
| F-019 and F-028 contracts | Unchanged | FR-007, Q6 |

# Impact of spec feedback 2

Still no plan, data model, contract or task list for F-029, so none is invalidated. For the plan stage:

| Area | Why | Requirement |
|---|---|---|
| Name check (plan, privacy assessment) | Reads names only of people the asking user may open, as that user; no service-identity read. Matches full and recorded alternative names, ignoring case; other cases are the OI-08 limit | FR-007, Story 2 scenarios 11, 14, OI-08 |
| Record-type class table (plan, contract) | One fixed class per record type; unknown type is `restricted`. The seed and the answer key must carry each type | FR-007, FR-017, Story 2 scenario 10 |
| Assistant seed (`sys-018`) | Needs a person the probe user may not open, and an invented person, for the identical-reply test | Story 2 scenario 14 |
| AI query entry (F-019, F-008) | Per-client 429 gives a refusal entry only (F-019 DEC-F019-13) | FR-015, SC-007 |
| Identity mock and BFF sign-in check | Hub-client list location; a token with no verifiable client is refused everywhere | FR-023 |
| `review/spec-feedback-1.md` B-cases | The class wording of SF1 B2 is now refined by SF2 B2. SF1 is a record and not edited here | FR-007 |

# Impact of plan feedback 1 (G3 round 1)

`spec.md` is not edited (`0e69d7cda069`), so G2 stays valid. `tasks.md` and `analysis.md` do not exist yet, so none is invalidated. What the round changed, and what must follow:

| Artefact | Effect |
|---|---|
| G3 pack (`governance/packs/029-…/G3-pack.md`) | Its hash table, review results (E02/E03 pass 1 ran), decision list (DEC-F029-13 new, -01, -08, -10, -11 changed), constitution version (2.0.0) and checks-run table are updated to the revised files |
| `checklists/spec-changes.md` | Not changed: no spec edit. The G2 ruling 1 note ("hub-client list in the profile") is now sharpened by G3 ruling 3 (no default), which is a plan decision |
| Spec wording that the plan now departs from | FR-023 says the hub-client list is "held in the identity mock's configuration"; the plan holds it in profile 1.5.0 (G2 ruling 1, unchanged). FR-023's "refused on every route" is read as "every route that takes a token": the two health routes are exempt (G3 ruling 2). Both wait for the next spec edit |
| Other features' artefacts (CR-F029-03, -05) | F-039's `caller-application.ts` and the elevation authenticator in `server.ts` (built on, not changed in behaviour), and `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` 1.2.0 → 1.3.0. F-039's tests must pass unchanged (T-CTRD-01) |
| Tasks stage | Must include: a task for the elevation authenticator; T-AUTH-08, T-FLT-03, T-NAME-04, T-NAME-05; the profile schema conditional that makes `hubClientIds` required in 1.5.0; the contract parse, `$ref` check and Spectral run (T-CTRD-02) first. DEC-F029-12's cap of 40 tasks is a risk to watch with these additions |
| Open reviews | E04, E09, E12, E14 stay open for the coordinator (ruling 8). E02 and E03 should be re-run on this revision |

# Impact of tasks feedback 1 (G4 round 1)

Only `tasks.md` and `analysis.md` changed. No plan, spec, contract or governance file was edited. Plan documents that the revised tasks tell the implementer to update (threat-model.md R-29-05, mock-specification.md, nfr-verification-plan.md, cost-model.md, sandbox-handoff.md) are named in T033, T035 and T032 and recorded in `implementation-notes.md` then; G3 shows STALE for them at the code gate, as AGENTS.md expects.

| Ruling | Met in |
|---|---|
| 1 SC-001 sweep, REFUSE, FLT keys | T021 (sweep), T015 and T022 (`T-C18-REFUSE`), T029 (`T-C18-FLT`), T009 (reader of each key), T037 (drop unread keys) |
| 2 count and fail at zero | Prerequisite 7; T015, T021, T022, T024, T027, T029 |
| 3 test-first honesty | Exception paragraph; T024, T027, T029 (guards with mutations) |
| 4 carried reviews done | Prerequisite 6 |
| 5 findings | E09-29-02 T024; -01 T032, T035; -03 T031, T032; -04, -06 T032, T031; E12-29-01 T012, T014, T023; -02, -03 T029; -05 T036; -08 T032; E04-29-01 T032, T033; -02, -05 T033; -04 T022; E07 T002, T014, T034; E14 T022, T032, T035 |
| 6 M1 to M7, L1 to L6 | T015, T020, T033, T032, T026, T027, T029, T035; L1, L3, L6 fixed; L2 and L5 partly (see analysis.md run 2); L4 recorded in T035 |
