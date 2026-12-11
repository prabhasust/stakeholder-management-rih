# Change requests raised by F-040 (T044)

**Ready for review (G5).** AGENTS.md: public-interface changes need an ADR and a change request. Constitution P3: a change to a definition a merged feature owns goes through a change request on that feature's artefact.

| ID | Owning artefact (feature) | What changes | Why (ID) | Breaking? | ADR |
|---|---|---|---|---|---|
| CR-F040-01 | `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` and `mocks/identity/` (F-004) | Contract 1.0.0 → 1.1.0: the `redeemToken` description names the client `srih-sim-messaging`, its two scopes and the 400 `invalid_scope` refusal; `invalid_scope` joins the `OAuthError.error` list, without which that refusal would not fit the contract. No new path or form field. Identity mock: an optional `messagingClient` setting; its app token has no role and no `scp`; the refusals | FR-002 (CON-22 acts only as its own service identity) | No: with no `messagingClient` the mock behaves as before; CON-01's client is unchanged | ADR-F040-04 |
| CR-F040-02 | `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (F-048) and `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` (F-008) | Pack items may be of kind `hub-event-record` or `hub-event-message`, each with its own detail object. `answer-key/faults.json` holds eight fixtures, not six: `FAULT-SYS-020-DUPLICATE` and `FAULT-SYS-020-MALFORMED` for mock `sys-020` | FR-023, FR-028: the approved tasks T014 and T017 need both, and each schema refuses undeclared kinds and fixtures | No: additive; no existing item or fixture changes | None: no new interface, only new values in two internal pack schemas |

**Approval of CR-F040-02**: **ASSUMPTION:** the approved plan and tasks name these items and fixtures, so the schema change follows from them; a person accepts it at F-040's code gate (G5).

**Approval of CR-F040-01**: accepting ADR-F040-04 at G3 is the approval of this change (product owner's decision at the tasks gate, 8 December 2026). F-004's G3 approval lists the contract file, so it shows as stale once the file changes; a person re-approves it at F-040's code gate.
