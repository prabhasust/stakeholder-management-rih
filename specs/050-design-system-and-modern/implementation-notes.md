# Implementation notes — F-050 Design system and modern UI theme

## How to read this change

(Written in full at T038. Until then: each task below is one change; read `tasks.md` for what it was meant to do,
then the files it lists. Tests come first and are seen to fail first; the first failing run is under "First failing
runs".)

## Progress

- T001 — 2026-12-06 — `npm test -- tests/contract/design-system-contracts.test.ts tests/contract/record-door-conventions.test.ts` — test written; 14 of 21 new tests fail for the reasons under "First failing runs"; the 5 existing record-door convention tests pass.

- T002 — 2026-12-06 — `npm test -- tests/contract` — 695 passed, 2 failed (697). The 2 failures are the checks that need the generated token document: `design-system-contracts` "validates the token document the package writes" and `f010-contracts` "the design token schema refuses an undeclared token name in a set" (its 1.0.0 sample is not a 2.0.0 document; T007 replaces its sample with the generated document). Expected until T007, as the task says.

- T004 — 2026-12-06 — `npm test -- tests/security/design-system-scans.test.ts` — 11 passed. These are scans that guard what must not be added, so they pass from the start; each one also runs on a bad file planted in a temporary folder and finds it (markup injection, an added package, an answer-key import, an `<img>` in an avatar file, a font request), which is how each is seen to fail first. The answer-key leak scan of built output and the records seed returns early until T012 writes the key (nothing to leak yet) and `apps/web/dist` exists only after a build.

- T006 — 2026-12-06 — `npm test -- packages/design-tokens apps/web/src/shared/theme apps/web/src/shared/config scripts/check-token-use.test.ts services/bff/src/config` — tests written; 41 fail (see "First failing runs").

- T010 — 2026-12-06 — `npm test -- services/bff/src/config apps/web/src/shared/config tests/unit tests/contract` — 3801 passed, 4 failed; the 4 failures all need T007's token package (token document, token schema sample, F-010 contrast and token tests). The T006 profile-loader and web-settings tests pass; T001's fixture-profile checks pass (6 of 6). F-010 and F-011 profile tests pass with the CR-driven changes listed below. (This run overlapped the T005 e2e baseline; unit tests use no fixed ports.)

## First failing runs (Observed)

- **T006** (same command): 41 tests fail and the `scripts/check-token-use.test.ts` file fails to load, because the code the tests call does not exist yet: `SEMANTIC_TOKEN_NAMES`, `COMPONENT_TOKENS`, `buildTokenDocument`, `usedBy` on pairs and rows, `findTokenUseProblems`, `whoCanSeeResolverOf` and the `trustStrip` loader rules. `web-settings.test.ts` and `apply-tokens.test.ts` need the new tokens to fail for a behavioural reason and are listed in the same run.

- **T001** (`npm test -- tests/contract/design-system-contracts.test.ts`): 14 failed, 12 passed (with record-door conventions).
  Findings, each fixed by T002 or a later task:
  1. `records-bff.openapi.yaml` and `register-bff.openapi.yaml` are version 1.0.0, not 1.1.0 (CR-F050-02, CR-F050-03) — T002.
  2. `RecordView`, `PersonRecordView`, `OrganisationRecordView`, `StakeholderCard` do not require `trust` — T002.
  3. `test-results/design-tokens.json` does not exist (written by the token package) — T007.
  4. F-010 `design-tokens.schema.json` is the 1.x schema, not 2.0.0 — T002.
  5. F-010 `contrast-report.schema.json` rows do not require `density` and `usedBy` — T002.
  6. F-010 `environment-profile.schema.json` accepts only 1.1.0 to 1.3.0 and has no `trustStrip` — T002 (schema) and T010 (fixture profiles).
  7. The four profile refusal tests (base-token override, "scope" phrase, `trustStrip` in 1.3.0, non-hex chart colour) each first require the same profile without the fault to be accepted, so they fail until 1.4.0 exists and cannot pass by refusing everything.
  Passing from the start: every `$ref` of the trust-facts contract and the two 1.1.0 files resolves (0 unresolved); `TrustFacts` refuses undeclared properties, requires the six facts and has no name or scope property; `View` allows only `record` and `card` and 400 names `view`; every changed operation declares 400, 401, 403, 404, 429 and 503 with F-006's `Problem`.
- **Extension of `tests/contract/record-door-conventions.test.ts`:** the file already reads the records and register contracts always (`contractsToCheck`), so the two 1.1.0 files are read with no change; it reports 0 findings against RDC-01 to RDC-12 on the 1.0.0 files (5 tests pass). The trust-facts contract is not a served contract and carries no `/api/v1/records` path; its two register paths are covered by `design-system-contracts.test.ts`. ASSUMPTION: no edit needed to the convention test.
- **Spectral:** `spectral: not run` — Spectral is not installed (F-008 OD-4). P5 stays Open for the tech lead before G5 (G3 condition 5).

## Decisions taken by default

- ASSUMPTION (T006, G3 condition 1; for the person who owns the spec to confirm at G5): the task text asks the loader to refuse "a phrase holding a ring-fence code as a whole word ... (`network`, ... matched on word boundaries, any case)" and also to accept "People who work on the network can see this." Both cannot hold for the bare word "network" in running text. Option chosen (fail closed where a code could leak, and keep ordinary English): the three hyphenated codes (`retail-facing`, `network-and-retail-facing`, `hub-wide`) are refused wherever they stand as a whole token, any case; the bare code `network` is refused in code form only (the whole phrase, quoted or in backticks, or joined to a code character such as `:` or `=`); the word "scope" is refused in any case; "networking" is accepted. Other option: refuse every whole-word "network", which would make the ordinary phrase impossible and fail the test the task itself names.

## Plan documents updated

T002 changed these other-feature contract files (CR-F050-01 to -03, accepted at G3), for re-approval at the code gate:

- `specs/010-web-app-shell/contracts/design-tokens.schema.json` (now 2.0.0, a copy of F-050's file)
- `specs/010-web-app-shell/contracts/contrast-report.schema.json` (1.1.0: `density`, `usedBy`, `schemaVersion`, 2000 rows)
- `specs/010-web-app-shell/contracts/environment-profile.schema.json` (adds 1.4.0, `trustStrip`, new overridable colours; the "scope" refusal is also in the schema as a case-insensitive pattern, as well as in the loader)
- `specs/013-record-screens-framework/contracts/records-bff.openapi.yaml` (1.1.0, `trust` required on `RecordView`)
- `specs/013-record-screens-framework/contracts/building-blocks-ui.md` (text, part B)
- `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` (1.1.0, `trust` required on three views, `view` parameter and `oneOf` reply on the two record doors)
- `specs/014-stakeholder-register-and-organisation/contracts/register-screens-ui.md` (text, part B)

No fix was needed in F-050's own contract files: T001 found 0 faults in them.

Which profile schema the loader reads: `services/bff/src/config/environment-profile.ts` reads `specs/010-web-app-shell/contracts/environment-profile.schema.json` (`PROFILE_SCHEMA_PATH`), not `contracts/environment-profile/environment-profile.schema.json`. Only the first was changed.

Also changed (not a plan document): `scripts/local-system/served-contracts.ts` lists `trust-facts.openapi.yaml` as excluded (a definition file; its register paths are served from `register-bff.openapi.yaml`), so F-013's guard "no OpenAPI file under specs/ is left unlisted" still passes.

## Locator changes / CR-driven reply-shape changes

**CR-driven reply-shape changes** (a sample object that is validated against a contract now carries what the contract now requires; no assertion about behaviour changed):

- `tests/contract/records-bff-contract.test.ts`: the valid `RecordView` sample gains `trust` (CR-F050-02).
- `tests/contract/register-bff-contract.test.ts`: the valid `StakeholderCard` sample gains `trust`; the list of files the register contract's cross-file `$ref`s land in gains `trust-facts.openapi.yaml` (CR-F050-03).
- T010, fixture profiles are now 1.4.0 (CR-F050-01 C), so five tests that pinned 1.1.0 or one second-brand colour changed: `tests/unit/environment-profile-repair-group.test.ts` (shared fixture expected `1.4.0`), `tests/unit/environment-profile.test.ts` (same), `tests/unit/f010-fixture-profiles.test.ts` (second-brand overrides must include `color.brand.primary` and all be colours, not exactly one), `tests/support/access-backend.ts` (`raiseToRepairProfile` drops `trustStrip`, which belongs to 1.4.0 only). `web-mode-missing`, `web-mode-sandbox`, `web-mode-unrecognised` were raised to 1.4.0 with the same 12 phrases so each still differs from `simulated.json` in `mode` only.
- Person to update: `infra/profiles/ust-internal.proposed.profile.json` is hosting configuration applied by a person; raise it to 1.4.0 with the same 12 phrases (T010). Not changed here.
- `tests/contract/f010-contracts.test.ts`: the contrast report sample gains `schemaVersion`, `density` and `usedBy` (CR-F050-01 B). The token schema sample test is still failing until T007 (see Progress).
