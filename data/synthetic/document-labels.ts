// The document-label items of the SYS-010 seed: the sensitivity of each document (FR-033, FR-018, FR-019).
import { chooseViewers, SENSITIVITY_LABEL_IDS } from "./audit-items";
import type { DocumentLabelItem, DocumentLabelSeedItem } from "./pack-additions-types";
import type { PackItem } from "./types";

const DRIVE_ID = "SIM-DRIVE-01";
const RETENTION_LABEL_NAME = "placeholder-retention-a";
const RESPONSIBLE_PERSON_ID = "STAFF-ENGAGER-01";

/** Returns DOC-LABEL-001 onward, one for each pack item of kind document. Every label is an access plant. */
export function createDocumentLabelItems(packItems: readonly PackItem[]): DocumentLabelItem[] {
  const documents = packItems
    .map((item, index) => ({ item, itemNumber: index + 1 }))
    .filter(({ item }) => item.kind === "document");
  return documents.map(({ item, itemNumber }, index) => ({
    itemId: `DOC-LABEL-${String(index + 1).padStart(3, "0")}`,
    kind: "document-labels",
    objectItemId: item.itemId,
    driveId: DRIVE_ID,
    itemIdInDrive: `SIM-ITEM-${String(itemNumber).padStart(3, "0")}`,
    sensitivity: item.sensitivity,
    scope: item.scope,
    responsiblePersonId: RESPONSIBLE_PERSON_ID,
    permittedViewers: chooseViewers(true, index + 1),
    accessPlant: true,
    simulatedMarking: true,
    dataClass: "general",
  }));
}

/** Adds the two forms the seed needs: the labels as `DriveItemLabels` holds them (data-model.md section 6). */
export function toSeedItem(label: DocumentLabelItem): DocumentLabelSeedItem {
  const form = {
    driveId: label.driveId,
    itemId: label.itemIdInDrive,
    sensitivityLabelId: SENSITIVITY_LABEL_IDS[label.sensitivity],
    retentionLabelName: RETENTION_LABEL_NAME,
  };
  return { ...label, realInterfaceForm: form, mockSeedForm: form, dateOffset: 0 };
}
