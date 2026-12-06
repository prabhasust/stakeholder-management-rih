# ADR-F010-01 — `GET /api/me` returns hub roles and the environment mode

- **Status:** proposed (accepted only by the architect at G3, with CR-F010-01)
- **Requirements driving it:** F-010 FR-004, FR-005, FR-010, Story 2 scenarios 1, 2 and 5; decisions D1, D2, D3;
  FS-ACC-01; FS §9.8 ("Access is decided ... never in the browser"); FE-14; NFR-ARC-10.
- **Context:** the shell must show the user's FS §2.2 role names and choose the navigation from them. F-004's
  `/api/me` 1.0.0 returns group ids only, and the web app is not allowed hub group ids (F-004
  `web-settings.ts`). F-006, which D2 names as the owner of the group-to-role mapping, does not exist yet. The
  identity seed's board-reader group is a hub group in F-004's sense but grants no role (D1). The marker must
  be fail safe (D3), and F-004's `simulated` flag cannot tell sandbox from live.
- **Options considered:**
  1. **Backend maps groups to roles from a profile setting (`identity.hubGroupRoles`), returns `roles` and
     `environmentMode` in `/api/me` 1.1.0, and refuses an account with no role (`403 not_allowed`, logged
     reason `no_hub_role`).**
  2. Web app maps group ids to roles from a build-time setting: hub group ids in the browser; access-shaped
     logic in the browser.
  3. Entra app roles in the token (`roles` claim): changes the tenant set-up and the identity mock; F-004 R-03
     chose group claims.
  4. Return `roles: []` and let the web app refuse: the browser decides who may open the app.
- **Decision:** Option 1. Additive fields only; F-004's fields keep their meaning (`simulated` is kept and no
  longer read by the shell). The new check is step 9 of F-004's fixed order, after the hub-group check, in the
  pure `decideAuthOutcome`; its reason is logged only, and the 403 body is the same as every other
  `not_allowed`.
- **Consequences:** Security — no new data leaves the backend except F-006 role identifiers (`general`; the FS §2.2 names are display labels held in the web app); refusal reasons
  stay out of replies. Compatibility — 1.1.0 is a superset; `apps/web/src/shared/api/bff-types.ts` is
  regenerated from `contracts/bff-me.openapi.yaml`; F-004's contract tests move to 1.1.0. Data — F-004's
  identity answer key changes for the two board-reader accounts (generated). F-006 takes the setting over and
  adds permissions behind each role.
- **Reversal:** revert the merge; `/api/me` returns to 1.0.0; the shell cannot show roles.
- **Sources:** F-004 `bff-auth.openapi.yaml` 1.0.0 (`2a506a7c8a3e`); F-004 plan (`bf37ec6834ed`); spec
  (`f8d8e959c8ae`); research.md R-01, R-02, R-06.
