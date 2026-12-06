# plan gate feedback #1

Plan feedback 1 (product owner, also security lead and tech lead under WVR-001). Not approved: one blocking finding. Fix the following, then refresh the G3 pack.

1. Blocker: contracts/environment-profile.schema.json $defs/tokenOverrides must enforce what threat-model T-08 and data-model 2.3 claim: every colour matches ^#[0-9A-Fa-f]{6}$, and url(...) or any other value is refused. Add the test.
2. /api/me load: do not call it on every page move. Call it at sign-in, then at most once a minute when the window regains focus, and on a refused call. This keeps users behind one shared address well under the per-address limit. Update plan, contract notes and tests.
3. Make cost-model.md rollback agree with plan.md and architecture.md (no regeneration or new review needed).
4. Threat model: add the Help link (opens with rel="noopener noreferrer", text only in the UST profile, tested) and framing: the shell may be framed only by Microsoft Teams hosts (CSP frame-ancestors set by the hosting profile, F-011), and nowhere else; add a test that the header is set.
5. One role mapping with F-006: key identity.hubGroupRoles and rolesHeldBy by the F-006 role identifiers (engager, relationship_owner, se_lead, approver, data_steward, executive, hub_administrator, compliance_reviewer, support_admin), with the FS 2.2 names as display labels. Design them so F-006 extends the same setting with group-to-scope and group-to-clearance (DG-02 decided: accept).
6. Keep the "worth fixing" P3/P11/P17 and processing-location notes as they are.
