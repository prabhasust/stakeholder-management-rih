// The document-label items of the SYS-010 seed: the sensitivity of each routed pack document (FR-033, FR-018, FR-019).
// They are pack items routed to SYS-010 through the seed routing table, one for each routed document (F-048 routed pack).
import { routeItem } from "./derive-seeds";
import type { SeedRouting } from "./derive-seeds";
import { MOCK_READONLY_PERSONA, MOCK_TEST_PERSONA, SENSITIVITY_LABEL_IDS } from "./audit-items";
import type { DocumentLabelItem } from "./pack-additions-types";
import type { PackItem } from "./types";

// A placeholder name from the simulation settings. It never declares a record: the hub does not apply such labels (OD-3, decision 5).
const RETENTION_LABEL_NAME = "placeholder-retention-a";
const RESPONSIBLE_PERSON_ID = "STAFF-ENGAGER-01";

/** Returns DOC-LABEL-001 onward as pack items, one for each routed document. Both mock personas may see every one. */
export function createDocumentLabelItems(documents: readonly PackItem[], routing: SeedRouting, earlierLabelCount = 0): PackItem[] {
  return documents.map((document, index) => {
    // One drive per scope, and the same Graph item id the documents seed (sys-004) gives this document, so both mocks
    // name a document the same way (F-007 FR-033; CR-F007-02 widened the schemas to accept these forms).
    const driveId = `drive-${document.scope}`;
    const itemIdInDrive = `sim-${document.itemId}`;
    const form = {
      driveId,
      itemId: itemIdInDrive,
      sensitivityLabelId: SENSITIVITY_LABEL_IDS[document.sensitivity],
      retentionLabelName: RETENTION_LABEL_NAME,
    };
    const item: PackItem = {
      itemId: `DOC-LABEL-${String(earlierLabelCount + index + 1).padStart(3, "0")}`,
      kind: "document-labels",
      scope: document.scope,
      sensitivity: document.sensitivity,
      realInterfaceForm: form,
      mockSeedForm: form,
      simulatedMarking: true,
      rebasingRuleId: "rebasing-t",
      // A label is general record metadata: anyone who may see the record may see its labels (D-LBL).
      dataClass: "general",
      dateOffsetDays: 0,
      seedTargets: [],
      permittedViewers: [MOCK_READONLY_PERSONA, MOCK_TEST_PERSONA],
      accessPlant: false,
      documentLabel: { objectItemId: document.itemId, driveId, itemIdInDrive, responsiblePersonId: RESPONSIBLE_PERSON_ID },
    };
    return { ...item, seedTargets: routeItem(item, routing) };
  });
}

/** The flat view of one label pack item that the pack-additions schema lists. */
export function toDocumentLabelItem(item: PackItem): DocumentLabelItem {
  const label = item.documentLabel as NonNullable<PackItem["documentLabel"]>;
  return {
    itemId: item.itemId,
    kind: "document-labels",
    objectItemId: label.objectItemId,
    driveId: label.driveId,
    itemIdInDrive: label.itemIdInDrive,
    sensitivity: item.sensitivity,
    scope: item.scope,
    responsiblePersonId: label.responsiblePersonId,
    permittedViewers: item.permittedViewers,
    accessPlant: item.accessPlant === true,
    simulatedMarking: true,
    dataClass: "general",
  };
}
