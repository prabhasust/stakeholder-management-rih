# plan gate feedback #1

Fix the one blocking finding. Make the caller-application rule fail closed, and don't take the alternative of accepting the risk. Change these files under `specs/039-dynamics-365-power-apps/`:

1. `plan.md`, "Decisions and waivers" DEC-F039-13:
   - Web routes (`/api/v1/register/*` and the rest) and the Dynamics routes (`/api/v1/dynamics/*`) accept only a token classed `web-app`.
   - Refuse both `unknown` and `power-app` tokens with `caller_not_allowed_on_route`. An `azp` that is not in `CON20_POWER_APP_CLIENT_IDS` is no longer allowed through.
   - An empty or mistyped list must also refuse, not allow.
   - Remove the "`unknown` callers keep today's access" wording.
2. `ADR-F039-03`: update the Decision and Open sections to match. Close the open item, or say that the approver confirms it.
3. `threat-model.md`: update S-03 and Residual risk to describe the fail-closed control. Make the S-03 test cover an `unknown` caller.
4. `contracts/f039-bff.openapi.yaml`:
   - Update description (2) and `securitySchemes`.
   - Give each 403 on the Dynamics routes a description. The causes are a `power-app` or `unknown` caller, or the target refusing the user. A disabled connector is 503.
5. `test-strategy.md` and the `plan.md` test map: add a test that an `unknown` `azp` gets 403 on every web route. Also test a second Power App client ID and an empty list. Keep T-CALLER-01 to 05.
6. `docs/architecture/architecture.md` §32: update it to match.

Also fix these "Worth fixing" items from the review:
- `governance/packs/039-dynamics-365-power-apps/G3-pack.md` §3: change "The one direct call is checked against NFR-INT-06" to "no direct call". Keep the DEC-F039-07 "before any hosted run" gate visible in the pack. State that the contracts are unlinted (DEC-F039-17) and that E12 has not been run.
- `plan.md` P3: change the status to "PASS at plan; E06 at G5".
- `contracts/f039-bff.openapi.yaml` `AppActionReply.items.items`: either generate per-action schemas with `additionalProperties: false`, or state that T-CTR-03 is the only check.
- T-TOV-01 and DEC-F039-03: say the catalogue entry is passed only as a code argument and `NODE_ENV=test` is a second guard, not the source.

Refresh the pack hashes after the edits. Do not edit human-owned files.

Rejected by the coordinator under DLG-001 (the cloud draft accepted as written; most restrictive option).
Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
