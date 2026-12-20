# Change requests raised by F-039 (T004)

**Ready for review (G5).** AGENTS.md: public-interface changes need an ADR and a change request. Constitution P3: a change to a definition a merged feature owns goes through a change request on that feature's artefact. The plan lists CR-F039-01 to CR-F039-06 (`plan.md`, "Change requests"); this file holds the text of the ones that change another feature's approved artefact in a way a person must re-approve. Each is added when its task lands.

| ID | Owning artefact (feature) | What changes | Why (ID) | Breaking? | ADR |
|---|---|---|---|---|---|
| CR-F039-02 | `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml`, `mocks/identity/`, `services/bff/src/auth/` (F-004) | Contract 1.1.0 → 1.2.0, written before the code (T004). Test-token request field `clientApp` (`web-app` by default, or `power-app`). Client `srih-sim-power-app` for user tokens; client `srih-sim-portal-reader` for `client_credentials` (portal audience, no role, no `scp`, `invalid_client` for a wrong credential, `invalid_scope` for any other scope). `VerifiedClaims.azp`: the client the token was issued to. Every new field carries `x-data-class`. No new path. | FR-001, FR-007 (CON-19 and CON-21 act as the user and as their own service identity), NFR-SEC-A11 (the caller application is told from the token) | No: with no `clientApp` the mock behaves as before and every default token's `azp` is the web client | ADR-F039-03, ADR-F039-02 |
| CR-F039-04 | `specs/048-local-data-pack-at/contracts/local-pack.schema.json` (F-048) and `data/synthetic/config/seed-routing.json`, `data/synthetic/types.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/derive-seeds.ts` (F-003) | The pack item `kind` list gains `dynamics-account`, `dynamics-contact`, `power-app-call` and `portal-submission` (the schema refuses an undeclared kind). Routing rules R17 to R20 send each kind to its seed (SYS-015, SYS-015, SYS-024, SYS-019). The F-039 answer key is written to its own file, `data/synthetic/answer-key/f039-answer-key.json`. The pack version is not raised here (T061) | FR-028 to FR-032 | No: additive; no existing item or seed record changes (`packVersion` alone changes, at T061) | ADR-F039-04 |

**Approval of CR-F039-04**: **ASSUMPTION:** the approved plan names the kinds, the routing rules and the answer key (plan.md "Change requests"), so the schema change follows from them; a person accepts it at F-039's code gate (G5), as F-040 did for CR-F040-02.

**Approval of CR-F039-02**: accepting ADR-F039-02 and ADR-F039-03 at G3 is the approval of this change. F-004's G3 approval lists the contract file, so it shows as stale once the file changed (T004); a person re-approves it at F-039's code gate (G5), as AGENTS.md describes.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/plan.md` (Change requests) | G3 approved | not computed this round |
| `specs/040-azure-integration-services-connector/architecture/change-requests.md` (form) | as merged | not computed this round |
