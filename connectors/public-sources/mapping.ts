// The one field mapping of CON-15 and CON-16 (FR-019; data-model section 9): the wire names of the two contract files
// and the hub names are the same, so each function is a checked copy, field by field, not a rename. It exists so that a
// real source with other names changes this one file and nothing else (CF-13). A field the contract does not declare is
// never copied, so it cannot reach a caller. Also here: the contract file each connector reads, which is the file its
// mock serves (SIM-CON-03, US4-2).
import type { Consultation, DirectoryChange, DirectoryChangeKind, PolicyItem, SubmissionReceipt, SubmissionStatus } from "./port";

/** The contract CON-15 reads, and the feeds mock serves. */
export const publicFeedsContractPath = "specs/037-public-feeds-and-consultation/contracts/public-feeds-mock.openapi.yaml";
/** The contract CON-16 reads, and the portal mock serves. */
export const consultationPortalContractPath = "specs/037-public-feeds-and-consultation/contracts/consultation-portal-mock.openapi.yaml";

// ---- the wire shapes of the contract files ----

export interface DirectoryChangeWire {
  itemId: string;
  personName: string;
  workEmail: string;
  organisationName: string;
  branch: string;
  positionTitle: string;
  acting: boolean;
  changeKind: DirectoryChangeKind;
  changedAt: string;
}

export interface PolicyItemWire {
  itemId: string;
  itemKind: "policy_item" | "consultation";
  title: string;
  organisationName: string;
  publishedAt: string;
  link: string;
}

export interface ConsultationPaperWire {
  link: string;
  title: string;
  fileType: "application/pdf";
  publishedAt: string;
}

export interface ConsultationWire {
  itemId: string;
  title: string;
  organisationName: string;
  opensAt: string;
  closesAt: string;
  questions: string[];
  paper: ConsultationPaperWire;
}

export interface SubmissionReceiptWire {
  receiptId: string;
  lodgedAt: string;
  status: SubmissionStatus;
  consultationItemId: string;
  consultationTitle: string;
}

// ---- wire to hub value ----

export function directoryChangeFromWire(wire: DirectoryChangeWire): DirectoryChange {
  return {
    itemId: wire.itemId,
    personName: wire.personName,
    workEmail: wire.workEmail,
    organisationName: wire.organisationName,
    branch: wire.branch,
    positionTitle: wire.positionTitle,
    acting: wire.acting,
    changeKind: wire.changeKind,
    changedAt: wire.changedAt,
  };
}

export function policyItemFromWire(wire: PolicyItemWire): PolicyItem {
  return {
    itemId: wire.itemId,
    itemKind: wire.itemKind,
    title: wire.title,
    organisationName: wire.organisationName,
    publishedAt: wire.publishedAt,
    link: wire.link,
  };
}

export function consultationFromWire(wire: ConsultationWire): Consultation {
  return {
    itemId: wire.itemId,
    title: wire.title,
    organisationName: wire.organisationName,
    opensAt: wire.opensAt,
    closesAt: wire.closesAt,
    questions: [...wire.questions],
    paper: { link: wire.paper.link, title: wire.paper.title, fileType: wire.paper.fileType, publishedAt: wire.paper.publishedAt },
  };
}

export function submissionReceiptFromWire(wire: SubmissionReceiptWire): SubmissionReceipt {
  return {
    receiptId: wire.receiptId,
    lodgedAt: wire.lodgedAt,
    status: wire.status,
    consultationItemId: wire.consultationItemId,
    consultationTitle: wire.consultationTitle,
  };
}

// ---- hub value to wire ----
// Not used to send anything (the hub writes nothing). They show, in T-MAP-01, that nothing is lost on the way in.

export const directoryChangeToWire = (change: DirectoryChange): DirectoryChangeWire => directoryChangeFromWire(change);

export const policyItemToWire = (item: PolicyItem): PolicyItemWire => policyItemFromWire(item);

export const consultationToWire = (consultation: Consultation): ConsultationWire => consultationFromWire(consultation);

export const submissionReceiptToWire = (receipt: SubmissionReceipt): SubmissionReceiptWire => submissionReceiptFromWire(receipt);
