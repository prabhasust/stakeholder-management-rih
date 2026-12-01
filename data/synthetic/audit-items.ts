// The 31 Microsoft 365 audit events of the SYS-010 seed, content type 25 (FR-033, FR-017, research R-14).
// Built from the existing pack items by a fixed rule, with no model-written text.
import type { AuditEventItem, AuditOperation, StaffAccount, StaffPersona } from "./pack-additions-types";
import type { PackItem, Sensitivity } from "./types";

export const MOCK_TEST_PERSONA = "MOCK-TEST-PERSONA";
export const MOCK_READONLY_PERSONA = "MOCK-READONLY-PERSONA";

/** Sensitivity label identifiers: the placeholders of the simulation settings file (A-03). */
export const SENSITIVITY_LABEL_IDS: Record<Sensitivity, string> = {
  general: "placeholder-label-general",
  sensitive: "placeholder-label-sensitive",
  restricted: "placeholder-label-restricted",
};

/** The audit operation names the audit and labels mock contract declares for each hub operation. */
const AUDIT_OPERATION_NAMES: Record<AuditOperation, string> = {
  read: "FileAccessed",
  change: "FileModified",
  export: "FileDownloaded",
  permission_change: "SharingSet",
  admin_action: "SiteCollectionAdminAdded",
};

const MINUTES_BETWEEN_EVENTS = 30;

interface PlannedEvent {
  operation: AuditOperation;
  itemNumber: number;
}

/** Research R-14: one read per pack item, then a change, export, permission change and administrator action by item number. */
function planAuditEvents(itemCount: number): PlannedEvent[] {
  const itemNumbers = Array.from({ length: itemCount }, (_, index) => index + 1);
  const eventsFor = (operation: AuditOperation, applies: (itemNumber: number) => boolean): PlannedEvent[] =>
    itemNumbers.filter(applies).map((itemNumber) => ({ operation, itemNumber }));
  return [
    ...eventsFor("read", () => true),
    ...eventsFor("change", (itemNumber) => itemNumber % 3 === 0),
    ...eventsFor("export", (itemNumber) => itemNumber % 6 === 0),
    ...eventsFor("permission_change", (itemNumber) => itemNumber % 9 === 0),
    ...eventsFor("admin_action", (itemNumber) => itemNumber === 1 || itemNumber === 10),
  ];
}

function staffWithPersona(staff: readonly StaffAccount[], persona: StaffPersona, position: number): StaffAccount {
  const matching = staff.filter((account) => account.persona === persona);
  return matching[position % matching.length];
}

function chooseActor(staff: readonly StaffAccount[], event: PlannedEvent): StaffAccount {
  if (event.operation === "permission_change") return staffWithPersona(staff, "hub_admin", 0);
  if (event.operation === "admin_action") {
    // Item 1 is a hub administrator's action; item 10 is a UST support administrator's.
    return event.itemNumber === 1 ? staffWithPersona(staff, "hub_admin", 0) : staffWithPersona(staff, "ust_support_admin", 0);
  }
  return staffWithPersona(staff, "engager", event.itemNumber - 1);
}

/** Who may see an item: both mock personas, or one only when the item is an access plant (SIM-MCK-15). */
export function chooseViewers(isAccessPlant: boolean, sequence: number): string[] {
  if (!isAccessPlant) return [MOCK_READONLY_PERSONA, MOCK_TEST_PERSONA];
  return sequence % 2 === 1 ? [MOCK_TEST_PERSONA] : [MOCK_READONLY_PERSONA];
}

export function siteAddressForScope(scope: string): string {
  return `https://simulated.invalid/sites/${scope.replace(/[^A-Za-z0-9]+/g, "-")}`;
}

/** Returns AUDIT-001 to AUDIT-031. The reads are access plants, one per pack item (with the label plants, 20 in all). */
export function createAuditItems(packItems: readonly PackItem[], staff: readonly StaffAccount[]): AuditEventItem[] {
  const events = planAuditEvents(packItems.length);
  const responsible = staffWithPersona(staff, "engager", 0);
  return events.map((event, index) => {
    const sequence = index + 1;
    const objectItem = packItems[event.itemNumber - 1];
    const actor = chooseActor(staff, event);
    // The form is the Graph audit record without its date: the mock works the date out from `dateOffset` at run start.
    const form = {
      id: `AUDIT-${String(sequence).padStart(3, "0")}`,
      auditLogRecordType: "SimulatedAuditRecord",
      operation: AUDIT_OPERATION_NAMES[event.operation],
      service: "SharePoint",
      userId: actor.directoryId,
      objectId: objectItem.itemId,
      auditData: {
        SensitivityLabelId: SENSITIVITY_LABEL_IDS[objectItem.sensitivity],
        SiteUrl: siteAddressForScope(objectItem.scope),
      },
    };
    return {
      itemId: form.id,
      kind: "audit-event",
      operation: event.operation,
      actorPersonId: actor.personId,
      objectItemId: objectItem.itemId,
      scope: objectItem.scope,
      sensitivity: objectItem.sensitivity,
      responsiblePersonId: responsible.personId,
      permittedViewers: chooseViewers(event.operation === "read", sequence),
      dateOffset: -MINUTES_BETWEEN_EVENTS * (events.length - sequence + 1),
      accessPlant: event.operation === "read",
      realInterfaceForm: form,
      mockSeedForm: form,
      simulatedMarking: true,
      dataClass: "security",
    };
  });
}
