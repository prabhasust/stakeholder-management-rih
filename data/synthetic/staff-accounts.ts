// Role-only staff accounts for the F-008 pack additions (FR-037, FR-034, P-F008-01).
// Every value is fixed here: no personal name, no model-written text, nothing random (SYN-PRN-01, SYN-PRN-03).
import type { StaffAccount, StaffPersona } from "./pack-additions-types";

interface StaffTemplate {
  personId: string;
  persona: StaffPersona;
  roleLabel: string;
  scope: string;
}

// Counts follow research R-13 (SIM 6.2): support administrators 2, approvers 2, compliance reviewer 1,
// hub administrator 1, and 2 engagers who act as the users of events. Support administrators and approvers hold
// no business scope ("none"), so the two support administrators have no access until an elevation is approved.
const STAFF_TEMPLATES: readonly StaffTemplate[] = [
  { personId: "STAFF-UST-SUPPORT-01", persona: "support_admin", roleLabel: "Support administrator 1", scope: "none" },
  { personId: "STAFF-UST-SUPPORT-02", persona: "support_admin", roleLabel: "Support administrator 2", scope: "none" },
  { personId: "STAFF-APPROVER-01", persona: "approver", roleLabel: "Approver 1", scope: "none" },
  { personId: "STAFF-APPROVER-02", persona: "approver", roleLabel: "Approver 2", scope: "none" },
  { personId: "STAFF-COMPLIANCE-01", persona: "compliance_reviewer", roleLabel: "Compliance reviewer 1", scope: "hub" },
  { personId: "STAFF-HUB-ADMIN-01", persona: "hub_administrator", roleLabel: "Hub administrator 1", scope: "hub" },
  { personId: "STAFF-ENGAGER-01", persona: "engager", roleLabel: "Engager 1", scope: "stakeholder:general" },
  { personId: "STAFF-ENGAGER-02", persona: "engager", roleLabel: "Engager 2", scope: "stakeholder:policy" },
];

/** Returns the eight staff accounts, always the same, each marked as simulated data. */
export function createStaffAccounts(): StaffAccount[] {
  return STAFF_TEMPLATES.map((template) => ({
    ...template,
    // The directory identifier is the person identifier with a simulation prefix, so no real directory value is needed.
    directoryId: `DIR-SIM-${template.personId.replace("STAFF-", "")}`,
    simulatedMarking: true,
  }));
}
