# ADR-F010-02 — Environment profile 1.1.0: group-to-role mapping and shell settings

- **Status:** proposed (accepted only by the architect at G3, with CR-F010-01)
- **Requirements driving it:** F-010 FR-002, FR-006, FR-010, FR-017, FR-022; D2, D3; NFR-ARC-10; P16.
- **Context:** client values are settings (P16). F-004's profile schema 1.0.0 says "later features add their
  own top-level sections by a new schema version". The shell needs: the group-to-role mapping (backend only),
  the navigation table, app name, logo, footer content and theme overrides (browser), each marked placeholder
  or client value.
- **Options considered:**
  1. **Schema 1.1.0 in `specs/010-web-app-shell/contracts/environment-profile.schema.json`: F-004's 1.0.0 plus
     `identity.hubGroupRoles`, a `shell` section, and the rule that `simulatedDataMarker` is true unless the
     mode is live. F-004's file stays unchanged as the record of 1.0.0 (as F-048 did for the pack contract,
     ADR-F048-01). The loader moves to 1.1.0 and refuses any other version; the fixtures move to 1.1.0.**
  2. A separate shell settings file beside the profile: two files per environment to keep in step.
  3. A new backend endpoint serving shell settings at run time: no rebuild on a settings change, but a new
     public endpoint and a second call before the first page (held as the fallback for DG-05).
- **Decision:** Option 1. The web build copies `shell` and `mode` (unchecked, R-06) into the browser; the
  backend never sends `shell`; `identity.hubGroupRoles` never reaches the browser.
- **Consequences:** a person updates any profile placed in `environments/` to 1.1.0 (human-owned; DG-08 of
  F-004 says none is placed yet). F-011's hosting profile (`contracts/environment-profile/`) is a different
  file and is not affected.
- **Reversal:** revert the merge; profiles return to 1.0.0.
- **Sources:** F-004 `environment-profile.schema.json` 1.0.0 (`e6deb7bba32c`); research.md R-01, R-07.
