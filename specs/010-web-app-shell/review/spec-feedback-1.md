# spec gate feedback #1

Spec feedback 1 (product owner, under WVR-001). Not approved. Fix the following, then refresh the G2 pack (its opening must not say Ready for review while a blocking finding is open).

Decisions:
D1 (roles). Use the nine security roles of FS section 2.2 with their exact names (SRIH Engager ... SRIH Support Admin (UST)). Board report reader is a persona with no hub role: it receives packs and does not sign in at MVP. The identity seed's "SIM Board report reader" group maps to no role; such an account sees the "no hub role" page. Fix FR-006, FR-026, Story 2 and every "ten".
D2 (role names come from F-006). A-01 is wrong: F-004 supplies group ids, not role meaning. The group-to-role mapping is the F-006 setting; F-010 reads role names from it. If /api/me must return role names, say so and flag it as a public API change needing an ADR and a G3 change request. Say the F-004 SignedInHome page (it shows the user principal name and raw group ids, which FR-004 forbids) is replaced by the shell.
D3 (marker). The existing switch shows the marker only when mode is "simulated" (web-settings.ts, /api/me). State that it changes to fail-safe: the marker shows for simulated, sandbox and a missing or unreadable mode, and hides only for live.
D4 (Teams). Add a requirement that the shell can run inside a Teams tab: no second header inside Teams, Teams light, dark and high-contrast themes followed, deep links open the right page. Cite FS-CAP-08 and FS section 3 ("opened in the browser and as a Teams tab"). The Teams app package and Teams SSO stay with F-018; point OI-02 there.
D5 (compliance reviewer navigation). Keep Home only at this feature, and note that the audit and access report page arrives with F-034, so no navigation item exists for it yet.
Also: if routing needs a library, flag the dependency for an ADR at plan; migrate design-tokens.css to the FS 9.2 token names; fix SC-006 (six situations), use "Header" as FS does, say how the answer key records an account with no hub role.

PROPOSAL, include in scope (small):
P1 Keyboard command palette (Ctrl+K): an accessible jump to any page the user's roles allow; F-028 adds record search to it later.
P2 "Why can't I open this?": the refused-page message names the role needed and who to ask, without revealing whether a record exists (FS-ACC-04).
P3 The marker becomes a status strip that shows the environment mode now and keeps room for connector status (BI-21) later.
