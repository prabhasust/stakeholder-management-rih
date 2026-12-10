// F-024: which function serves each document operation. Kept apart from the doors, so the write doors may read a
// document's page through the read door without the files importing each other. Every operation of the contract is
// listed, so the type check fails if one is missing.
import type { DocumentDoor, DocumentDoorCall, DocumentDoorOutcome, DocumentDoorServices, DocumentOperation } from "./document-door-call";
import {
  getDocumentDoor, getDocumentSettingsDoor, listDocumentHistoryDoor, listRecordDocumentsDoor, openDocumentContentDoor,
} from "./document-doors";
import {
  addDocumentPersonLinkDoor, addDocumentRecordLinkDoor, endDocumentPersonLinkDoor, endDocumentRecordLinkDoor,
} from "./document-link-doors";
import { changeDocumentSettingDoor } from "./document-settings-doors";
import {
  changeDocumentDoor, changeDocumentResponsiblePersonDoor, removeDocumentDoor, retryDocumentLabelDoor, uploadDocumentDoor,
} from "./document-write-doors";

const DOCUMENT_DOORS: Record<DocumentOperation, DocumentDoor> = {
  listRecordDocuments: listRecordDocumentsDoor,
  getDocument: getDocumentDoor,
  listDocumentHistory: listDocumentHistoryDoor,
  openDocumentContent: openDocumentContentDoor,
  getDocumentSettings: getDocumentSettingsDoor,
  uploadDocument: uploadDocumentDoor,
  retryDocumentLabel: retryDocumentLabelDoor,
  changeDocument: changeDocumentDoor,
  changeDocumentResponsiblePerson: changeDocumentResponsiblePersonDoor,
  removeDocument: removeDocumentDoor,
  addDocumentRecordLink: addDocumentRecordLinkDoor,
  endDocumentRecordLink: endDocumentRecordLinkDoor,
  addDocumentPersonLink: addDocumentPersonLinkDoor,
  endDocumentPersonLink: endDocumentPersonLinkDoor,
  changeDocumentSetting: changeDocumentSettingDoor,
};

export async function serveDocumentDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  return DOCUMENT_DOORS[call.route.operation](services, call);
}
