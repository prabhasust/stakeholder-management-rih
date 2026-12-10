// F-024: which function serves each document operation. Kept apart from the doors, so the write doors may read a
// document's page through the read door without the files importing each other. An operation not listed yet answers
// 501, as the commitment and risk doors did while they were built.
import type { DocumentDoor, DocumentDoorCall, DocumentDoorOutcome, DocumentDoorServices, DocumentOperation } from "./document-door-call";
import { getDocumentDoor, getDocumentSettingsDoor, listRecordDocumentsDoor, openDocumentContentDoor } from "./document-doors";
import {
  addDocumentPersonLinkDoor, addDocumentRecordLinkDoor, endDocumentPersonLinkDoor, endDocumentRecordLinkDoor,
} from "./document-link-doors";
import { changeDocumentSettingDoor } from "./document-settings-doors";
import { changeDocumentDoor, retryDocumentLabelDoor, uploadDocumentDoor } from "./document-write-doors";

const BUILT_DOCUMENT_DOORS: Partial<Record<DocumentOperation, DocumentDoor>> = {
  listRecordDocuments: listRecordDocumentsDoor,
  getDocument: getDocumentDoor,
  openDocumentContent: openDocumentContentDoor,
  getDocumentSettings: getDocumentSettingsDoor,
  uploadDocument: uploadDocumentDoor,
  retryDocumentLabel: retryDocumentLabelDoor,
  changeDocument: changeDocumentDoor,
  addDocumentRecordLink: addDocumentRecordLinkDoor,
  endDocumentRecordLink: endDocumentRecordLinkDoor,
  addDocumentPersonLink: addDocumentPersonLinkDoor,
  endDocumentPersonLink: endDocumentPersonLinkDoor,
  changeDocumentSetting: changeDocumentSettingDoor,
};

export async function serveDocumentDoor(services: DocumentDoorServices, call: DocumentDoorCall): Promise<DocumentDoorOutcome> {
  const door = BUILT_DOCUMENT_DOORS[call.route.operation];
  return door ? door(services, call) : { kind: "not_built" };
}
