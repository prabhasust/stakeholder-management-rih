// The Microsoft 365 audit events of the SYS-010 seed, content type 25 (FR-033, FR-017, research R-14).
// They are pack items routed to SYS-010 through the seed routing table, built from the routed pack documents by a
// fixed rule, with no model-written text. How many there are follows the number of documents (F-048 routed pack).
import { routeItem } from "./derive-seeds";
import type { SeedRouting } from "./derive-seeds";
import type { AuditEventItem, StaffAccount, StaffPersona } from "./pack-additions-types";
import type { AuditOperation, PackItem, Sensitivity } from "./types";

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
// F-024: the events of later documents are closer together, so that all of them still fall inside the 24-hour window
// that the audit mock tests and the first query use.
const MINUTES_BETWEEN_LATER_EVENTS = 10;
const ACCESS_PLANT_MINUTES_BEFORE_T = 5;

interface PlannedEvent {
  operation: AuditOperation;
  documentNumber: number;
}

/** The pack documents the audit events and labels are about: ordinary documents, not plants. */
export function ordinaryDocuments(items: readonly PackItem[]): PackItem[] {
  return items.filter((item) => item.kind === "document" && item.plant === undefined);
}

/**
 * Research R-14, applied to the pack's documents: one read per document, then a change, export and permission change
 * by document number, and two administrator actions (documents 1 and 2, so both happen however few documents there are).
 */
export function planAuditEvents(documentCount: number): PlannedEvent[] {
  const numbers = Array.from({ length: documentCount }, (_, index) => index + 1);
  const eventsFor = (operation: AuditOperation, applies: (documentNumber: number) => boolean): PlannedEvent[] =>
    numbers.filter(applies).map((documentNumber) => ({ operation, documentNumber }));
  return [
    ...eventsFor("read", () => true),
    ...eventsFor("change", (documentNumber) => documentNumber % 3 === 0),
    ...eventsFor("export", (documentNumber) => documentNumber % 6 === 0),
    ...eventsFor("permission_change", (documentNumber) => documentNumber % 9 === 0),
    ...eventsFor("admin_action", (documentNumber) => documentNumber === 1 || documentNumber === 2),
  ];
}

/** How many audit events a pack with this many routed documents holds (the rule above, as a count). */
export function auditEventCountFor(documentCount: number): number {
  return planAuditEvents(documentCount).length;
}

function staffWithPersona(staff: readonly StaffAccount[], persona: StaffPersona, position: number): StaffAccount {
  const matching = staff.filter((account) => account.persona === persona);
  return matching[position % matching.length];
}

function chooseActor(staff: readonly StaffAccount[], event: PlannedEvent): StaffAccount {
  if (event.operation === "permission_change") return staffWithPersona(staff, "hub_administrator", 0);
  if (event.operation === "admin_action") {
    // Document 1 is a hub administrator's action; document 2 is a UST support administrator's.
    return event.documentNumber === 1 ? staffWithPersona(staff, "hub_administrator", 0) : staffWithPersona(staff, "support_admin", 0);
  }
  return staffWithPersona(staff, "engager", event.documentNumber - 1);
}

export function siteAddressForScope(scope: string): string {
  return `https://simulated.invalid/sites/${scope.replace(/[^A-Za-z0-9]+/g, "-")}`;
}

// The form is the Graph audit record without its date: the mock works the date out from `dateOffsetMinutes` at run start.
function auditForm(id: string, operation: AuditOperation, actor: StaffAccount, objectItem: PackItem): Record<string, unknown> {
  return {
    id,
    auditLogRecordType: "SimulatedAuditRecord",
    operation: AUDIT_OPERATION_NAMES[operation],
    service: "SharePoint",
    userId: actor.directoryId,
    objectId: objectItem.itemId,
    auditData: {
      SensitivityLabelId: SENSITIVITY_LABEL_IDS[objectItem.sensitivity],
      SiteUrl: siteAddressForScope(objectItem.scope),
    },
  };
}

/**
 * Returns AUDIT-001 onward as pack items, routed by the seed routing table. Both mock personas may see every one.
 * `earlierDocumentCount` (F-024): documents that came before these were already given their events, so only the events of
 * the documents after them are made, numbered on from the earlier ones. With none, every document is made as before.
 */
export function createAuditItems(
  documents: readonly PackItem[], staff: readonly StaffAccount[], routing: SeedRouting, earlierDocumentCount = 0,
): PackItem[] {
  const events = planAuditEvents(earlierDocumentCount + documents.length).filter((event) => event.documentNumber > earlierDocumentCount);
  const firstSequence = auditEventCountFor(earlierDocumentCount) + 1;
  const responsible = staffWithPersona(staff, "engager", 0);
  const minutesBetween = earlierDocumentCount === 0 ? MINUTES_BETWEEN_EVENTS : MINUTES_BETWEEN_LATER_EVENTS;
  return events.map((event, index) => {
    const sequence = firstSequence + index;
    const objectItem = documents[event.documentNumber - earlierDocumentCount - 1];
    const actor = chooseActor(staff, event);
    const form = auditForm(`AUDIT-${String(sequence).padStart(3, "0")}`, event.operation, actor, objectItem);
    const item: PackItem = {
      itemId: String(form.id),
      kind: "audit-event",
      scope: objectItem.scope,
      sensitivity: objectItem.sensitivity,
      realInterfaceForm: form,
      mockSeedForm: form,
      simulatedMarking: true,
      rebasingRuleId: "rebasing-t",
      dataClass: "security",
      dateOffsetDays: 0,
      seedTargets: [],
      permittedViewers: [MOCK_READONLY_PERSONA, MOCK_TEST_PERSONA],
      accessPlant: false,
      audit: {
        operation: event.operation,
        actorPersonId: actor.personId,
        objectItemId: objectItem.itemId,
        responsiblePersonId: responsible.personId,
        dateOffsetMinutes: -minutesBetween * (events.length - index),
      },
    };
    return { ...item, seedTargets: routeItem(item, routing) };
  });
}

/**
 * The audit-event fields of the access plant for the audit and labels connector (CON-12), so the SYS-010 mock serves it
 * like any audit event (FR-036). One access plant per connector is the F-048 rule (the plan's `accessPlantSpread`);
 * only the test persona may see it. The caller sets the viewers and the plant mark.
 */
export function createAuditAccessPlantFields(
  plantId: string,
  objectItem: PackItem,
  staff: readonly StaffAccount[],
): Pick<PackItem, "kind" | "scope" | "sensitivity" | "dataClass" | "realInterfaceForm" | "mockSeedForm" | "accessPlant" | "dateOffsetDays" | "audit"> {
  const actor = staffWithPersona(staff, "engager", 0);
  const form = auditForm(`AUDIT-${plantId}`, "read", actor, objectItem);
  return {
    kind: "audit-event",
    scope: objectItem.scope,
    sensitivity: objectItem.sensitivity,
    dataClass: "security",
    realInterfaceForm: form,
    mockSeedForm: form,
    accessPlant: true,
    dateOffsetDays: 0,
    audit: {
      operation: "read",
      actorPersonId: actor.personId,
      objectItemId: objectItem.itemId,
      responsiblePersonId: actor.personId,
      dateOffsetMinutes: -ACCESS_PLANT_MINUTES_BEFORE_T,
    },
  };
}

/** The flat view of one audit pack item that the pack-additions schema lists. */
export function toAuditEventItem(item: PackItem): AuditEventItem {
  const audit = item.audit as NonNullable<PackItem["audit"]>;
  return {
    itemId: item.itemId,
    kind: "audit-event",
    operation: audit.operation,
    actorPersonId: audit.actorPersonId,
    objectItemId: audit.objectItemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: audit.responsiblePersonId,
    permittedViewers: item.permittedViewers,
    dateOffset: audit.dateOffsetMinutes,
    accessPlant: item.accessPlant === true,
    realInterfaceForm: item.realInterfaceForm,
    mockSeedForm: item.mockSeedForm,
    simulatedMarking: true,
    dataClass: "security",
  };
}
