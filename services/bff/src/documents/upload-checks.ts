// F-024 T024 (FR-001, FR-003, FR-004, FR-007, FR-008, NFR-DAT-06; data-model §6, §7): the checks an upload passes before
// anything is stored. The order matters and is part of the contract:
//   1. size, file name and required fields (no settings needed);
//   2. the settings: none, or unreadable, is `no_document_settings` and nothing after it is checked;
//   3. file type, document type and topics against the settings;
//   4. the retention label of the parent kind.
import { DENIED_EXTENSIONS, type DocumentSettings } from "./document-settings";
import type { RecordKindWord } from "./document-kinds";

/** 4 MB, exactly (FR-004). */
export const MAX_FILE_BYTES = 4_194_304;
/** The same rule F-007's connector applies to a file name: no / \ : * ? " < > |, 1 to 120 characters. */
const FILE_NAME = /^[^/\\:*?"<>|]{1,120}$/;

export interface UploadRequest {
  size: number;
  fileName: string;
  title: string;
  documentType: string;
  documentDate: string;
  topicIds: readonly string[];
  parentKind: RecordKindWord;
}

export type UploadRefusalReason =
  | "file_empty" | "file_too_large" | "file_name_refused" | "required_missing" | "no_document_settings"
  | "file_type_not_allowed" | "not_on_list" | "retired_value" | "no_retention_label";

export type UploadCheck = { ok: true; retentionLabelName: string } | { ok: false; reason: UploadRefusalReason; field: string };

const refuse = (reason: UploadRefusalReason, field: string): UploadCheck => ({ ok: false, reason, field });
const isBlank = (value: string): boolean => value.trim() === "";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Step 1 alone: size, file name and required fields, which need no settings and so come before any store call. */
export function checkLimitsAndRequired(request: UploadRequest): UploadCheck | undefined {
  if (request.size <= 0) return refuse("file_empty", "content");
  if (request.size > MAX_FILE_BYTES) return refuse("file_too_large", "content");
  if (!FILE_NAME.test(request.fileName)) return refuse("file_name_refused", "fileName");
  // A date that is not a real calendar date counts as missing: the caller must send one.
  const dateIsReal = ISO_DATE.test(request.documentDate) && !Number.isNaN(Date.parse(request.documentDate));
  if (isBlank(request.title)) return refuse("required_missing", "title");
  if (isBlank(request.documentType)) return refuse("required_missing", "documentType");
  if (!dateIsReal) return refuse("required_missing", "documentDate");
  return undefined;
}

function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot < 0 ? "" : fileName.slice(dot + 1).toLowerCase();
}

function checkAgainstSettings(request: UploadRequest, settings: DocumentSettings, topics: ReadonlyArray<{ id: string; active: boolean }>): UploadCheck | undefined {
  const extension = extensionOf(request.fileName);
  const fileType = settings.fileTypes.find((candidate) => candidate.extension === extension);
  // The deny-list is checked here too, so a stored setting that somehow holds one still cannot open the door.
  if (!fileType || !fileType.active || DENIED_EXTENSIONS.includes(extension)) return refuse("file_type_not_allowed", "fileName");

  const type = settings.types.find((candidate) => candidate.code === request.documentType);
  if (!type) return refuse("not_on_list", "documentType");
  if (!type.active) return refuse("retired_value", "documentType");

  const known = request.topicIds.map((id) => topics.find((topic) => topic.id === id));
  if (known.some((topic) => topic === undefined)) return refuse("not_on_list", "topics");
  if (known.some((topic) => topic && !topic.active)) return refuse("retired_value", "topics");
  return undefined;
}

/** Runs the checks in their order and returns the first refusal, or the retention label to apply. */
export function checkUpload(
  request: UploadRequest, settings: DocumentSettings | null, topics: ReadonlyArray<{ id: string; active: boolean }>,
): UploadCheck {
  const early = checkLimitsAndRequired(request);
  if (early) return early;
  if (!settings) return refuse("no_document_settings", "documentType");
  const listed = checkAgainstSettings(request, settings, topics);
  if (listed) return listed;
  const mapping = settings.mappings.find((candidate) => candidate.parentTable === request.parentKind);
  return mapping ? { ok: true, retentionLabelName: mapping.retentionLabelName } : refuse("no_retention_label", "parentTable");
}
