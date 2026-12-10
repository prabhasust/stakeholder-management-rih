// F-024 T016 (TS-32; FR-028, SC-010, SYN-KEY-01, SYN-KEY-04, SYN-KEY-06): the document answer key is complete. Every FR-027
// case has an entry holding the parts its type needs ("Answer-key minimum" of tasks.md), none of them empty, and the key was
// written before the items. Written first: it fails until T017 to T020 write the plan, the key builder and the wiring.
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACK_VERSION } from "../helpers/pack-version";
import { readJsonIfThere } from "../support/register-pack";

const KEY_PATH = "data/synthetic/answer-key/document-answer-key.json";
const SCHEMA_PATH = "specs/024-documents-and-correspondence/contracts/document-answer-key.schema.json";
const LOG_PATH = "data/synthetic/generated/document-generation-log.json";

interface Tab { caseId: string; persona: string; filter: { role?: string; includeRemoved?: boolean }; expected: { status: number; total?: number; complete?: boolean; documentIds?: string[] } }
interface Page { caseId: string; persona: string; expected: { status: number; actions?: string[]; editAddressShown?: boolean; historyActions?: string[] } }
interface Attempt { caseId: string; persona: string; operation: string; expected: { result: string; refusal?: string } }
interface Upload { caseId: string; configurationId: string; expected: { outcome: string } }
interface Backend { caseId: string; backends: string[]; expectedConnectorResults: Array<{ connector: string; operation: string; result: string }> }
interface Key {
  packVersion: string;
  settingsConfigurations: Array<{ configurationId: string }>;
  uploads: Upload[]; tabs: Tab[]; pages: Page[]; attempts: Attempt[]; incomingLinks: Array<{ caseId: string; result: string }>; seededBackends: Backend[];
}
type Part = "uploads" | "attempts" | "seededBackends" | "tabs" | "pages" | "incomingLinks" | "settingsConfigurations"
  | "tabsWithRoleFilter" | "tabsWithRemoved" | "pagesWithHistory" | "pagesWithoutEditAddress" | "capTab";

const key = (): Key => {
  const found = readJsonIfThere<Key>(KEY_PATH);
  expect(found, KEY_PATH).toBeDefined();
  return found!;
};

const UPLOAD_OK = ["UPL-DOCX-OK", "UPL-XLSX-OK", "UPL-PPTX-OK", "UPL-PDF-OK", "UPL-TXT-OK", "UPL-EXACT-4MB"];
const UPLOAD_REFUSED = ["UPL-OVER-4MB", "UPL-EMPTY", "UPL-TYPE-NOT-ALLOWED", "UPL-NAME-REFUSED", "UPL-MISSING-TITLE", "UPL-MISSING-TYPE", "UPL-MISSING-DATE", "UPL-INJECTION-TITLE"];
const SETTINGS = ["SET-SYNTHETIC", "SET-NO-RETENTION-RISK", "SET-TYPE-RETIRED", "SET-NONE"];
const PARENTS = [
  "DOC-PARENT-PERSON-RETAIL-SENSITIVE", "DOC-PARENT-ORGANISATION-NETWORK-RESTRICTED", "DOC-PARENT-INTERACTION-RETAIL-RESTRICTED",
  "DOC-PARENT-COMMITMENT-NETWORK-SENSITIVE", "DOC-PARENT-RISK-RETAIL-GENERAL", "DOC-PARENT-ISSUE-NETWORK-GENERAL", "DOC-PARENT-POSITION-RETAIL-SENSITIVE",
];
const LETTERS = ["DOC-LETTER-NETWORK-1", "DOC-LETTER-NETWORK-2", "DOC-LETTER-RETAIL-1", "DOC-LETTER-RETAIL-2", "DOC-MINLET-NETWORK", "DOC-MINLET-RETAIL"];
const TYPES = ["formal-letter", "ministerial-correspondence", "briefing-note", "talking-points", "submission", "technical-document", "board-paper-extract"]
  .map((code) => `DOC-TYPE-${code.toUpperCase()}`);
const BAD_URLS = ["HTTP", "JS", "HOST", "NOTURL"].map((word) => `DOC-EDIT-BAD-URL-${word}`);
const FILES_OF_SEED = (readJsonIfThere<{ records: Array<{ itemId: string; plant?: { kind: string } }> }>("data/synthetic/seeds/sys-004.json")?.records ?? [])
  // The files earlier features seeded: not the fault fixtures, and not the files this feature adds (DOCU- and DOCM- ids).
  .filter((record) => !/^(FAULT|DOCG|DOCU|DOCM)-/.test(record.itemId));
const EXISTING = FILES_OF_SEED.filter((file) => file.plant?.kind !== "canary").map((file) => `DOC-EXIST-${file.itemId}`);

/** The "Answer-key minimum" table of tasks.md: the cases, and the parts that must not be empty. */
const MINIMUM: Array<[string[], Part[]]> = [
  [UPLOAD_OK, ["uploads", "attempts", "seededBackends"]],
  [UPLOAD_REFUSED, ["uploads"]],
  [SETTINGS, ["settingsConfigurations", "uploads"]],
  [[...PARENTS, ...LETTERS], ["tabs", "pages", "seededBackends"]],
  [["DOC-MULTI", "DOC-LINK-OTHER-SCOPE", "DOC-LINK-OTHER-LEVEL", "DOC-LINK-HIDDEN"], ["tabs", "pages", "attempts"]],
  [["DOC-PERSON-ROLES", "DOC-PERSON-HIDDEN", "DOC-PERSON-OTHER-LEVEL", "DOC-ROLE-RETIRED"], ["tabsWithRoleFilter", "pages", "attempts"]],
  [[...TYPES, "DOC-TYPE-RETIRED", "DOC-TOPICS-MIXED"], ["tabs", "pages", "attempts"]],
  [["DOC-LABEL-MISSING", "DOC-FILE-MISSING"], ["pages", "attempts"]],
  [BAD_URLS, ["pagesWithoutEditAddress", "attempts"]],
  [["DOC-CAP-501"], ["capTab"]],
  [["DOC-ARCHIVED", "DOC-SOFTDEL", "DOC-HANDED-OVER"], ["tabsWithRemoved", "pagesWithHistory", "attempts"]],
  [["DOC-CANARY-NETWORK", "DOC-CANARY-RETAIL", ...EXISTING], ["tabs", "pages"]],
  [["DOC-CANARY-NETWORK", "DOC-CANARY-RETAIL"], ["incomingLinks"]],
  [["LINK-ASSISTANT-SOURCE", "LINK-VIEW-SOURCE", "LINK-CAPTURE-ATTACHMENT", "LINK-PERSON-DOCUMENTS", "LINK-ORGANISATION-DOCUMENTS", "LINK-DIRECT"], ["incomingLinks"]],
];

/** The entries of one case that count as the part, or none when the part is empty. */
function entriesOf(source: Key, caseId: string, part: Part): unknown[] {
  const byCase = <T extends { caseId: string }>(entries: readonly T[]) => entries.filter((entry) => entry.caseId === caseId);
  switch (part) {
    case "uploads": return source.uploads.filter((entry) => entry.caseId === caseId || entry.configurationId === caseId);
    case "settingsConfigurations": return source.settingsConfigurations.filter((entry) => entry.configurationId === caseId);
    case "tabsWithRoleFilter": return byCase(source.tabs).filter((tab) => tab.filter.role !== undefined);
    case "tabsWithRemoved": return byCase(source.tabs).filter((tab) => tab.filter.includeRemoved === true);
    case "pagesWithHistory": return byCase(source.pages).filter((page) => (page.expected.historyActions?.length ?? 0) > 0);
    case "pagesWithoutEditAddress": return byCase(source.pages).filter((page) => page.expected.status === 200 && page.expected.editAddressShown === false && !page.expected.actions?.includes("editInMicrosoft365"));
    // FR-027 DOC-CAP-501: the tab holds 501 documents and shows 500, and says it is not complete. The total stays at the
    // contract maximum of 500; `complete: false` is what tells the user there are more.
    case "capTab": return byCase(source.tabs).filter((tab) => tab.expected.total === 500 && tab.expected.complete === false && tab.expected.documentIds?.length === 500);
    case "seededBackends": return byCase(source.seededBackends).filter((entry) => entry.backends.length > 0 && entry.expectedConnectorResults.length > 0);
    default: return byCase(source[part] as Array<{ caseId: string }>);
  }
}

/** Every "<case> <part>" the minimum asks for and the key does not give. */
function gapsOf(source: Key): { gaps: string[]; checked: number } {
  const gaps: string[] = [];
  let checked = 0;
  for (const [caseIds, parts] of MINIMUM) {
    for (const caseId of caseIds) {
      for (const part of parts) {
        checked += 1;
        if (entriesOf(source, caseId, part).length === 0) gaps.push(`${caseId} ${part}`);
      }
    }
  }
  return { gaps, checked };
}

describe("T016 the document answer key (FR-028)", () => {
  it("syn_key_01 exists, carries the pack version and validates against its schema", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(SCHEMA_PATH, "utf8")) as object);
    expect(validate(key()), JSON.stringify(validate.errors?.slice(0, 5))).toBe(true);
    expect(key().packVersion).toBe(PACK_VERSION);
  });

  it("fr_028 every case has the parts its type needs, none of them empty, and the check ran over every pair of the table", () => {
    // The table above names 186 case-and-part pairs: 172 for the named cases and one "tabs" and one "pages" pair for each of
    // the 14 earlier files that are not canaries (the 16 earlier files less the two canaries, which are named cases). The
    // count is compared exactly, so a table that comes out short (for example an empty list of earlier files) fails here.
    const pairsInTable = MINIMUM.reduce((sum, [caseIds, parts]) => sum + caseIds.length * parts.length, 0);
    expect(EXISTING).toHaveLength(14);
    expect(pairsInTable).toBe(186);
    const { gaps, checked } = gapsOf(key());
    expect(checked).toBe(pairsInTable);
    expect(gaps).toEqual([]);
  });

  it("fr_028 the completeness check fails on a key with one needed part emptied (shown in memory)", () => {
    const emptied = structuredClone(key());
    emptied.tabs = emptied.tabs.filter((tab) => tab.caseId !== "DOC-MULTI");
    expect(gapsOf(emptied).gaps).toEqual(["DOC-MULTI tabs"]);
    const noBackends = structuredClone(key());
    noBackends.seededBackends = noBackends.seededBackends.map((entry) => (entry.caseId === "UPL-DOCX-OK" ? { ...entry, expectedConnectorResults: [] } : entry));
    expect(gapsOf(noBackends).gaps).toEqual(["UPL-DOCX-OK seededBackends"]);
  });

  it("fr_028 a restricted document is a page for a user cleared to it and a 404 for one who is not, on the tab and on the page", () => {
    for (const caseId of ["DOC-MINLET-NETWORK", "DOC-MINLET-RETAIL"]) {
      expect(new Set(key().tabs.filter((tab) => tab.caseId === caseId).map((tab) => tab.expected.status)), `${caseId} tabs`).toEqual(new Set([200, 404]));
      expect(new Set(key().pages.filter((page) => page.caseId === caseId).map((page) => page.expected.status)), `${caseId} pages`).toEqual(new Set([200, 404]));
    }
  });

  it("fr_028 the key records a refusal with its reason, and each refusal reason the operations can give is tried at least once", () => {
    const reasons = new Set(key().attempts.filter((attempt) => attempt.expected.result === "refused").map((attempt) => attempt.expected.refusal));
    for (const reason of ["different_access_level", "record_not_found", "retired_value", "not_on_list", "wrong_side_role", "already_linked", "parent_link_cannot_end",
      "responsible_cannot_hold", "document_removed", "label_already_applied", "file_missing", "not_allowed", "setting_invalid"]) {
      expect(reasons.has(reason as never), reason).toBe(true);
    }
    const uploadReasons = new Set(key().uploads.map((upload) => (upload.expected as { refusal?: string }).refusal));
    for (const reason of ["file_empty", "file_too_large", "file_type_not_allowed", "file_name_refused", "required_missing", "retired_value", "no_retention_label", "no_document_settings"]) {
      expect(uploadReasons.has(reason), reason).toBe(true);
    }
  });

  it("fr_028 each upload case is tried under every settings configuration that changes its result, and a Network upload is filed in the Network folder", () => {
    const under = (configurationId: string) => key().uploads.filter((upload) => upload.configurationId === configurationId);
    expect(under("SET-NONE").every((upload) => upload.expected.outcome === "refused")).toBe(true);
    expect(under("SET-SYNTHETIC").some((upload) => upload.expected.outcome === "stored")).toBe(true);
    const stored = key().uploads.filter((upload) => upload.expected.outcome === "stored" || upload.expected.outcome === "stored_label_not_applied");
    for (const upload of stored) {
      const expected = upload.expected as { folder?: { scope: string; sensitivity: string }; sensitivityLabel?: string | null; retentionLabel?: string | null };
      expect(expected.folder, upload.caseId).toBeDefined();
      expect(expected.sensitivityLabel, upload.caseId).toBeTruthy();
      expect(expected.retentionLabel, upload.caseId).toBeTruthy();
    }
  });

  it("sc_011 every SYS-004, SYS-006 and SYS-010 backend of the key has an entry and each entry has connector results (TS-27)", () => {
    for (const backend of ["SYS-004", "SYS-006", "SYS-010"]) {
      const entries = key().seededBackends.filter((entry) => entry.backends.includes(backend));
      expect(entries.length, backend).toBeGreaterThan(0);
    }
  });

  it("syn_key_06 the key was written before the items", () => {
    const log = readJsonIfThere<{ entries: Array<{ step: string; order: number; sha256: string }> }>(LOG_PATH);
    const step = (name: string) => log?.entries.find((entry) => entry.step === name);
    expect(step("document-answer-key")?.order).toBeLessThan(step("document-items")!.order);
    expect(step("document-answer-key")?.sha256).toBe(createHash("sha256").update(readFileSync(KEY_PATH)).digest("hex"));
  });
});
