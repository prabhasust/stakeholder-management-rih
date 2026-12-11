// What the directory feed should return, worked out from the answer key and the feeds seed (F-037 tests; FR-026).
// The ids come from the answer key, the fields from the seed record, the times from the record's day offset from T.
import type {
  Consultation, DirectoryChange, DirectoryChangeKind, PolicyItem, SubmissionReceipt, SubmissionStatus,
} from "../../connectors/public-sources/port";
import { answerKey, feedsSeed, portalSeed, type SeedRecord } from "./public-sources-data";
import { daysFromT } from "./public-sources-harness";

export const isDirectoryChange = (record: SeedRecord): boolean => record.itemId.startsWith("PACK-ITEM-71");

/** The seed's directory-change record with this id. */
export function directoryRecord(itemId: string): SeedRecord {
  const record = feedsSeed().records.find((candidate) => candidate.itemId === itemId);
  if (!record) throw new Error(`The feeds seed has no record ${itemId}`);
  return record;
}

/** The change a connector should return for a seed record: every contract field, `changedAt` re-based to T. */
export function directoryChangeOf(record: SeedRecord): DirectoryChange {
  const form = record.mockSeedForm;
  return {
    itemId: record.itemId,
    personName: form.personName as string,
    workEmail: form.workEmail as string,
    organisationName: form.organisationName as string,
    branch: form.branch as string,
    positionTitle: form.positionTitle as string,
    acting: form.acting as boolean,
    changeKind: form.changeKind as DirectoryChangeKind,
    changedAt: daysFromT(record.dateOffset).toISOString(),
  };
}

/**
 * The ids the answer key says a people read of `organisation` returns from a position `sinceDays` from T, oldest first
 * (then by id): the entries whose T-DIR-01 result names the organisation and an offset at or after `sinceDays`.
 */
export function answerKeyDirectoryIds(organisation: string, sinceDays: number): string[] {
  const file = answerKey();
  if (!file) throw new Error("The answer key has not been written");
  const rule = /^Returned for (.+) by a people read from a position before (-?\d+) days from T/;
  const matches: Array<{ itemId: string; offset: number }> = [];
  for (const entry of file.entries) {
    for (const result of entry.expectedConnectorResults.filter((candidate) => candidate.test === "T-DIR-01")) {
      const found = rule.exec(result.expected);
      if (found && found[1] === organisation && Number(found[2]) >= sinceDays) matches.push({ itemId: entry.itemId, offset: Number(found[2]) });
    }
  }
  return matches.sort((a, b) => a.offset - b.offset || a.itemId.localeCompare(b.itemId)).map((match) => match.itemId);
}

// ---- policy items, consultations and receipts (T041, T044) ----

/** The feeds seed record with this id, of any kind (a policy item or a consultation as well as a directory change). */
export const feedsRecord = (itemId: string): SeedRecord => directoryRecord(itemId);

/** The policy item a policy read should return for a seed record of kind `policy-item`: `publishedAt` is the record's day offset from T. */
export function policyItemOf(record: SeedRecord): PolicyItem {
  const form = record.realInterfaceForm;
  return {
    itemId: record.itemId,
    itemKind: "policy_item",
    title: form.title as string,
    organisationName: form.organisationName as string,
    publishedAt: daysFromT(record.dateOffset).toISOString(),
    link: form.link as string,
  };
}

/** How a consultation is listed in the policy read: its own item id, `itemKind` consultation, published when it opens, linking its paper. */
export function consultationAsPolicyItemOf(record: SeedRecord): PolicyItem {
  const form = record.realInterfaceForm;
  return {
    itemId: record.itemId,
    itemKind: "consultation",
    title: form.title as string,
    organisationName: form.organisationName as string,
    publishedAt: daysFromT(record.dateOffset).toISOString(),
    link: (form.paper as { link: string }).link,
  };
}

/** The consultation an open read should return: opens at the record's offset, closes `closesOffsetDays` from T. */
export function consultationOf(record: SeedRecord): Consultation {
  const form = record.realInterfaceForm;
  const paper = form.paper as { link: string; title: string; fileType: "application/pdf" };
  const opensAt = daysFromT(record.dateOffset).toISOString();
  return {
    itemId: record.itemId,
    title: form.title as string,
    organisationName: form.organisationName as string,
    opensAt,
    closesAt: daysFromT(form.closesOffsetDays as number).toISOString(),
    questions: form.questions as string[],
    paper: { link: paper.link, title: paper.title, fileType: paper.fileType, publishedAt: opensAt },
  };
}

/** The receipt a receipt read should return for a seeded submission (`PACK-ITEM-7400nn`): the five fields, `lodgedAt` re-based to T. */
export function receiptOfSeededSubmission(itemId: string): SubmissionReceipt {
  const record = portalSeed().records.find((candidate) => candidate.itemId === itemId);
  if (!record) throw new Error(`The portal seed has no record ${itemId}`);
  const form = record.mockSeedForm;
  return {
    receiptId: form.receiptId as string,
    lodgedAt: daysFromT(record.dateOffset).toISOString(),
    status: form.status as SubmissionStatus,
    consultationItemId: form.consultationItemId as string,
    consultationTitle: form.consultationTitle as string,
  };
}

/**
 * The ids the answer key says a policy read returns from a position `sinceDays` from T, oldest first: the entries with a
 * T-POL-01 result whose offset is at or after `sinceDays`.
 */
export function answerKeyPolicyIds(sinceDays: number): string[] {
  const file = answerKey();
  if (!file) throw new Error("The answer key has not been written");
  const rule = /^Returned by a policy read from a position before (-?\d+) days from T/;
  const matches: Array<{ itemId: string; offset: number }> = [];
  for (const entry of file.entries) {
    for (const result of entry.expectedConnectorResults.filter((candidate) => candidate.test === "T-POL-01")) {
      const found = rule.exec(result.expected);
      if (found && Number(found[1]) >= sinceDays) matches.push({ itemId: entry.itemId, offset: Number(found[1]) });
    }
  }
  return matches.sort((a, b) => a.offset - b.offset).map((match) => match.itemId);
}
