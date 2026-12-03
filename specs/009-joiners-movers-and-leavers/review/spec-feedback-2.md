# spec gate feedback #2

Spec feedback 2 (product owner, also security lead and architect under WVR-001). Not approved. Both blocking items of pass 2 are decided here; apply them, fix the worth-fixing items, and refresh the G2 pack. Feedback 1 decisions stand.

Blocking 1 (FR-025 late pick-up alert): option (i). The hub does not raise alerts; it sends events. When no directory read has succeeded for 30 minutes, the hub sends one flow.failed security event through F-008's merged route, with F-008's fixed detail keys only (for example flowId=, step=, refusal=), and F-008's existing "Flow failure" rule (F-008 FR-013) turns it into the alert. No new monitoring rule and no change to F-008. If the pick-up runs as an F-012 job, F-012 FR-005's support alert also fires for operations; say how the two relate (one security event, one support alert, each once per outage, not per retry). Remove "alert route" from the F-008 dependency row and Key Entities; fix FR-025, Story 4 scenario 6 and SC-011 to match.

Blocking 2 (F-008 D-Q1 work): option (a). F-009 takes the work F-008's approved spec gives it:
- Apply the elevation's support-group change to the identity mock; admit and refuse UST support administrators through F-008's active-elevation check, with the elevation's scopes and sensitivity levels (F-008 FR-001, FR-006).
- Prove IT-24, IT-36 and IT-74 end to end; add FRs, scenarios and coverage rows.
- Elevation access is exempt from the one-hour rule: it ends at the approved end, through F-008's check, never up to an hour later (fail closed, constitution 1.2.0 P7). State the exemption in FR-007.
- Support-group membership exchange is data class security, as F-008's touchpoint table classes it; align the spec.
- Add F-008 to the dependencies line: [F-004, F-006, F-007, F-008]. The coordinator updates features.yml.

No commits (the coordinator commits).
